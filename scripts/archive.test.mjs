import { execFileSync } from "node:child_process"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { afterEach, beforeEach, expect, test } from "vitest"

import { openDb } from "../server/db.ts"
import { claimPending, createItem, createSource, saveAnalysis } from "../server/repo.ts"

const script = fileURLToPath(new URL("./archive.mjs", import.meta.url))
let dataDir

const run = (...args) =>
  execFileSync("node", [script, ...args], {
    env: { ...process.env, DESIGN_ARCHIVE_DATA: dataDir },
    encoding: "utf8",
  })

const analysis = (componentType, summary) => ({
  componentType,
  summary,
  whyGood: "좋음",
  colors: [{ hex: "#123456", role: "포인트" }],
  typography: "t",
  layout: "l",
  details: "d",
  mood: ["m"],
  tags: ["serif"],
  buildHints: "b",
})

function seed() {
  const db = openDb(join(dataDir, "archive.db"))
  const sourceId = createSource(db, { kind: "upload", originalPath: "images/1/original.png" })
  const rect = { x: 0, y: 0, w: 1, h: 1 }
  const card = createItem(db, { sourceId, cropPath: "images/1/card.png", rect, memo: "여백" })
  const button = createItem(db, { sourceId, cropPath: "images/1/button.png", rect })
  createItem(db, { sourceId, cropPath: "images/1/pending.png", rect })
  claimPending(db)
  saveAnalysis(db, card, analysis("card", "여백 넓은 카드"))
  saveAnalysis(db, button, analysis("button", "알약 버튼"))
  db.close()
  return { card, button }
}

beforeEach(() => {
  dataDir = mkdtempSync(join(tmpdir(), "cli-"))
})
afterEach(() => rmSync(dataDir, { recursive: true, force: true }))

test("search --component card는 done인 카드만 절대 경로와 함께 돌려준다", () => {
  const { card } = seed()
  const out = JSON.parse(run("search", "--component", "card"))
  expect(out).toHaveLength(1)
  expect(out[0]).toMatchObject({ id: card, componentType: "card", summary: "여백 넓은 카드", memo: "여백" })
  expect(out[0].cropPath).toBe(join(dataDir, "images/1/card.png").replaceAll("\\", "/"))
})

test("search --q는 요약·태그·메모로 찾는다", () => {
  seed()
  expect(JSON.parse(run("search", "--q", "알약")).map((i) => i.summary)).toEqual(["알약 버튼"])
})

test("DB가 없으면 taste는 빈 출력, 종료 코드 0", () => {
  expect(run("taste")).toBe("")
  expect(JSON.parse(run("search"))).toEqual([])
})

test("taste는 taste.md 내용을 출력한다", () => {
  writeFileSync(join(dataDir, "taste.md"), "## 전체 취향\n")
  expect(run("taste")).toBe("## 전체 취향\n")
})

test("get은 analysis 전체를 돌려준다", () => {
  const { button } = seed()
  const out = JSON.parse(run("get", String(button)))
  expect(out.analysis).toEqual(analysis("button", "알약 버튼"))
})
