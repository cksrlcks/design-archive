import { act, renderHook } from "@testing-library/react"
import { withNuqsTestingAdapter, type UrlUpdateEvent } from "nuqs/adapters/testing"
import { expect, test, vi } from "vitest"

import { useItemFilters } from "./use-item-filters"

test("component 필터를 고르면 URL에 component=card가 생긴다", async () => {
  const onUrlUpdate = vi.fn<(e: UrlUpdateEvent) => void>()
  const { result } = renderHook(() => useItemFilters(), {
    wrapper: withNuqsTestingAdapter({ onUrlUpdate }),
  })
  await act(() => result.current.setFilters({ component: "card" }))
  expect(onUrlUpdate.mock.calls.at(-1)?.[0].queryString).toBe("?component=card")
  expect(result.current.filters.component).toBe("card")
})

test("목록에 없는 component 값은 무시한다", () => {
  const { result } = renderHook(() => useItemFilters(), {
    wrapper: withNuqsTestingAdapter({ searchParams: "?component=banner" }),
  })
  expect(result.current.filters.component).toBeNull()
})
