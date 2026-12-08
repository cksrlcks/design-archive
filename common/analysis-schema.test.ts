import { expect, test } from "vitest"

import { analysisJsonSchema, analysisSchema } from "./analysis-schema.ts"
import { COMPONENT_LABELS, COMPONENT_TYPES } from "./component-types.ts"

const validAnalysis = {
  componentType: "button",
  summary: "얇은 테두리의 알약 모양 버튼",
  whyGood: "호버 때 밑줄이 왼쪽에서 자라는 애니메이션이 절제되어 있다",
  colors: [{ hex: "#2F4A6D", role: "배경" }],
  typography: "산세리프 14px, 굵기 500",
  layout: "아이콘 + 텍스트 가로 배치, 간격 8px",
  details: "모서리 완전 둥금, 그림자 없음, 1px 테두리",
  mood: ["절제", "차분"],
  tags: ["pill", "outline"],
  buildHints: "rounded-full border px-4 py-2",
}

test("정상 분석 결과를 통과시킨다", () => {
  expect(analysisSchema.safeParse(validAnalysis).success).toBe(true)
})

test("목록에 없는 componentType은 거부한다", () => {
  expect(
    analysisSchema.safeParse({ ...validAnalysis, componentType: "banner" })
      .success
  ).toBe(false)
})

test("hex가 아닌 색은 거부한다", () => {
  expect(
    analysisSchema.safeParse({
      ...validAnalysis,
      colors: [{ hex: "blue", role: "bg" }],
    }).success
  ).toBe(false)
})

test("JSON Schema에 componentType enum 14개가 들어 있다", () => {
  const props = analysisJsonSchema.properties as Record<string, { enum?: unknown[] }>
  expect(props.componentType?.enum).toHaveLength(14)
})

test("모든 컴포넌트 종류에 한국어 라벨이 있다", () => {
  expect(COMPONENT_TYPES.every((t) => COMPONENT_LABELS[t])).toBe(true)
})

test("JSON Schema는 claude CLI가 받는 draft-07 형식이다", () => {
  expect(analysisJsonSchema.$schema).toBe("http://json-schema.org/draft-07/schema#")
})
