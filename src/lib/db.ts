import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('expense_tracker.db');

export function initDb() {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      amount REAL NOT NULL,
      direction TEXT NOT NULL,
      category_id TEXT,
      source TEXT NOT NULL,
      merchant_raw TEXT,
      merchant_normalized TEXT,
      note TEXT,
      category_confidence REAL,
      category_source TEXT NOT NULL,
      is_user_edited INTEGER NOT NULL DEFAULT 0,
      occurred_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      synced_at TEXT,
      client_id TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      icon TEXT,
      is_system INTEGER NOT NULL DEFAULT 0,
      user_id TEXT
    );
  `);
}

export default db;