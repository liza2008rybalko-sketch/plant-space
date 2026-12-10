require("@babel/register")({ presets: ["@babel/preset-react"] });

const express = require("express");
const cookieParser = require("cookie-parser");
const bcrypt = require("bcryptjs");
const fs = require("fs");
const path = require("path");
const React = require("react");
const { renderToString } = require("react-dom/server");
const db = require("./db");
const { RecentComments, PlantComments, ThemeSwitch, CommentItems, CommentForm } = require("./views/Comments");
const PLANTS = require("./plants");
const swaggerUi = require("swagger-ui-express");
const openapi = require("./openapi");
const { Profile } = require("./views/Profile");

const app = express();
const PORT = process.env.PORT || 3000;
const PER_PAGE = 3;
const COOKIE_SECRET = process.env.COOKIE_SECRET || "plant-space-secret-key";
const MONTH = 30 * 24 * 60 * 60 * 1000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALL_PLANTS = PLANTS.map((plant) => plant.name);

app.use(cookieParser(COOKIE_SECRET));
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

["css", "js", "img", "media", "docs"].forEach((dir) => {
  app.use("/" + dir, express.static(path.join(__dirname, dir)));
});

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function findCity(name) {
  const url =
    "https://geocoding-api.open-meteo.com/v1/search?name=" +
    encodeURIComponent(name) +
    "&count=1&language=uk&format=json";
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Сервіс пошуку міст недоступний.");
  }
  const data = await response.json();
  if (!data.results || data.results.length === 0) {
    return null;
  }
  const found = data.results[0];
  return { name: found.name, latitude: found.latitude, longitude: found.longitude };
}

// ---------- Тема та користувач ----------
function getTheme(req) {
  const saved = req.cookies.theme;
  if (saved === "day" || saved === "night") {
    return saved;
  }
  const hour = new Date().getHours();
  return hour >= 20 || hour < 7 ? "night" : "day";
}

function getUser(req) {
  const raw = req.signedCookies.session;
  if (!raw) {
    return null;
  }
  return db.findUserById(Number(raw));
}

function startSession(res, userId) {
  res.cookie("session", String(userId), { signed: true, httpOnly: true, maxAge: MONTH });
}

// ---------- Збирання сторінки ----------
function renderPage(req, fileName, parts, message) {
  let html = fs.readFileSync(path.join(__dirname, fileName), "utf-8");

  const theme = getTheme(req);
  html = html.replace('<body id="top">', () => '<body id="top" class="' + theme + '">');

  for (const key in parts) {
    html = html.replace("<!--" + key + "-->", () => parts[key]);
  }

  const profileLink = /<li><a href="register\.html"[^>]*>Профіль<\/a><\/li>/;
  const user = getUser(req);
  if (user) {
    const menu =
      '<li><a href="/profile">Профіль</a></li>' +
      '<li><a href="/logout">Вийти</a></li>';
    html = html.replace(profileLink, () => menu);
    html = html.replace(
      '<a class="button" href="register.html">Зареєструватися</a>',
      () => '<a class="button" href="/profile">Мій профіль</a>'
    );
  if (user.city) {
    const cityData = JSON.stringify(user.city).replace(/</g, "\\u003c");
    html = html.replace("</head>", () => "<script>window.PLANT_CITY = " + cityData + ";</script></head>");
  }
  
} else {
   html = html.replace(profileLink, (found) => found.replace("Профіль", "Реєстрація") + '<li><a href="login.html">Вхід</a></li>');
  }

  if (message) {
    html = html.replace(
      '<p id="form-message" role="alert"></p>',
      () => '<p id="form-message" class="error" role="alert">' + escapeHtml(message) + "</p>"
    );
  }

  const switcher = renderToString(React.createElement(ThemeSwitch));
  return html.replace("</footer>", () => switcher + "</footer>");
}

// ---------- Сторінки ----------
app.get(["/", "/index.html"], (req, res) => {
  const latest = db.getCommentsPage(3, 0);
  const block = renderToString(React.createElement(RecentComments, { comments: latest }));
  const user = getUser(req);
  const form = renderToString(
    React.createElement(CommentForm, { user: user ? { name: user.name } : null, action: "/comments" })
  );
  res.send(renderPage(req, "index.html", { RECENT: block, COMMENT_FORM: form }));
});

