import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, test, vi } from "vitest"

import { apiClient } from "@/shared/api/api-client"

import { RunAnalysisButton } from "./run-analysis-button"

function renderButton(running: boolean) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <RunAnalysisButton running={running} />
    </QueryClientProvider>
  )
}

test("실행 중이면 분석 버튼이 비활성이고 '분석 중…'을 보여준다", () => {
  renderButton(true)
  const button = screen.getByRole("button", { name: /분석 중/ })
  expect(button).toBeDisabled()
})

test("버튼을 누르면 POST /api/analysis/run을 호출한다", async () => {
  const post = vi.spyOn(apiClient, "post").mockResolvedValue({ started: true })
  renderButton(false)
  await userEvent.click(screen.getByRole("button", { name: "지금 분석" }))
  expect(post).toHaveBeenCalledWith("/analysis/run")
})
