// Banco de dados SQLite (desenvolvimento local).
// Em produção, trocar por Postgres — ver migrations/postgres.sql.
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const { buildCourses } = require('./seed');

const DB_PATH = process.env.DATABASE_PATH || path.join(__dirname, '..', 'data', 'lingoup.db');
let db;

function initDb() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      plan TEXT NOT NULL CHECK (plan IN ('single','all')),
      course_code TEXT,
      price_cents INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','cancelled')),
      pix_key TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, plan, course_code)
    );
    CREATE TABLE IF NOT EXISTS progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_code TEXT NOT NULL,
      lesson_id TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      score INTEGER,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, course_code, lesson_id)
    );
    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_code TEXT NOT NULL,
      level TEXT NOT NULL,
      score INTEGER NOT NULL,
      total INTEGER NOT NULL,
      passed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS certificates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_code TEXT NOT NULL,
      issued_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, course_code)
    );
    CREATE TABLE IF NOT EXISTS courses (
      code TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      flag TEXT,
      city TEXT,
      character_name TEXT,
      lang TEXT,
      data_json TEXT NOT NULL
    );
  `);
  // Seed: só insere se a tabela estiver vazia.
  const count = db.prepare('SELECT COUNT(*) AS c FROM courses').get().c;
  if (count === 0) {
    const insert = db.prepare('INSERT INTO courses (code, name, flag, city, character_name, lang, data_json) VALUES (?, ?, ?, ?, ?, ?, ?)');
    for (const c of buildCourses()) {
      insert.run(c.code, c.name, c.flag, c.city, c.character, c.lang, JSON.stringify(c));
    }
  }
  return db;
}

function getDb() {
  if (!db) return initDb();
  return db;
}

module.exports = { initDb, getDb };
