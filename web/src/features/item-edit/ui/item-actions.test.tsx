import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, test, vi } from "vitest"

import { apiClient } from "@/shared/api/api-client"
import { ConfirmProvider } from "@/shared/lib/use-confirm"

import { ItemActions } from "./item-actions"

function renderActions(onDeleted = vi.fn()) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <ConfirmProvider>
        <ItemActions itemId={4} status="done" onDeleted={onDeleted} />
      </ConfirmProvider>
    </QueryClientProvider>
  )
  return onDeleted
}

test("삭제 확인에서 취소하면 DELETE를 부르지 않는다", async () => {
  const del = vi.spyOn(apiClient, "delete").mockResolvedValue(undefined)
  renderActions()
  await userEvent.click(screen.getByRole("button", { name: "삭제" }))
  await userEvent.click(await screen.findByRole("button", { name: "취소" }))
  expect(del).not.toHaveBeenCalled()
})

test("삭제를 확인하면 DELETE 후 onDeleted를 부른다", async () => {
  const del = vi.spyOn(apiClient, "delete").mockResolvedValue(undefined)
  const onDeleted = renderActions()
  await userEvent.click(screen.getByRole("button", { name: "삭제" }))
  await userEvent.click(await screen.findByRole("button", { name: "지우기" }))
  await vi.waitFor(() => expect(onDeleted).toHaveBeenCalled())
  expect(del).toHaveBeenCalledWith("/items/4")
})
