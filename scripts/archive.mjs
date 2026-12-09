#!/usr/bin/env node
// 전역 스킬 design-archive 가 쓰는 읽기 전용 조회 CLI
import { existsSync, readFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { DatabaseSync } from "node:sqlite"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"

const root = resolve(fileURLToPath(new URL("..", import.meta.url)))
const dataDir = process.env.DESIGN_ARCHIVE_DATA || join(root, "data")
const abs = (p) => (p ? join(dataDir, p).replaceAll("\\", "/") : null)
const words = (s) => (s ? s.split(" ").filter(Boolean) : [])

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    component: { type: "string" },
    q: { type: "string" },
    limit: { type: "string", default: "8" },
  },
})
const [cmd, arg] = positionals

if (cmd === "taste") {
  const file = join(dataDir, "taste.md")
  if (existsSync(file)) process.stdout.write(readFileSync(file, "utf8"))
  process.exit(0)
}

const dbPath = join(dataDir, "archive.db")
const db = existsSync(dbPath) ? new DatabaseSync(dbPath, { readOnly: true }) : null

const SELECT = `SELECT i.id, i.component_type, i.summary, i.memo, i.tags, i.colors, i.analysis,
  i.crop_path, s.original_path, s.url, s.page_title
  FROM items i JOIN sources s ON s.id = i.source_id`

const toItem = (r) => {
  const analysis = r.analysis ? JSON.parse(r.analysis) : null
  return {
    id: r.id,
    componentType: r.component_type,
    summary: r.summary,
    whyGood: analysis?.whyGood ?? null,
    memo: r.memo,
    tags: words(r.tags),
    colors: words(r.colors),
    cropPath: abs(r.crop_path),
    originalPath: abs(r.original_path),
    pageUrl: r.url,
  }
}

if (cmd === "search") {
  if (!db) {
    console.log("[]")
    process.exit(0)
  }
  const where = ["i.status = 'done'"]
  const params = []
  if (values.component) {
    where.push("i.component_type = ?")
    params.push(values.component)
  }
  if (values.q) {
    where.push("(i.summary LIKE ? OR i.tags LIKE ? OR i.memo LIKE ?)")
    params.push(...Array(3).fill(`%${values.q}%`))
  }
  const rows = db
    .prepare(`${SELECT} WHERE ${where.join(" AND ")} ORDER BY i.created_at DESC, i.id DESC LIMIT ?`)
    .all(...params, Number(values.limit) || 8)
  console.log(JSON.stringify(rows.map(toItem), null, 2))
} else if (cmd === "get") {
  const row = db?.prepare(`${SELECT} WHERE i.id = ?`).get(Number(arg))
  if (!row) {
    console.error(`항목 ${arg} 이(가) 없어요`)
    process.exit(1)
  }
  const { whyGood, ...item } = toItem(row)
  console.log(JSON.stringify({ ...item, analysis: row.analysis ? JSON.parse(row.analysis) : null }, null, 2))
} else {
  console.error("사용법: archive.mjs taste | search [--component 종류] [--q 키워드] [--limit 8] | get <id>")
  process.exit(1)
}
