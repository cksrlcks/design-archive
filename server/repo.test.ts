import { beforeEach, expect, test } from "vitest"
import type { DatabaseSync } from "node:sqlite"

import type { Analysis } from "../common/analysis-schema.ts"

import { openDb } from "./db.ts"
import {
  claimPending,
  createItem,
  createSource,
  deleteItem,
  getItem,
  getSetting,
  listDoneForTaste,
  listItems,
  resetStuck,
  saveAnalysis,
  setSetting,
  updateItem,
} from "./repo.ts"

const rect = { x: 0, y: 0, w: 100, h: 50 }
const analysis: Analysis = {
  componentType: "card",
  summary: "그림자 없는 카드",
  whyGood: "여백이 넉넉하다",
  colors: [{ hex: "#2F4A6D", role: "포인트" }],
  typography: "세리프 제목",
  layout: "세로 스택",
  details: "모서리 16px",
  mood: ["차분"],
  tags: ["minimal", "card"],
  buildHints: "rounded-2xl p-6",
}

let db: DatabaseSync
let sourceId: number
beforeEach(() => {
  db = openDb(":memory:")
  sourceId = createSource(db, { kind: "upload", originalPath: "images/1/original.png" })
})

const addItem = (memo?: string) =>
  createItem(db, { sourceId, cropPath: `images/1/${Math.random()}.png`, rect, memo })

test("항목을 만들면 pending이고 목록에 나온다", () => {
  const id = addItem()
  const items = listItems(db, {})
  expect(items).toHaveLength(1)
  expect(items[0]).toMatchObject({ id, status: "pending", sourceId })
  expect(items[0]?.cropUrl.startsWith("/images/1/")).toBe(true)
})

test("claimPending은 pending을 analyzing으로 바꾸고 반환한다", () => {
  const id = addItem()
  const claimed = claimPending(db)
  expect(claimed.map((r) => r.id)).toEqual([id])
  expect(getItem(db, id)?.status).toBe("analyzing")
  expect(claimPending(db)).toEqual([])
})

test("saveAnalysis는 componentType·summary·tags 컬럼을 채우고 done으로 바꾼다", () => {
  const id = addItem()
  expect(saveAnalysis(db, id, analysis)).toBe(true)
  const item = getItem(db, id)
  expect(item).toMatchObject({
    status: "done",
    componentType: "card",
    summary: "그림자 없는 카드",
    tags: ["minimal", "card"],
  })
  expect(item?.analysis).toEqual(analysis)
  expect(item?.analyzedAt).not.toBeNull()
})

test("삭제된 항목에 saveAnalysis하면 false를 돌려준다", () => {
  const id = addItem()
  deleteItem(db, id)
  expect(saveAnalysis(db, id, analysis)).toBe(false)
})

test("resetStuck은 analyzing을 pending으로 되돌린다", () => {
  const id = addItem()
  claimPending(db)
  expect(resetStuck(db)).toBe(1)
  expect(getItem(db, id)?.status).toBe("pending")
})

test("마지막 항목을 지우면 원본 경로를 orphanOriginalPath로 돌려준다", () => {
  const a = addItem()
  const b = addItem()
  expect(deleteItem(db, a)?.orphanOriginalPath).toBeNull()
  expect(deleteItem(db, b)?.orphanOriginalPath).toBe("images/1/original.png")
  expect(deleteItem(db, b)).toBeNull()
})

test("updateItem과 deleteItem은 taste_dirty를 1로 만든다", () => {
  const id = addItem()
  setSetting(db, "taste_dirty", "0")
  expect(updateItem(db, id, { componentType: "button", tags: ["x"], memo: "좋음" })).toBe(true)
  expect(getSetting(db, "taste_dirty")).toBe("1")
  expect(getItem(db, id)).toMatchObject({ componentType: "button", tags: ["x"], memo: "좋음" })
  setSetting(db, "taste_dirty", "0")
  deleteItem(db, id)
  expect(getSetting(db, "taste_dirty")).toBe("1")
})

test("listItems는 component·q·color로 거른다", () => {
  const a = addItem("그라데이션 버튼이 좋음")
  const b = addItem()
  saveAnalysis(db, a, { ...analysis, componentType: "button" })
  saveAnalysis(db, b, analysis)
  expect(listItems(db, { component: "card" }).map((i) => i.id)).toEqual([b])
  expect(listItems(db, { q: "그라데이션" }).map((i) => i.id)).toEqual([a])
  expect(listItems(db, { color: "#2f4a6d" })).toHaveLength(2)
  expect(listItems(db, { status: "pending" })).toHaveLength(0)
})

test("listDoneForTaste는 done 항목만 분석과 함께 준다", () => {
  const a = addItem("메모")
  addItem()
  saveAnalysis(db, a, analysis)
  expect(listDoneForTaste(db)).toEqual([
    { id: a, componentType: "card", memo: "메모", analysis },
  ])
})
