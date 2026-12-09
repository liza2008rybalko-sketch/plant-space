const { useState, useEffect, useRef } = React;

const REQUEST_TIMEOUT_MS = 8000;
const FORECAST_DAYS = 7;
const MAX_DAYS = 14;
const CHUNK_DAYS = 3;

const WEATHER_CODES = {
  0: ["Ясно", "☀️"],
  1: ["Переважно ясно", "🌤️"],
  2: ["Мінлива хмарність", "⛅"],
  3: ["Хмарно", "☁️"],
  45: ["Туман", "🌫️"],
  48: ["Паморозний туман", "🌫️"],
  51: ["Легка мряка", "🌦️"],
  53: ["Мряка", "🌦️"],
  55: ["Сильна мряка", "🌦️"],
  56: ["Крижана мряка", "🌦️"],
  57: ["Сильна крижана мряка", "🌦️"],
  61: ["Невеликий дощ", "🌧️"],
  63: ["Дощ", "🌧️"],
  65: ["Сильний дощ", "🌧️"],
  66: ["Крижаний дощ", "🌧️"],
  67: ["Сильний крижаний дощ", "🌧️"],
  71: ["Невеликий сніг", "🌨️"],
  73: ["Сніг", "🌨️"],
  75: ["Сильний сніг", "❄️"],
  77: ["Снігові зерна", "🌨️"],
  80: ["Невеликі зливи", "🌦️"],
  81: ["Зливи", "🌧️"],
  82: ["Сильні зливи", "🌧️"],
  85: ["Снігопад", "🌨️"],
  86: ["Сильний снігопад", "❄️"],
  95: ["Гроза", "⛈️"],
  96: ["Гроза з градом", "⛈️"],
  99: ["Сильна гроза з градом", "⛈️"]
};

function describeWeather(code) {
  return WEATHER_CODES[code] || ["Невідомо", "❔"];
}

const CITY_STORAGE_KEY = "plant-space-city";

function saveCity(target) {
  try {
    localStorage.setItem(
      CITY_STORAGE_KEY,
      JSON.stringify({
        name: target.name,
        latitude: target.latitude,
        longitude: target.longitude
      })
    );
  } catch (error) {
    /* сховище недоступне: просто не запам'ятовуємо місто */
  }
}

function addDays(dateString, count) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + count)).toISOString().slice(0, 10);
}

/* ---------- Робота з сервером (AJAX) ---------- */

async function fetchJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error("Сервер відповів помилкою " + response.status + ".");
    }
    return await response.json();
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("Сервер не відповів вчасно. Спробуйте ще раз.");
    }
    if (error instanceof TypeError) {
      throw new Error("Немає з'єднання з сервером. Перевірте інтернет.");
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function findCity(name) {
  const url =
    "https://geocoding-api.open-meteo.com/v1/search?name=" +
    encodeURIComponent(name) +
    "&count=1&language=uk&format=json";
  const data = await fetchJson(url);
  if (!data.results || data.results.length === 0) {
    throw new Error("Місто «" + name + "» не знайдено. Перевірте назву.");
  }
  const city = data.results[0];
  return {
    name: city.country ? city.name + ", " + city.country : city.name,
    latitude: city.latitude,
    longitude: city.longitude
  };
}

async function getForecast(latitude, longitude, range) {
  const period = range
    ? "&start_date=" + range.start + "&end_date=" + range.end
    : "&forecast_days=" + FORECAST_DAYS;
  const url =
    "https://api.open-meteo.com/v1/forecast?latitude=" + latitude +
    "&longitude=" + longitude +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max" +
    "&timezone=auto" + period;
  const data = await fetchJson(url);
  if (!data.daily || !data.daily.time) {
    throw new Error("Сервер повернув некоректні дані.");
  }
  return data.daily.time.map((date, i) => ({
    date: date,
    code: data.daily.weather_code[i],
    max: data.daily.temperature_2m_max[i],
    min: data.daily.temperature_2m_min[i],
    rain: data.daily.precipitation_sum[i],
    wind: data.daily.wind_speed_10m_max[i]
  }));
}

/* ---------- Компоненти ---------- */

function Loader() {
  return (
    <div className="loader" role="status" aria-live="polite">
      <span className="loader-spinner" aria-hidden="true"></span>
      <span>Завантажуємо прогноз…</span>
    </div>
  );
}

function ErrorMessage({ text }) {
  return <p className="weather-error" role="alert">{text}</p>;
}

function DayCard({ day, isToday }) {
  const [description, icon] = describeWeather(day.code);
  const label = new Date(day.date + "T12:00:00").toLocaleDateString("uk-UA", {
    weekday: "short",
    day: "numeric",
    month: "short"
  });
  return (
    <li className="day-card">
      <h3>{isToday ? "Сьогодні" : label}</h3>
      <p className="day-icon" aria-hidden="true">{icon}</p>
      <p className="day-desc">{description}</p>
      <p className="day-temp">{Math.round(day.max)}° / {Math.round(day.min)}°</p>
      <p className="day-extra">Опади: {day.rain} мм</p>
      <p className="day-extra">Вітер: {Math.round(day.wind)} км/год</p>
    </li>
  );
}

function ForecastList({ place, days, canLoadMore, isLoadingMore, moreError, onReachEnd }) {
  const listRef = useRef(null);
  const endRef = useRef(null);
  const onReachEndRef = useRef(onReachEnd);
  onReachEndRef.current = onReachEnd;

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          onReachEndRef.current();
        }
      },
      { root: listRef.current, rootMargin: "0px 200px 0px 0px", threshold: 0.1 }
    );
    observer.observe(endRef.current);
    return () => observer.disconnect();
  }, [days.length]);

  const statusText = canLoadMore
    ? "Гортайте вправо, щоб завантажити ще дні →"
    : "Це кінець прогнозу.";

  return (
    <section aria-labelledby="forecast-title">
      <h2 id="forecast-title">Прогноз: {place}</h2>
      <ul className="forecast" ref={listRef}>
        {days.map((day, index) => (
          <DayCard key={day.date} day={day} isToday={index === 0} />
        ))}
        <li className="forecast-end" ref={endRef} aria-live="polite">
          {isLoadingMore ? <span className="loader-spinner" aria-hidden="true"></span> : null}
          <p>{isLoadingMore ? "Завантажуємо ще дні…" : statusText}</p>
          {moreError ? (
            <div>
              <p role="alert">{moreError}</p>
              <button className="button button-light" type="button" onClick={onReachEnd}>
                Спробувати ще
              </button>
            </div>
          ) : null}
        </li>
      </ul>
    </section>
  );
}

