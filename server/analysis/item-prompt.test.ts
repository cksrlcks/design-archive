import { expect, test } from "vitest"

import { buildItemPrompt } from "./item-prompt.ts"

test("buildItemPrompt는 두 이미지 경로와 메모를 포함한다", () => {
  const p = buildItemPrompt({
    cropAbsPath: "D:/data/images/1/a.png",
    originalAbsPath: "D:/data/images/1/original.png",
    memo: "버튼 호버 밑줄",
  })
  expect(p).toContain("D:/data/images/1/a.png")
  expect(p).toContain("D:/data/images/1/original.png")
  expect(p).toContain("버튼 호버 밑줄")
})

test("메모가 없으면 영역 전체를 보라고 한다", () => {
  const p = buildItemPrompt({ cropAbsPath: "a", originalAbsPath: "b", memo: null })
  expect(p).toContain("메모 없음")
})
