import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { createApp, type AppDeps } from "./app.ts"
import { openDb } from "./db.ts"
import { createMockupEvents } from "./mockup/mockup-events.ts"

let deps: AppDeps
beforeEach(() => {
  deps = {
    db: openDb(":memory:"),
    dataDir: mkdtempSync(join(tmpdir(), "da-")),
    capture: async () => ({ png: new Uint8Array([137, 80, 78, 71]), pageTitle: "예시" }),
    analysis: {
      run: vi.fn(async () => ({ started: true })),
      whenIdle: async () => {},
      status: () => ({ pending: 2, failed: 1, running: false, lastRunAt: null, nextRunAt: null }),
      start: () => {},
      stop: () => {},
    },
    mockups: { start: vi.fn() },
    mockupEvents: createMockupEvents(),
  }
})
afterEach(() => rmSync(deps.dataDir, { recursive: true, force: true }))

const png = (name = "a.png") =>
  new File([new Uint8Array([137, 80, 78, 71, 1, 2, 3])], name, { type: "image/png" })

async function uploadSource(app = createApp(deps)) {
  const form = new FormData()
  form.append("file", png())
  const res = await app.request("/api/sources", { method: "POST", body: form })
  return { res, body: (await res.json()) as { sourceId: number; originalUrl: string } }
}

async function saveCrops(sourceId: number, count: number, metaCount = count) {
  const form = new FormData()
  for (let i = 0; i < count; i++) form.append("crops", png(`c${i}.png`))
  const meta = Array.from({ length: metaCount }, (_, i) => ({
    rect: { x: i, y: 0, w: 10, h: 10 },
    memo: i === 0 ? "버튼이 좋음" : undefined,
  }))
  form.append("meta", JSON.stringify(meta))
  return createApp(deps).request(`/api/sources/${sourceId}/items`, { method: "POST", body: form })
}

test("GET /api/health 는 ok를 돌려준다", async () => {
  const res = await createApp(deps).request("/api/health")
  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ ok: true })
})

test("이미지 업로드 후 영역 2개를 저장하면 항목 2개가 pending으로 생긴다", async () => {
  const { res, body } = await uploadSource()
  expect(res.status).toBe(201)
  expect(body.originalUrl).toMatch(/^\/images\/\d+\/original\.png$/)
  const saved = await saveCrops(body.sourceId, 2)
  expect(saved.status).toBe(201)
  const { itemIds } = (await saved.json()) as { itemIds: number[] }
  expect(itemIds).toHaveLength(2)
  const list = await createApp(deps).request("/api/items")
  const { items } = (await list.json()) as { items: { status: string; memo: string | null }[] }
  expect(items.map((i) => i.status)).toEqual(["pending", "pending"])
  expect(items.some((i) => i.memo === "버튼이 좋음")).toBe(true)
})

test("이미지가 아닌 파일 업로드는 400", async () => {
  const form = new FormData()
  form.append("file", new File(["hi"], "a.txt", { type: "text/plain" }))
  const res = await createApp(deps).request("/api/sources", { method: "POST", body: form })
  expect(res.status).toBe(400)
})

test("crops와 meta 개수가 다르면 400", async () => {
  const { body } = await uploadSource()
  expect((await saveCrops(body.sourceId, 2, 1)).status).toBe(400)
})

test("없는 원본에 항목을 저장하면 404", async () => {
  expect((await saveCrops(999, 1)).status).toBe(404)
})

test("PATCH로 componentType을 바꾸면 상세에 반영된다", async () => {
  const { body } = await uploadSource()
  const { itemIds } = (await (await saveCrops(body.sourceId, 1)).json()) as { itemIds: number[] }
  const app = createApp(deps)
  const res = await app.request(`/api/items/${itemIds[0]}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ componentType: "hero", tags: ["big"] }),
  })
  expect(res.status).toBe(200)
  const detail = (await (await app.request(`/api/items/${itemIds[0]}`)).json()) as {
    componentType: string
    tags: string[]
  }
  expect(detail).toMatchObject({ componentType: "hero", tags: ["big"] })
})

test("PATCH에 목록에 없는 componentType이면 400", async () => {
  const { body } = await uploadSource()
  const { itemIds } = (await (await saveCrops(body.sourceId, 1)).json()) as { itemIds: number[] }
  const res = await createApp(deps).request(`/api/items/${itemIds[0]}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ componentType: "banner" }),
  })
  expect(res.status).toBe(400)
})