function CitySearch({ city, onCityChange, onSearch, onLocate, isLoading }) {
  function handleSubmit(event) {
    event.preventDefault();
    onSearch();
  }
  return (
    <form className="weather-form" onSubmit={handleSubmit} role="search" aria-label="Пошук погоди">
      <div className="field">
        <label htmlFor="city">Місто</label>
        <input
          id="city"
          type="text"
          value={city}
          onChange={(event) => onCityChange(event.target.value)}
          placeholder="Наприклад, Київ"
          disabled={isLoading}
        />
      </div>
      <button className="button" type="submit" disabled={isLoading}>Показати погоду</button>
      <button className="button button-light" type="button" onClick={onLocate} disabled={isLoading}>
        Моя геолокація
      </button>
    </form>
  );
}

function WeatherWidget() {
  const [city, setCity] = useState("Київ");
  const [place, setPlace] = useState("");
  const [coords, setCoords] = useState(null);
  const [days, setDays] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [moreError, setMoreError] = useState("");
  const isBusy = useRef(false);
  const isMoreBusy = useRef(false);
  const searchId = useRef(0);

  async function load(getPlace) {
    if (isBusy.current) {
      return;
    }
    isBusy.current = true;
    searchId.current += 1;
    setIsLoading(true);
    setError("");
    setMoreError("");
    try {
      const target = await getPlace();
      const forecast = await getForecast(target.latitude, target.longitude);
      saveCity(target);
      setPlace(target.name);
      setCoords({ latitude: target.latitude, longitude: target.longitude });
      setDays(forecast);
    } catch (err) {
      setPlace("");
      setCoords(null);
      setDays([]);
      setError(err.message);
    } finally {
      isBusy.current = false;
      setIsLoading(false);
    }
  }

  async function loadMore() {
    if (isBusy.current || isMoreBusy.current || !coords || days.length === 0 || days.length >= MAX_DAYS) {
      return;
    }
    isMoreBusy.current = true;
    const requestId = searchId.current;
    setIsLoadingMore(true);
    setMoreError("");
    try {
      const start = addDays(days[days.length - 1].date, 1);
      const lastAllowed = addDays(days[0].date, MAX_DAYS - 1);
      let end = addDays(start, CHUNK_DAYS - 1);
      if (end > lastAllowed) {
        end = lastAllowed;
      }
      const more = await getForecast(coords.latitude, coords.longitude, { start: start, end: end });
      if (requestId === searchId.current) {
        setDays((current) => current.concat(more));
      }
    } catch (err) {
      if (requestId === searchId.current) {
        setMoreError(err.message);
      }
    } finally {
      isMoreBusy.current = false;
      setIsLoadingMore(false);
    }
  }

  function searchByCity() {
    const name = city.trim();
    if (name.length < 2) {
      setError("Введіть назву міста (щонайменше 2 символи).");
      return;
    }
    load(() => findCity(name));
  }

  function searchByLocation() {
    if (!navigator.geolocation) {
      setError("Ваш браузер не підтримує геолокацію.");
      return;
    }
    load(() => new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (position) => resolve({
          name: "Ваше розташування",
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        }),
        () => reject(new Error("Не вдалося визначити місцезнаходження. Дозвольте доступ до геолокації.")),
        { timeout: 8000 }
      );
    }));
  }

  useEffect(() => {
    searchByCity();
  }, []);

  return (
    <div className="weather-widget">
      <CitySearch
        city={city}
        onCityChange={setCity}
        onSearch={searchByCity}
        onLocate={searchByLocation}
        isLoading={isLoading}
      />
      {isLoading ? <Loader /> : null}
      {error ? <ErrorMessage text={error} /> : null}
      {!isLoading && days.length > 0 ? (
        <ForecastList
          place={place}
          days={days}
          canLoadMore={days.length < MAX_DAYS}
          isLoadingMore={isLoadingMore}
          moreError={moreError}
          onReachEnd={loadMore}
        />
      ) : null}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<WeatherWidget />);