const CITY_STORAGE_KEY = "plant-space-city";
const DEFAULT_CITY = { name: "Київ", latitude: 50.4501, longitude: 30.5234 };
const REQUEST_TIMEOUT_MS = 8000;

const PLANTS = [
  {
    name: "Монстера",
    icon: "🌿",
    quips: {
      frost: "Мінус?! Я тропічна діва, а не пінгвін. Закрий кватирку, будь ласка!",
      cold: "Свіжувато. Я б накинула плед, якби в мене були руки.",
      nice: "Ідеальна погода! Розправляю листя на повну.",
      hot: "Спека. Хочу душ і щоб мене похвалили.",
      rain: "Надворі мокро, але я в горщику, тож мені все одно. Поливати сьогодні не треба."
    }
  },
  {
    name: "Кактус",
    icon: "🌵",
    quips: {
      frost: "Холод для слабких. Але від холодного скла мене все ж відсунь.",
      cold: "Нормально. Я бачив гірше: пустеля вночі теж не курорт.",
      nice: "Сонечко є, води не треба. Ідеальний день.",
      hot: "Нарешті щось по-моєму. Не поливай, я не просив.",
      rain: "Дощ? Дякую, не треба. Тримай воду при собі."
    }
  },
  {
    name: "Фікус",
    icon: "🪴",
    quips: {
      frost: "Протяг! Я відчуваю протяг навіть крізь зачинене вікно. Готую листя до падіння.",
      cold: "Тримай мене подалі від скла, інакше скину листя на знак протесту.",
      nice: "Сьогодні можна не драматизувати. Але я нічого не обіцяю.",
      hot: "Жарко. Пересунь мене в тінь і більше не чіпай, я не люблю переїзди.",
      rain: "Надворі волого. Перевір землю пальцем, перш ніж поливати."
    }
  },
  {
    name: "Алое",
    icon: "🌱",
    quips: {
      frost: "Холодно. Я лікую опіки, а не обмороження. Сховай мене від вікна.",
      cold: "Тримай мене в теплі, і я допоможу з твоїми подряпинами.",
      nice: "Чудовий день, щоб просто рости й бути корисним.",
      hot: "Сонячно. Гелем від опіків поділюся, а мені зроби півтінь.",
      rain: "Дощ? Поливу не потрібно, мені вистачає вологи в листі."
    }
  }
];

function describeWeather(code) {
  if (code === 0) return ["Ясно", "☀️"];
  if (code <= 3) return ["Хмарно з проясненнями", "⛅"];
  if (code <= 48) return ["Туман", "🌫️"];
  if (code <= 67) return ["Дощ", "🌧️"];
  if (code <= 77) return ["Сніг", "🌨️"];
  if (code <= 82) return ["Зливи", "🌧️"];
  if (code <= 86) return ["Снігопад", "❄️"];
  return ["Гроза", "⛈️"];
}

function pickMood(day) {
  if (day.rain >= 5) return "rain";
  if (day.max < 0) return "frost";
  if (day.max < 12) return "cold";
  if (day.max <= 26) return "nice";
  return "hot";
}

function pickPlantOfTheDay() {
  const dayNumber = Math.floor(Date.now() / 86400000);
  return PLANTS[dayNumber % PLANTS.length];
}

function readSavedCity() {
  try {
    const raw = localStorage.getItem(CITY_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const city = JSON.parse(raw);
    if (
      typeof city.name === "string" &&
      Number.isFinite(city.latitude) &&
      Number.isFinite(city.longitude)
    ) {
      return city;
    }
  } catch (error) {
    /* пошкоджені дані: користуємося містом за замовчуванням */
  }
  return null;
}

async function loadToday(city) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const url =
      "https://api.open-meteo.com/v1/forecast?latitude=" + city.latitude +
      "&longitude=" + city.longitude +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum" +
      "&timezone=auto&forecast_days=1";
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error("Сервер відповів помилкою " + response.status);
    }
    const data = await response.json();
    return {
      code: data.daily.weather_code[0],
      max: data.daily.temperature_2m_max[0],
      min: data.daily.temperature_2m_min[0],
      rain: data.daily.precipitation_sum[0] || 0
    };
  } finally {
    clearTimeout(timer);
  }
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function renderWeather(box, day, plant) {
  const [description, icon] = describeWeather(day.code);

  const card = document.createElement("div");
  card.className = "home-weather-card";
  const iconEl = createElement("p", "home-weather-icon", icon);
  iconEl.setAttribute("aria-hidden", "true");
  card.append(
    iconEl,
    createElement("p", "home-weather-temp", Math.round(day.max) + "° / " + Math.round(day.min) + "°"),
    createElement("p", "home-weather-desc", description)
  );

  const bubble = document.createElement("div");
  bubble.className = "plant-bubble";
  bubble.append(
    createElement("p", "plant-says", "«" + plant.quips[pickMood(day)] + "»"),
    createElement("p", "plant-name", plant.icon + " " + plant.name + ", рослина дня")
  );

  box.replaceChildren(card, bubble);
}

async function initHomeWeather() {
  const box = document.getElementById("home-weather");
  const placeText = document.getElementById("home-weather-place");
  if (!box || !placeText) {
    return;
  }

  const profileCity = window.PLANT_CITY || null;
  const saved = profileCity || readSavedCity();
  const city = saved || DEFAULT_CITY;
  if (profileCity) {
    placeText.textContent = "Ваше місто: " + city.name + ". Змінити його можна в профілі.";
  } else if (saved) {
    placeText.textContent = "Погода в місті " + city.name + ". Змінити місто можна на сторінці «Погода».";
  } else {
    placeText.textContent = "Показуємо погоду для міста " + city.name + ". Оберіть інше місто на сторінці «Погода» або в профілі.";
  }

  try {
    const day = await loadToday(city);
    renderWeather(box, day, pickPlantOfTheDay());
  } catch (error) {
    box.replaceChildren();
    placeText.textContent = "Не вдалося завантажити погоду. Спробуйте оновити сторінку трохи пізніше.";
  }
}

initHomeWeather();