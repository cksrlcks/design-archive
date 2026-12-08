import { expect, test } from "vitest"

import { validateCaptureUrl } from "./capture.ts"

test.each(["file:///C:/x", "javascript:alert(1)", "ftp://a.b", "그냥글자", ""])(
  "%s 는 거부한다",
  (u) => {
    expect(validateCaptureUrl(u)).toBeNull()
  }
)

test("https URL은 통과한다", () => {
  expect(validateCaptureUrl(" https://example.com/a ")?.hostname).toBe("example.com")
})
