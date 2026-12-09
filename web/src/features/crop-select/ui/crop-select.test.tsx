import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, test, vi } from "vitest"

import { apiClient } from "@/shared/api/api-client"

vi.mock("../lib/crop-to-blob", () => ({
  cropToBlob: vi.fn(async () => new Blob(["x"], { type: "image/png" })),
}))

import { CropSelect } from "./crop-select"

test("영역 없이 저장하면 전체 이미지 크기 rect 하나를 보낸다", async () => {
  const post = vi.spyOn(apiClient, "post").mockResolvedValue({ itemIds: [1] })
  const onSaved = vi.fn()
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <CropSelect source={{ sourceId: 7, originalUrl: "/images/7/original.png" }} onSaved={onSaved} />
    </QueryClientProvider>
  )
  const img = screen.getByRole("img", { name: "원본 화면" }) as HTMLImageElement
  Object.defineProperty(img, "naturalWidth", { value: 1440 })
  Object.defineProperty(img, "naturalHeight", { value: 900 })
  img.dispatchEvent(new Event("load"))

  await userEvent.click(await screen.findByRole("button", { name: "전체 화면 저장" }))
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalled())
  const [path, form] = post.mock.calls[0]! as [string, FormData]
  expect(path).toBe("/sources/7/items")
  expect(JSON.parse(String(form.get("meta")))).toEqual([
    { rect: { x: 0, y: 0, w: 1440, h: 900 } },
  ])
  expect(form.getAll("crops")).toHaveLength(1)
})
