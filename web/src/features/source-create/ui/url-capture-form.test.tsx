import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, test, vi } from "vitest"

import { apiClient } from "@/shared/api/api-client"

import { UrlCaptureForm } from "./url-capture-form"

function renderForm(onCreated = vi.fn()) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <UrlCaptureForm onCreated={onCreated} />
    </QueryClientProvider>
  )
  return onCreated
}

test("URL이 아니면 폼 오류 'http 또는 https 주소를 넣어 주세요'를 보여준다", async () => {
  const post = vi.spyOn(apiClient, "post")
  renderForm()
  await userEvent.type(screen.getByRole("textbox", { name: "페이지 주소" }), "그냥글자")
  await userEvent.click(screen.getByRole("button", { name: "캡처" }))
  expect(await screen.findByText("http 또는 https 주소를 넣어 주세요")).toBeInTheDocument()
  expect(post).not.toHaveBeenCalled()
})

test("올바른 URL이면 캡처를 요청하고 onCreated를 부른다", async () => {
  const created = { sourceId: 3, originalUrl: "/images/3/original.png", pageTitle: "예시" }
  vi.spyOn(apiClient, "post").mockResolvedValue(created)
  const onCreated = renderForm()
  await userEvent.type(screen.getByRole("textbox", { name: "페이지 주소" }), "https://example.com")
  await userEvent.click(screen.getByRole("button", { name: "캡처" }))
  await vi.waitFor(() => expect(onCreated).toHaveBeenCalledWith(created))
})
