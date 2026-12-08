import { expect, test } from "vitest"

import { pickImageFile } from "./pick-image-file"

const file = (name: string, type: string) => new File(["x"], name, { type })

test("이미지가 아닌 파일만 있으면 null", () => {
  expect(pickImageFile([file("a.txt", "text/plain")])).toBeNull()
})

test("여러 파일 중 첫 이미지 파일을 고른다", () => {
  const png = file("b.png", "image/png")
  expect(pickImageFile([file("a.txt", "text/plain"), png, file("c.jpg", "image/jpeg")])).toBe(png)
})

test("gif처럼 서버가 받지 않는 이미지는 고르지 않는다", () => {
  expect(pickImageFile([file("a.gif", "image/gif")])).toBeNull()
})
