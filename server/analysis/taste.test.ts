import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import type { DatabaseSync } from "node:sqlite"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import type { Analysis } from "../../common/analysis-schema.ts"
import type { ComponentType } from "../../common/component-types.ts"
import { openDb } from "../db.ts"
import {
  claimPending,
  createItem,
  createSource,
  deleteItem,
  getSetting,
  saveAnalysis,
  setSetting,
  updateItem,
} from "../repo.ts"
import type { RunClaude } from "./claude-runner.ts"
import { rebuildTaste } from "./taste.ts"

let db: DatabaseSync
let dataDir: string
beforeEach(() => {
  db = openDb(":memory:")
  dataDir = mkdtempSync(join(tmpdir(), "taste-"))
})
afterEach(() => rmSync(dataDir, { recursive: true, force: true }))

function addDone(componentType: ComponentType, summary: string) {
  const sourceId = createSource(db, { kind: "upload", originalPath: "images/x/original.png" })
  const id = createItem(db, { sourceId, cropPath: "images/x/a.png", rect: { x: 0, y: 0, w: 1, h: 1 } })
  const a: Analysis = {
    componentType,
    summary,
    whyGood: "좋음",
    colors: [{ hex: "#000000", role: "글자" }],
    typography: "t",
    layout: "l",
    details: "d",
    mood: ["m"],
    tags: ["t"],
    buildHints: "b",
  }
  claimPending(db)
  saveAnalysis(db, id, a)
  return id
}

const fakeClaude = () => vi.fn<RunClaude>(async () => ({ text: "## 전체 취향\n- 무채색 #1" }))
const tasteFile = () => readFileSync(join(dataDir, "taste.md"), "utf8")

test("완료 항목이 기준 이하면 runClaude를 한 번 부르고 taste.md를 쓴다", async () => {
  addDone("card", "카드 A")
  const runClaude = fakeClaude()
  await rebuildTaste({ db, dataDir, runClaude })
  expect(runClaude).toHaveBeenCalledTimes(1)
  expect(tasteFile()).toContain("## 전체 취향")
  expect(getSetting(db, "taste_updated_at")).not.toBeNull()
})

test("기준을 넘으면 종류별 호출 뒤 합치는 호출을 한 번 더 한다", async () => {
  addDone("card", "카드 A")
  addDone("card", "카드 B")
  addDone("button", "버튼 A")
  const runClaude = fakeClaude()
  await rebuildTaste({ db, dataDir, runClaude, chunkThreshold: 2 })
  expect(runClaude).toHaveBeenCalledTimes(3)
  const last = runClaude.mock.calls[2]![0].prompt
  expect(last).toContain("## 전체 취향")
})

test("재생성 후 taste_dirty는 0이다", async () => {
  addDone("card", "카드 A")
  setSetting(db, "taste_dirty", "1")
  await rebuildTaste({ db, dataDir, runClaude: fakeClaude() })
  expect(getSetting(db, "taste_dirty")).toBe("0")
})

test("삭제된 항목은 프롬프트에 들어가지 않는다", async () => {
  addDone("card", "남은 카드")
  const gone = addDone("card", "지운 카드")
  deleteItem(db, gone)
  const runClaude = fakeClaude()
  await rebuildTaste({ db, dataDir, runClaude })
  const prompt = runClaude.mock.calls[0]![0].prompt
  expect(prompt).toContain("남은 카드")
  expect(prompt).not.toContain("지운 카드")
})

test("완료 항목이 없으면 claude를 부르지 않고 안내 한 줄을 쓴다", async () => {
  const runClaude = fakeClaude()
  await rebuildTaste({ db, dataDir, runClaude })
  expect(runClaude).not.toHaveBeenCalled()
  expect(tasteFile()).toContain("아직 분석된 항목이 없어요")
})

test("claude가 실패하면 taste_dirty가 1로 남아 다음에 다시 시도한다", async () => {
  addDone("card", "카드")
  setSetting(db, "taste_dirty", "1")
  const runClaude = vi.fn<RunClaude>(async () => {
    throw new Error("한도 초과")
  })
  await expect(rebuildTaste({ db, dataDir, runClaude })).rejects.toThrow("한도 초과")
  expect(getSetting(db, "taste_dirty")).toBe("1")
})

test("재생성 중에 항목이 바뀌면 taste_dirty가 1로 남는다", async () => {
  const id = addDone("card", "카드")
  const runClaude = vi.fn<RunClaude>(async () => {
    updateItem(db, id, { memo: "도중에 고침" })
    return { text: "## 전체 취향" }
  })
  await rebuildTaste({ db, dataDir, runClaude })
  expect(getSetting(db, "taste_dirty")).toBe("1")
})

test("사용자가 고친 태그가 프롬프트에 들어간다", async () => {
  const id = addDone("card", "카드")
  updateItem(db, id, { tags: ["내가붙인태그"] })
  const runClaude = fakeClaude()
  await rebuildTaste({ db, dataDir, runClaude })
  expect(runClaude.mock.calls[0]?.[0].prompt).toContain("내가붙인태그")
})
