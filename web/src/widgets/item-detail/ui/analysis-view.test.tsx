import { render, screen } from "@testing-library/react"
import { expect, test } from "vitest"

import type { Analysis } from "@common/analysis-schema"

import { AnalysisView } from "./analysis-view"

const analysis: Analysis = {
  componentType: "card",
  summary: "카드",
  whyGood: "좋음",
  colors: [],
  typography: "t",
  layout: "l",
  details: "d",
  mood: ["고요"],
  tags: ["분석태그"],
  buildHints: "b",
}

test("태그는 분석 원본이 아니라 사용자가 고친 tags를 보여준다", () => {
  render(<AnalysisView analysis={analysis} tags={["고친태그"]} />)
  expect(screen.getByText(/#고친태그/)).toBeInTheDocument()
  expect(screen.queryByText(/#분석태그/)).toBeNull()
})
