const fs = require("fs");
const path = require("path");
const sqlite = require("node:sqlite");

const Database = sqlite.Database || sqlite.DatabaseSync;
const DATA_DIR = path.join(__dirname, "data");
fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new Database(path.join(DATA_DIR, "plant-space.db"));

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    level TEXT NOT NULL DEFAULT 'beginner',
    password_hash TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS user_plants (
    user_id INTEGER NOT NULL,
    plant TEXT NOT NULL,
    PRIMARY KEY (user_id, plant)
  );
  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    text TEXT NOT NULL,
    date TEXT NOT NULL
  );
`);

const userColumns = db.prepare("PRAGMA table_info(users)").all().map((column) => column.name);
if (!userColumns.includes("city_name")) {
  db.exec(`
    ALTER TABLE users ADD COLUMN city_name TEXT;
    ALTER TABLE users ADD COLUMN city_lat REAL;
    ALTER TABLE users ADD COLUMN city_lon REAL;
  `);
}

const commentColumns = db.prepare("PRAGMA table_info(comments)").all().map((column) => column.name);
if (!commentColumns.includes("plant_id")) {
  db.exec("ALTER TABLE comments ADD COLUMN plant_id TEXT");
}

// Початкові дані з JSON-файлів потрапляють у порожню базу
function readSeed(fileName) {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATA_DIR, fileName), "utf-8"));
  } catch (error) {
    return [];
  }
}

function countRows(table) {
  return Number(db.prepare("SELECT COUNT(*) AS n FROM " + table).get().n);
}

if (countRows("comments") === 0) {
  const insert = db.prepare("INSERT INTO comments (id, name, text, date) VALUES (?, ?, ?, ?)");
  readSeed("comments.json").forEach((c) => insert.run(c.id, c.name, c.text, c.date));
}

if (countRows("users") === 0) {
  const insertUser = db.prepare(
    "INSERT INTO users (id, name, email, level, password_hash) VALUES (?, ?, ?, ?, ?)"
  );
  const insertPlant = db.prepare("INSERT OR IGNORE INTO user_plants (user_id, plant) VALUES (?, ?)");
  readSeed("users.json").forEach((u) => {
    insertUser.run(u.id, u.name, u.email, u.level || "beginner", u.passwordHash);
    (u.plants || []).forEach((plant) => insertPlant.run(u.id, plant));
  });
}

function toUser(row) {
  if (!row) {
    return null;
  }
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    level: row.level,
    passwordHash: row.password_hash,
    city: row.city_name
      ? { name: row.city_name, latitude: row.city_lat, longitude: row.city_lon }
      : null
  };
}

module.exports = {
    countComments() {
    return Number(db.prepare("SELECT COUNT(*) AS n FROM comments WHERE plant_id IS NULL").get().n);
  },
  getCommentsPage(limit, offset) {
    return db
      .prepare("SELECT id, name, text, date FROM comments WHERE plant_id IS NULL ORDER BY id DESC LIMIT ? OFFSET ?")
      .all(limit, offset);
  },
  addComment(name, text) {
    db.prepare("INSERT INTO comments (name, text, date) VALUES (?, ?, ?)").run(
      name,
      text,
      new Date().toISOString()
    );
  },
    countPlantComments(plantId) {
    return Number(db.prepare("SELECT COUNT(*) AS n FROM comments WHERE plant_id = ?").get(plantId).n);
  },
  getPlantComments(plantId, limit, offset) {
    return db
      .prepare("SELECT id, name, text, date FROM comments WHERE plant_id = ? ORDER BY id DESC LIMIT ? OFFSET ?")
      .all(plantId, limit, offset);
  },
  addPlantComment(plantId, name, text) {
    const date = new Date().toISOString();
    const result = db
      .prepare("INSERT INTO comments (name, text, date, plant_id) VALUES (?, ?, ?, ?)")
      .run(name, text, date, plantId);
    return { id: Number(result.lastInsertRowid), name: name, text: text, date: date };
  },
  findUserById(id) {
    return toUser(db.prepare("SELECT * FROM users WHERE id = ?").get(id));
  },
  findUserByEmail(email) {
    return toUser(db.prepare("SELECT * FROM users WHERE email = ?").get(email));
  },
  addUser(user) {
    const result = db
      .prepare("INSERT INTO users (name, email, level, password_hash) VALUES (?, ?, ?, ?)")
      .run(user.name, user.email, user.level, user.passwordHash);
    return Number(result.lastInsertRowid);
  },
  getPlants(userId) {
    return db
      .prepare("SELECT plant FROM user_plants WHERE user_id = ? ORDER BY rowid")
      .all(userId)
      .map((row) => row.plant);
  },
  addPlant(userId, plant) {
    db.prepare("INSERT OR IGNORE INTO user_plants (user_id, plant) VALUES (?, ?)").run(userId, plant);
  },
  removePlant(userId, plant) {
    db.prepare("DELETE FROM user_plants WHERE user_id = ? AND plant = ?").run(userId, plant);
  },
    setCity(userId, city) {
    db.prepare("UPDATE users SET city_name = ?, city_lat = ?, city_lon = ? WHERE id = ?").run(
      city.name,
      city.latitude,
      city.longitude,
      userId
    );
  },
};