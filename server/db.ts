import { DatabaseSync } from "node:sqlite"

const SCHEMA = `
CREATE TABLE IF NOT EXISTS sources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,
  url TEXT,
  page_title TEXT,
  original_path TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_id INTEGER NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  crop_path TEXT NOT NULL,
  crop_x INTEGER NOT NULL,
  crop_y INTEGER NOT NULL,
  crop_w INTEGER NOT NULL,
  crop_h INTEGER NOT NULL,
  memo TEXT,
  status TEXT NOT NULL,
  component_type TEXT,
  summary TEXT,
  tags TEXT NOT NULL DEFAULT '',
  colors TEXT NOT NULL DEFAULT '',
  analysis TEXT,
  error TEXT,
  created_at TEXT NOT NULL,
  analyzed_at TEXT
);
CREATE INDEX IF NOT EXISTS items_status ON items(status);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`

export function openDb(path: string): DatabaseSync {
  const db = new DatabaseSync(path)
  db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;")
  db.exec(SCHEMA)
  return db
}
