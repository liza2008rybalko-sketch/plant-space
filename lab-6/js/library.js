const { HashRouter, Routes, Route, Link, useParams, useSearchParams } = ReactRouterDOM;
const { useState, useEffect } = React;

const LEVELS = { beginner: "Новачок", medium: "Середній", pro: "Досвідчений" };

function PlantCard({ plant }) {
  return (
    <li>
      <article className="card">
        <span className="badge">{LEVELS[plant.level]}</span>
        <img src={plant.image} width="480" height="320" alt={plant.name} />
        <div className="card-body">
          <h3><Link to={"/plant/" + plant.id}>{plant.name}</Link></h3>
          <p className="latin">{plant.latin}</p>
          <p>Світло: {plant.light}. Полив: {plant.water}.</p>
        </div>
      </article>
    </li>
  );
}

function RoomMap() {
  return (
    <section aria-labelledby="room-title">
      <h2 id="room-title">Підберіть рослину за місцем у кімнаті</h2>
      <p>Натисніть на частину кімнати, і ми відкриємо рослину, яка там добре почуватиметься.</p>
      <div className="room-wrap">
        <img className="room-img" src="img/room-with-plants.jpg" width="800" height="600" useMap="#room-map"
             alt="Світла кімната з диваном, вікнами, полицями та рослинами в підвісних горщиках" />
      </div>
      <map name="room-map" id="room-map">
        <area shape="rect" coords="200,170,425,240" href="#/plant/orchid" alt="Полиця на вікні: орхідея" title="Полиця на вікні" />
        <area shape="rect" coords="120,95,260,345" href="#/plant/ficus" alt="Підвісні горщики: фікус каучуконосний" title="Підвісні горщики" />
        <area shape="rect" coords="145,395,500,540" href="#/plant/monstera" alt="Диван: монстера" title="Диван" />
        <area shape="rect" coords="465,390,600,450" href="#/plant/snake-plant" alt="Ящик з рослинами біля вікна: сансевієрія" title="Ящик біля вікна" />
        <area shape="rect" coords="600,110,800,350" href="#/plant/aloe" alt="Полиці праворуч: алое" title="Полиці праворуч" />
      </map>
      <ul className="legend">
        <li>Підвісні горщики: фікус каучуконосний.</li>
        <li>Полиця на вікні: орхідея.</li>
        <li>Диван: монстера любить простір.</li>
        <li>Ящик біля вікна: сансевієрія.</li>
        <li>Полиці праворуч: алое.</li>
      </ul>
    </section>
  );
}

function PlantList() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const light = params.get("light") || "";
  const water = params.get("water") || "";
  const level = params.get("level") || "";
  const [form, setForm] = useState({ q: query, light: light, water: water, level: level });
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function load(offset) {
    setLoading(true);
    setError("");
    try {
      const filters = new URLSearchParams({ q: query, light: light, water: water, level: level });
      const response = await fetch("/api/plants?limit=3&offset=" + offset + "&" + filters.toString());
      if (!response.ok) {
        throw new Error("сервер повернув помилку " + response.status);
      }
      const data = await response.json();
      setItems(offset === 0 ? data.items : items.concat(data.items));
      setTotal(data.total);
      setHasMore(data.hasMore);
    } catch (e) {
      setError("Не вдалося завантажити: " + e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(0);
  }, [query, light, water, level]);

  function change(name, value) {
    setForm({ ...form, [name]: value });
  }

  function search(event) {
    event.preventDefault();
    const next = {};
    if (form.q.trim()) { next.q = form.q.trim(); }
    if (form.light) { next.light = form.light; }
    if (form.water) { next.water = form.water; }
    if (form.level) { next.level = form.level; }
    setParams(next);
  }

  return (
    <section aria-labelledby="list-title">
      <h2 id="list-title">Усі рослини</h2>
      <form className="filters" onSubmit={search} role="search" aria-label="Пошук і фільтри">
        <div className="field">
          <label htmlFor="q">Пошук за назвою</label>
          <input id="q" type="search" value={form.q} onChange={(e) => change("q", e.target.value)} placeholder="Наприклад, алое" />
        </div>
        <div className="field">
          <label htmlFor="light-select">Світло</label>
          <select id="light-select" value={form.light} onChange={(e) => change("light", e.target.value)}>
            <option value="">Будь-яке</option>
            <option value="Яскраве">Яскраве</option>
            <option value="Розсіяне">Розсіяне</option>
            <option value="Тінь">Тінь</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="water-select">Полив</label>
          <select id="water-select" value={form.water} onChange={(e) => change("water", e.target.value)}>
            <option value="">Будь-який</option>
            <option value="Рідкий">Рідко</option>
            <option value="Помірний">Помірно</option>
            <option value="Раз на тиждень">Часто (раз на тиждень)</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="level-select">Рівень</label>
          <select id="level-select" value={form.level} onChange={(e) => change("level", e.target.value)}>
            <option value="">Будь-який</option>
            <option value="beginner">Новачок</option>
            <option value="medium">Середній</option>
            <option value="pro">Досвідчений</option>
          </select>
        </div>
        <button className="button" type="submit">Знайти</button>
      </form>

      {error && <p className="error" role="alert">{error}</p>}
      <p aria-live="polite">Знайдено рослин: {total}</p>
      {!loading && !error && items.length === 0 && <p>Нічого не знайдено.</p>}

      <ul className="cards">
        {items.map((plant) => <PlantCard key={plant.id} plant={plant} />)}
      </ul>

      {hasMore && (
        <p>
          <button className="button button-light" type="button" onClick={() => load(items.length)} disabled={loading}>
            {loading ? "Завантажуємо…" : "Показати ще"}
          </button>
        </p>
      )}
    </section>
  );
}

