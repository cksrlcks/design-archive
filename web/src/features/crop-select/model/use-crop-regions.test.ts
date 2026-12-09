import { act, renderHook } from "@testing-library/react"
import { expect, test } from "vitest"

import { useCropRegions } from "./use-crop-regions"

test("영역을 추가·삭제하고 메모를 바꾼다", () => {
  const { result } = renderHook(() => useCropRegions())
  act(() => result.current.add({ x: 0, y: 0, w: 10, h: 10 }))
  act(() => result.current.add({ x: 5, y: 5, w: 20, h: 20 }))
  expect(result.current.regions).toHaveLength(2)
  const [first, second] = result.current.regions
  act(() => result.current.setMemo(second!.key, "그림자"))
  act(() => result.current.remove(first!.key))
  expect(result.current.regions).toEqual([
    { key: second!.key, rect: { x: 5, y: 5, w: 20, h: 20 }, memo: "그림자" },
  ])
})
