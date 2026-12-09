import { expect, test } from "vitest"

import { toNaturalRect } from "./to-natural-rect"

test("화면 400px로 줄여 보인 2000px 이미지에서 (10,20,100,50)은 (50,100,500,250)이 된다", () => {
  expect(
    toNaturalRect({ x: 10, y: 20, w: 100, h: 50 }, { w: 400, h: 600 }, { w: 2000, h: 3000 })
  ).toEqual({ x: 50, y: 100, w: 500, h: 250 })
})

test("이미지 밖으로 나간 부분은 잘라낸다", () => {
  expect(
    toNaturalRect({ x: -10, y: 580, w: 100, h: 50 }, { w: 400, h: 600 }, { w: 400, h: 600 })
  ).toEqual({ x: 0, y: 580, w: 90, h: 20 })
})

test("8px보다 작은 영역은 null", () => {
  expect(
    toNaturalRect({ x: 0, y: 0, w: 1, h: 1 }, { w: 400, h: 600 }, { w: 2000, h: 3000 })
  ).toBeNull()
})

test("오른쪽 위로 드래그해 음수 크기여도 같은 사각형이 된다", () => {
  expect(
    toNaturalRect({ x: 110, y: 70, w: -100, h: -50 }, { w: 400, h: 600 }, { w: 2000, h: 3000 })
  ).toEqual({ x: 50, y: 100, w: 500, h: 250 })
})
