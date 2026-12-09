import { render, screen } from "@testing-library/react"
import { expect, test } from "vitest"

import { Markdown } from "./markdown"

test("제목·목록·굵게를 HTML로 그리고 마크다운 기호는 보이지 않는다", () => {
  const { container } = render(<Markdown>{"## 전체 취향\n\n- 바탕은 **순백**이에요"}</Markdown>)
  expect(screen.getByRole("heading", { level: 2, name: "전체 취향" })).toBeInTheDocument()
  expect(screen.getByRole("listitem")).toHaveTextContent("바탕은 순백이에요")
  expect(container.querySelector("strong")).toHaveTextContent("순백")
  expect(container).not.toHaveTextContent("**")
})
