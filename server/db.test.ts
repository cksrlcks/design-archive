import { DatabaseSync } from "node:sqlite"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { expect, test } from "vitest"

import { openDb } from "./db.ts"

test("점검 결과 컬럼이 없던 옛 DB 도 열면 컬럼이 생기고 기존 기록은 남는다", () => {
  const dir = mkdtempSync(join(tmpdir(), "da-db-"))
  const file = join(dir, "old.db")
  try {
    const old = new DatabaseSync(file)
    old.exec(`CREATE TABLE mockups (id INTEGER PRIMARY KEY, title TEXT, status TEXT, version INTEGER DEFAULT 0, spec_name TEXT, spec_path TEXT, created_at TEXT, updated_at TEXT);
      CREATE TABLE mockup_turns (id INTEGER PRIMARY KEY AUTOINCREMENT, mockup_id INTEGER, request TEXT NOT NULL, target TEXT, base_version INTEGER NOT NULL, version INTEGER, error TEXT, created_at TEXT NOT NULL);
      INSERT INTO mockups VALUES (1, '카페', 'done', 1, NULL, NULL, 't', 't');
      INSERT INTO mockup_turns (mockup_id, request, base_version, version, created_at) VALUES (1, '카페', 0, 1, 't');`)
    old.close()

    const db = openDb(file)
    const row = db.prepare("SELECT request, issues, auto_fixed FROM mockup_turns").get()
    expect(row).toEqual({ request: "카페", issues: null, auto_fixed: 0 })
    db.close()
    openDb(file).close() // 두 번 열어도 ALTER 를 다시 하지 않는다
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