test("DELETE 후 상세는 404이고 자른 이미지 파일이 지워진다", async () => {
  const { body } = await uploadSource()
  const { itemIds } = (await (await saveCrops(body.sourceId, 1)).json()) as { itemIds: number[] }
  const app = createApp(deps)
  const detail = (await (await app.request(`/api/items/${itemIds[0]}`)).json()) as {
    cropUrl: string
  }
  const cropFile = join(deps.dataDir, detail.cropUrl)
  expect(existsSync(cropFile)).toBe(true)
  expect((await app.request(`/api/items/${itemIds[0]}`, { method: "DELETE" })).status).toBe(204)
  expect((await app.request(`/api/items/${itemIds[0]}`)).status).toBe(404)
  expect(existsSync(cropFile)).toBe(false)
  expect(existsSync(join(deps.dataDir, body.originalUrl))).toBe(false)
})

test("/images 로 저장된 이미지를 받을 수 있다", async () => {
  const { body } = await uploadSource()
  const res = await createApp(deps).request(body.originalUrl)
  expect(res.status).toBe(200)
})

test("/images/../archive.db 요청은 404", async () => {
  writeFileSync(join(deps.dataDir, "archive.db"), "secret")
  const res = await createApp(deps).request("/images/..%2Farchive.db")
  expect(res.status).toBe(404)
})

const postCapture = (url: string) =>
  createApp(deps).request("/api/captures", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ url }),
  })

test("캡처 성공 시 kind=url 원본이 생기고 201", async () => {
  const res = await postCapture("https://example.com")
  expect(res.status).toBe(201)
  const body = (await res.json()) as { sourceId: number; originalUrl: string; pageTitle: string }
  expect(body.pageTitle).toBe("예시")
  expect(existsSync(join(deps.dataDir, body.originalUrl))).toBe(true)
  const row = deps.db.prepare("SELECT kind, url FROM sources").get()
  expect({ ...row }).toEqual({ kind: "url", url: "https://example.com/" })
})

test("http/https가 아닌 URL은 400", async () => {
  expect((await postCapture("file:///C:/Windows/win.ini")).status).toBe(400)
})

test("capture가 throw하면 502이고 sources가 비어 있다", async () => {
  deps.capture = async () => {
    throw new Error("net::ERR_NAME_NOT_RESOLVED")
  }
  const res = await postCapture("https://nope.invalid")
  expect(res.status).toBe(502)
  expect({ ...deps.db.prepare("SELECT count(*) AS n FROM sources").get() }).toEqual({ n: 0 })
})

test("GET /api/status 는 분석 상태를 돌려준다", async () => {
  const res = await createApp(deps).request("/api/status")
  expect(await res.json()).toMatchObject({ pending: 2, failed: 1, running: false })
})

test("POST /api/analysis/run 은 202와 started를 돌려준다", async () => {
  const res = await createApp(deps).request("/api/analysis/run", { method: "POST" })
  expect(res.status).toBe(202)
  expect(await res.json()).toEqual({ started: true })
  expect(deps.analysis.run).toHaveBeenCalledTimes(1)
})

test("다시 분석하면 항목이 pending이 되고 실행을 시작한다", async () => {
  const { body } = await uploadSource()
  const { itemIds } = (await (await saveCrops(body.sourceId, 1)).json()) as { itemIds: number[] }
  deps.db.prepare("UPDATE items SET status = 'failed'").run()
  const app = createApp(deps)
  const res = await app.request(`/api/items/${itemIds[0]}/reanalyze`, { method: "POST" })
  expect(res.status).toBe(202)
  const detail = (await (await app.request(`/api/items/${itemIds[0]}`)).json()) as { status: string }
  expect(detail.status).toBe("pending")
  expect(deps.analysis.run).toHaveBeenCalledTimes(1)
})

test("GET /api/taste 는 파일이 없으면 빈 문자열, 있으면 내용을 준다", async () => {
  const app = createApp(deps)
  expect(await (await app.request("/api/taste")).json()).toEqual({ markdown: "", updatedAt: null })
  writeFileSync(join(deps.dataDir, "taste.md"), "## 전체 취향\n")
  deps.db.prepare("INSERT INTO settings VALUES ('taste_updated_at', '2026-12-09T00:00:00.000Z')").run()
  expect(await (await app.request("/api/taste")).json()).toEqual({
    markdown: "## 전체 취향\n",
    updatedAt: "2026-12-09T00:00:00.000Z",
  })
})

test("다른 사이트에서 온 변경 요청은 403", async () => {
  const res = await createApp(deps).request("/api/analysis/run", {
    method: "POST",
    headers: { origin: "https://evil.example" },
  })
  expect(res.status).toBe(403)
  expect(deps.analysis.run).not.toHaveBeenCalled()
})

test("낯선 Host(DNS rebinding)로 온 요청은 403", async () => {
  const res = await createApp(deps).request("http://evil.example:4100/api/items")
  expect(res.status).toBe(403)
})

test("개발 서버(localhost:5173)에서 온 변경 요청은 통과한다", async () => {
  const res = await createApp(deps).request("http://127.0.0.1:4100/api/analysis/run", {
    method: "POST",
    headers: { origin: "http://localhost:5173" },
  })
  expect(res.status).toBe(202)
})