app.get("/plant.html", (req, res) => {
  const totalPages = Math.max(1, Math.ceil(db.countComments() / PER_PAGE));
  let page = parseInt(req.query.page, 10);
  if (!(page >= 1)) {
    page = 1;
  }
  if (page > totalPages) {
    page = totalPages;
  }
  const items = db.getCommentsPage(PER_PAGE, (page - 1) * PER_PAGE);
  const user = getUser(req);
  const block = renderToString(
    React.createElement(PlantComments, {
      comments: items,
      page: page,
      totalPages: totalPages,
      user: user ? { name: user.name } : null
    })
  );
  res.send(renderPage(req, "plant.html", { COMMENTS: block }));
});

app.post("/plant.html", (req, res) => {
  const user = getUser(req);
  if (!user) {
    return res.redirect("/login.html");
  }
  const text = String(req.body.comment || "").trim().slice(0, 500);
  if (text.length >= 2) {
    db.addComment(user.name, text);
  }
  res.redirect("/plant.html");
});

app.post("/comments", (req, res) => {
  const user = getUser(req);
  if (!user) {
    return res.redirect("/login.html");
  }
  const text = String(req.body.comment || "").trim().slice(0, 500);
  if (text.length >= 2) {
    db.addComment(user.name, text);
  }
  res.redirect("/#comments-title");
});

app.get("/theme", (req, res) => {
  const set = req.query.set;
  if (set === "day" || set === "night") {
    res.cookie("theme", set, { maxAge: MONTH, httpOnly: true });
  } else {
    res.clearCookie("theme");
  }
  res.redirect(req.get("Referer") || "/");
});

app.get("/catalog.html", (req, res) => {
  res.redirect("/library.html");
});

app.get(["/weather.html", "/library.html"], (req, res) => {
  res.send(renderPage(req, req.path.slice(1), {}));
});

app.get(["/register.html", "/login.html"], (req, res) => {
  if (getUser(req)) {
    return res.redirect("/profile");
  }
  res.send(renderPage(req, req.path.slice(1), {}));
});

// ---------- Реєстрація, вхід, вихід ----------
app.post("/register.html", async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const password2 = String(req.body.password2 || "");
  const level = ["beginner", "medium", "pro"].includes(req.body.level) ? req.body.level : "beginner";

  let error = "";
  if (name.length < 2 || name.length > 40) {
    error = "Ім'я має містити від 2 до 40 символів.";
  } else if (!EMAIL_PATTERN.test(email)) {
    error = "Введіть коректний email.";
  } else if (password.length < 8) {
    error = "Пароль має містити щонайменше 8 символів.";
  } else if (password !== password2) {
    error = "Паролі не збігаються.";
  } else if (req.body.agree !== "on") {
    error = "Потрібно погодитися з правилами спільноти.";
  } else if (db.findUserByEmail(email)) {
    error = "Користувач з таким email уже зареєстрований.";
  }
  if (error) {
    return res.status(400).send(renderPage(req, "register.html", {}, error));
  }

  const id = db.addUser({
    name: name,
    email: email,
    level: level,
    passwordHash: bcrypt.hashSync(password, 10)
  });
    startSession(res, id);
  const cityName = String(req.body.city || "").trim().slice(0, 60);
  if (cityName.length >= 2) {
    try {
      const city = await findCity(cityName);
      if (city) {
        db.setCity(id, city);
      }
    } catch (error) {
      /* місто можна вказати пізніше в профілі */
    }
  }
  res.redirect("/profile");
});

app.post("/login.html", (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const user = db.findUserByEmail(email);
  if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
    return res.status(401).send(renderPage(req, "login.html", {}, "Невірний email або пароль."));
  }
  startSession(res, user.id);
  res.redirect("/profile");
});

app.get("/logout", (req, res) => {
  res.clearCookie("session");
  res.redirect("/");
});

// ---------- Профіль ----------
app.get("/profile", (req, res) => {
  const user = getUser(req);
  if (!user) {
    return res.redirect("/login.html");
  }
  const plants = db.getPlants(user.id);
  const available = ALL_PLANTS.filter((name) => !plants.includes(name));
  const cityMessage = req.query.city === "notfound" ? "Не вдалося знайти таке місто." : "";
  const block = renderToString(
    React.createElement(Profile, { user: user, plants: plants, available: available, cityMessage: cityMessage })
  );
  res.send(renderPage(req, "profile.html", { PROFILE: block }));
});

