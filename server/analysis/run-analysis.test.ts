import type { DatabaseSync } from "node:sqlite"
import { beforeEach, expect, test, vi } from "vitest"

import type { Analysis } from "../../common/analysis-schema.ts"
import { openDb } from "../db.ts"
import {
  createItem,
  createSource,
  listItems,
  deleteItem,
  getItem,
  setSetting,
} from "../repo.ts"
import type { RunClaude } from "./claude-runner.ts"
import { createAnalysisRunner } from "./run-analysis.ts"

const analysis: Analysis = {
  componentType: "hero",
  summary: "큰 세리프 헤드라인 히어로",
  whyGood: "여백이 넓다",
  colors: [{ hex: "#111111", role: "글자" }],
  typography: "세리프 72px",
  layout: "왼쪽 정렬",
  details: "그림자 없음",
  mood: ["고요"],
  tags: ["serif"],
  buildHints: "text-7xl",
}

let db: DatabaseSync
let itemId: number
const rebuildTaste = vi.fn(async () => {})

beforeEach(() => {
  db = openDb(":memory:")
  rebuildTaste.mockClear()
  const sourceId = createSource(db, { kind: "upload", originalPath: "images/1/original.png" })
  itemId = createItem(db, {
    sourceId,
    cropPath: "images/1/a.png",
    rect: { x: 0, y: 0, w: 10, h: 10 },
    memo: "헤드라인 크기",
  })
})

const make = (runClaude: RunClaude) =>
  createAnalysisRunner({ db, dataDir: "D:/data", runClaude, rebuildTaste, intervalMs: 60_000 })

test("pending 항목을 분석해 done으로 저장하고 rebuildTaste를 한 번 부른다", async () => {
  const runner = make(async () => ({ structured: analysis, text: "" }))
  expect(await runner.run()).toEqual({ started: true })
  await runner.whenIdle()
  expect(getItem(db, itemId)?.status).toBe("done")
  expect(rebuildTaste).toHaveBeenCalledTimes(1)
  expect(runner.status().lastRunAt).not.toBeNull()
})

test("스키마에 안 맞는 결과면 failed와 error를 남긴다", async () => {
  const runner = make(async () => ({ structured: { componentType: "banner" }, text: "" }))
  await runner.run()
  await runner.whenIdle()
  const item = getItem(db, itemId)
  expect(item?.status).toBe("failed")
  expect(item?.error).toContain("형식")
  expect(rebuildTaste).not.toHaveBeenCalled()
})

test("runner 오류면 failed로 남기고 잠금을 푼다", async () => {
  const runner = make(async () => {
    throw new Error("claude: not logged in")
  })
  await runner.run()
  await runner.whenIdle()
  expect(getItem(db, itemId)).toMatchObject({ status: "failed" })
  expect(getItem(db, itemId)?.error).toContain("not logged in")
  expect(runner.status().running).toBe(false)
  expect(await runner.run()).toEqual({ started: true })
  await runner.whenIdle()
})

test("실행 중에 run()을 또 부르면 started:false", async () => {
  let release!: () => void
  const runner = make(
    () =>
      new Promise((resolve) => {
        release = () => resolve({ structured: analysis, text: "" })
      })
  )
  await runner.run()
  expect(runner.status().running).toBe(true)
  expect(await runner.run()).toEqual({ started: false })
  await vi.waitFor(() => expect(release).toBeTypeOf("function"))
  release()
  await runner.whenIdle()
})

test("분석 중 삭제된 항목의 결과는 오류 없이 버린다", async () => {
  const runner = make(async () => {
    deleteItem(db, itemId)
    return { structured: analysis, text: "" }
  })
  await runner.run()
  await runner.whenIdle()
  expect(getItem(db, itemId)).toBeUndefined()
  expect(runner.status().running).toBe(false)
})

test("새 분석이 없어도 taste_dirty면 rebuildTaste를 부른다", async () => {
  deleteItem(db, itemId)
  setSetting(db, "taste_dirty", "1")
  const runClaude = vi.fn<RunClaude>()
  const runner = make(runClaude)
  await runner.run()
  await runner.whenIdle()
  expect(runClaude).not.toHaveBeenCalled()
  expect(rebuildTaste).toHaveBeenCalledTimes(1)
})

test("rebuildTaste가 실패해도 잠금을 푼다", async () => {
  rebuildTaste.mockRejectedValueOnce(new Error("boom"))
  const runner = make(async () => ({ structured: analysis, text: "" }))
  await runner.run()
  await runner.whenIdle()
  expect(runner.status().running).toBe(false)
  expect(getItem(db, itemId)?.status).toBe("done")
})

test("status는 대기·실패 개수를 센다", () => {
  const runner = make(async () => ({ structured: analysis, text: "" }))
  expect(runner.status()).toMatchObject({ pending: 1, failed: 0, running: false })
})

test("실행 중에 새로 대기한 항목도 같은 실행에서 분석한다", async () => {
  let added = false
  const runner = make(async () => {
    if (!added) {
      added = true
      const sourceId = createSource(db, { kind: "upload", originalPath: "images/2/original.png" })
      createItem(db, { sourceId, cropPath: "images/2/b.png", rect: { x: 0, y: 0, w: 10, h: 10 } })
    }
    return { structured: analysis, text: "" }
  })
  await runner.run()
  await runner.whenIdle()
  expect(listItems(db, {}).map((i) => i.status)).toEqual(["done", "done"])
})
