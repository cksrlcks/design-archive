import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, within } from "@testing-library/react"
import { withNuqsTestingAdapter } from "nuqs/adapters/testing"
import { MemoryRouter } from "react-router"
import { expect, test, vi } from "vitest"

import type { ItemSummary } from "@/entities/item"
import { apiClient } from "@/shared/api/api-client"

import { ItemGallery } from "./item-gallery"

const Nuqs = withNuqsTestingAdapter()

function renderGallery(items: ItemSummary[]) {
  vi.spyOn(apiClient, "get").mockResolvedValue({ items })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <Nuqs>
          <ItemGallery />
        </Nuqs>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

const item = (over: Partial<ItemSummary>): ItemSummary => ({
  id: 1,
  sourceId: 1,
  cropUrl: "/images/1/a.png",
  status: "done",
  componentType: "card",
  summary: "그림자 없는 카드",
  tags: [],
  memo: null,
  createdAt: "2026-12-09T00:00:00.000Z",
  ...over,
})

test("항목이 없으면 빈 상태 문구를 보여준다", async () => {
  renderGallery([])
  expect(await screen.findByText("아직 모은 디자인이 없어요")).toBeInTheDocument()
})

test("failed 항목은 '실패' 배지를 보여준다", async () => {
  renderGallery([item({ status: "failed", componentType: null, summary: null })])
  expect(await screen.findByText("실패")).toBeInTheDocument()
})

test("done 항목은 종류 라벨과 요약을 보여주고 상세로 링크한다", async () => {
  renderGallery([item({ id: 5 })])
  const link = await screen.findByRole("link", { name: /그림자 없는 카드/ })
  expect(link).toHaveAttribute("href", "/items/5")
  expect(within(link).getByText("카드")).toBeInTheDocument()
})