function formatDate(iso) {
  return new Date(iso).toLocaleString("uk-UA", {
    day: "numeric", month: "long", hour: "2-digit", minute: "2-digit"
  });
}

function PlantComments({ plantId }) {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  async function load(offset) {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/plants/" + plantId + "/comments?limit=3&offset=" + offset);
      if (!response.ok) {
        throw new Error("сервер повернув помилку " + response.status);
      }
      const data = await response.json();
      setItems(offset === 0 ? data.items : items.concat(data.items));
      setTotal(data.total);
      setHasMore(data.hasMore);
    } catch (e) {
      setError("Не вдалося завантажити коментарі: " + e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setItems([]);
    load(0);
    fetch("/api/me")
      .then((response) => response.json())
      .then((data) => setUser(data.user))
      .catch(() => setUser(null));
  }, [plantId]);

  async function submit(event) {
    event.preventDefault();
    setError("");
    try {
      const response = await fetch("/api/plants/" + plantId + "/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "сервер повернув помилку " + response.status);
      }
      setItems([data].concat(items));
      setTotal(total + 1);
      setText("");
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <section aria-labelledby="plant-comments-title">
      <h3 id="plant-comments-title">Коментарі ({total})</h3>
      {error && <p className="error" role="alert">{error}</p>}
      {items.length === 0 && !loading && !error && <p>Коментарів ще немає. Будьте першими!</p>}
      <ul className="comments">
        {items.map((c) => (
          <li key={c.id}>
            <span className="author">{c.name}</span>
            <time dateTime={c.date}>{formatDate(c.date)}</time>
            <p>{c.text}</p>
          </li>
        ))}
      </ul>
      {hasMore && (
        <p>
          <button className="button button-light" type="button" onClick={() => load(items.length)} disabled={loading}>
            {loading ? "Завантажуємо…" : "Показати ще"}
          </button>
        </p>
      )}
      {user ? (
        <form onSubmit={submit}>
          <div className="field">
            <label htmlFor="plant-comment">Ваш коментар, {user.name}</label>
            <textarea id="plant-comment" value={text} onChange={(e) => setText(e.target.value)} required minLength={2} maxLength={500}></textarea>
          </div>
          <button className="button" type="submit">Надіслати</button>
        </form>
      ) : (
        <p>Щоб залишити коментар, <a href="login.html">увійдіть</a> або <a href="register.html">зареєструйтесь</a>.</p>
      )}
    </section>
  );
}

function PlantPage() {
  const { id } = useParams();
  const [plant, setPlant] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setPlant(null);
    setError("");
    fetch("/api/plants/" + encodeURIComponent(id))
      .then((response) => {
        if (response.status === 404) {
          throw new Error("Такої рослини не існує.");
        }
        if (!response.ok) {
          throw new Error("Помилка сервера " + response.status);
        }
        return response.json();
      })
      .then(setPlant)
      .catch((e) => setError(e.message));
  }, [id]);

  return (
    <section className="plant-detail" aria-live="polite">
      <p><Link to="/">← До списку рослин</Link></p>
      {error && <p className="error" role="alert">{error}</p>}
      {!plant && !error && <p>Завантажуємо…</p>}
      {plant && (
        <article>
          <h2>{plant.name}</h2>
          <p className="latin">{plant.latin}</p>
          <img src={plant.image} width="480" height="320" alt={plant.name} />
          <p>{plant.description}</p>
             {plant.id === "monstera" && (
          <p><a href="plant.html">Докладний гайд з догляду за монстерою (з коментарями спільноти)</a></p>
          )}
          <ul>
            <li>Рівень: {LEVELS[plant.level]}</li>
            <li>Світло: {plant.light}</li>
            <li>Полив: {plant.water}</li>
          </ul>
        </article>
      )}
      {plant && <PlantComments plantId={plant.id} />}
    </section>
  );
}

function NotFound() {
  return (
    <section>
      <h2>Сторінку не знайдено</h2>
      <p><Link to="/">Повернутися до списку рослин</Link></p>
    </section>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<><RoomMap /><PlantList /></>} />
      <Route path="/plant/:id" element={<PlantPage />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <HashRouter>
    <App />
  </HashRouter>
);