app.post("/profile/city", async (req, res) => {
  const user = getUser(req);
  if (!user) {
    return res.redirect("/login.html");
  }
  const cityName = String(req.body.city || "").trim().slice(0, 60);
  try {
    const city = await findCity(cityName);
    if (city) {
      db.setCity(user.id, city);
      return res.redirect("/profile");
    }
  } catch (error) {
    /* сервіс міст недоступний */
  }
  res.redirect("/profile?city=notfound");
});

app.post("/my-plants", (req, res) => {
  const user = getUser(req);
  if (!user) {
    return res.redirect("/login.html");
  }
  const plant = String(req.body.plant || "");
  if (ALL_PLANTS.includes(plant)) {
    db.addPlant(user.id, plant);
  }
  res.redirect("/profile");
});

app.post("/my-plants/remove", (req, res) => {
  const user = getUser(req);
  if (!user) {
    return res.redirect("/login.html");
  }
  db.removePlant(user.id, String(req.body.plant || ""));
  res.redirect("/profile");
});

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openapi));

// ---------- API ----------
function readRange(req, defaultLimit) {
  const offset = Math.max(0, parseInt(req.query.offset, 10) || 0);
  const limit = Math.min(20, Math.max(1, parseInt(req.query.limit, 10) || defaultLimit));
  return { offset: offset, limit: limit };
}

// 1. Коментарі у форматі JSON
app.get("/api/comments", (req, res) => {
  const { offset, limit } = readRange(req, 3);
  const total = db.countComments();
  res.json({
    total: total,
    items: db.getCommentsPage(limit, offset),
    hasMore: offset + limit < total
  });
});

// 2. Коментарі як готовий шматок HTML (його збирає React на сервері)
app.get("/api/comments/html", (req, res) => {
  const { offset, limit } = readRange(req, 3);
  const items = db.getCommentsPage(limit, offset);
  res.set("X-Has-More", offset + limit < db.countComments() ? "yes" : "no");
  res.type("html").send(renderToString(React.createElement(CommentItems, { comments: items })));
});

// 3. Список рослин (JSON), з пошуком ?q=
app.get("/api/plants", (req, res) => {
  const { offset, limit } = readRange(req, 6);
  const q = String(req.query.q || "").trim().toLowerCase();
  const light = String(req.query.light || "").trim().toLowerCase();
  const water = String(req.query.water || "").trim().toLowerCase();
  const level = String(req.query.level || "").trim();
  const found = PLANTS.filter((p) =>
    (!q || p.name.toLowerCase().includes(q) || p.latin.toLowerCase().includes(q)) &&
    (!light || p.light.toLowerCase().includes(light)) &&
    (!water || p.water.toLowerCase().includes(water)) &&
    (!level || p.level === level)
  );
  res.json({ total: found.length, items: found.slice(offset, offset + limit), hasMore: offset + limit < found.length });
});

// 4. Одна рослина
app.get("/api/plants/:id", (req, res) => {
  const plant = PLANTS.find((p) => p.id === req.params.id);
  if (!plant) {
    return res.status(404).json({ error: "Рослину не знайдено" });
  }
  res.json(plant);
});

// 5. Хто зараз увійшов
app.get("/api/me", (req, res) => {
  const user = getUser(req);
  res.json({ user: user ? { name: user.name } : null });
});

// 6. Коментарі до рослини
app.get("/api/plants/:id/comments", (req, res) => {
  if (!PLANTS.some((p) => p.id === req.params.id)) {
    return res.status(404).json({ error: "Рослину не знайдено" });
  }
  const { offset, limit } = readRange(req, 3);
  const total = db.countPlantComments(req.params.id);
  res.json({
    total: total,
    items: db.getPlantComments(req.params.id, limit, offset),
    hasMore: offset + limit < total
  });
});

// 7. Додати коментар до рослини (тільки для залогінених)
app.post("/api/plants/:id/comments", (req, res) => {
  if (!PLANTS.some((p) => p.id === req.params.id)) {
    return res.status(404).json({ error: "Рослину не знайдено" });
  }
  const user = getUser(req);
  if (!user) {
    return res.status(401).json({ error: "Увійдіть, щоб залишити коментар." });
  }
  const text = String((req.body && req.body.text) || "").trim().slice(0, 500);
  if (text.length < 2) {
    return res.status(400).json({ error: "Коментар має містити щонайменше 2 символи." });
  }
  res.status(201).json(db.addPlantComment(req.params.id, user.name, text));
});

app.listen(PORT, () => {
  console.log("Сервер запущено: http://localhost:" + PORT);
});