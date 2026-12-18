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
CREATE TABLE IF NOT EXISTS mockups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  status TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 0,
  spec_name TEXT,
  spec_path TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS mockup_turns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  mockup_id INTEGER NOT NULL REFERENCES mockups(id) ON DELETE CASCADE,
  request TEXT NOT NULL,
  target TEXT,
  base_version INTEGER NOT NULL,
  version INTEGER,
  error TEXT,
  created_at TEXT NOT NULL
);
`

export function openDb(path: string): DatabaseSync {
  const db = new DatabaseSync(path)
  db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;")
  db.exec(SCHEMA)
  // 컬럼 추가는 이미 만든 DB 에도 들어가야 한다
  const turnCols = new Set(
    (
      db.prepare("PRAGMA table_info(mockup_turns)").all() as { name: string }[]
    ).map((c) => c.name)
  )
  for (const [name, type] of [
    ["issues", "TEXT"],
    ["auto_fixed", "INTEGER NOT NULL DEFAULT 0"],
  ] as const)
    if (!turnCols.has(name))
      db.exec(`ALTER TABLE mockup_turns ADD COLUMN ${name} ${type}`)
  return db
}
