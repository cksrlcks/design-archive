import { expect, test } from "vitest"

import { createApp } from "./app.ts"

function testDeps() {
  return {}
}

test("GET /api/health 는 ok를 돌려준다", async () => {
  const res = await createApp(testDeps()).request("/api/health")
  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ ok: true })
})
