import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { createApp } from "../app.ts"
import { openDb } from "../db.ts"
import type { MockupDetail } from "./mockup-repo.ts"
import { createMockupEvents } from "./mockup-events.ts"
import type { DesignIssue } from "./design-check.ts"
import { createMockupRunner } from "./mockup-runner.ts"

let dataDir: string
let answers: string[]
let prompts: string[]
let app: ReturnType<typeof createApp>
let events: ReturnType<typeof createMockupEvents>
/** 가짜 디자인 점검기가 차례로 돌려줄 결과 (Error 면 점검 실패, 비면 문제 없음) */
let checks: (DesignIssue[] | Error)[]

beforeEach(() => {
  dataDir = mkdtempSync(join(tmpdir(), "da-mk-"))
  answers = []
  prompts = []
  checks = []
  const db = openDb(":memory:")
  events = createMockupEvents()
  const runClaude = async ({ prompt }: { prompt: string }) => {
    prompts.push(prompt)
    return { text: answers.shift() ?? "" }
  }
  app = createApp({
    db,
    dataDir,
    capture: async () => ({ png: new Uint8Array(), pageTitle: "" }),
    analysis: {
      run: async () => ({ started: true }),
      whenIdle: async () => {},
      status: () => ({
        pending: 0,
        failed: 0,
        running: false,
        lastRunAt: null,
        nextRunAt: null,
      }),
      start() {},
      stop() {},
    },
    mockups: createMockupRunner({
      db,
      dataDir,
      runClaude,
      events,
      checkDesign: async () => {
        const next = checks.shift() ?? []
        if (next instanceof Error) throw next
        return next
      },
      covaRules: () => "COVA 규칙 본문",
    }),
    mockupEvents: events,
  })
})
afterEach(() => rmSync(dataDir, { recursive: true, force: true }))

const doc = (body: string) => `<!doctype html><html><body>${body}</body></html>`
const get = async (id: number) =>
  (await (await app.request(`/api/mockups/${id}`)).json()) as MockupDetail
const settled = (id: number) =>
  vi.waitFor(async () => expect((await get(id)).status).not.toBe("generating"))

async function create(prompt: string, spec?: File) {
  const form = new FormData()
  form.append("prompt", prompt)
  if (spec) form.append("spec", spec)
  return app.request("/api/mockups", { method: "POST", body: form })
}

test("요청으로 v1 을 만들고, 영역을 골라 고치면 v2 가 생긴다", async () => {
  answers.push("```html\n" + doc("<h1>첫 화면</h1>") + "\n```")
  const res = await create(
    "카페 랜딩 만들어줘",
    new File(["# 정의서"], "정의서.md")
  )
  expect(res.status).toBe(201)
  const { id } = (await res.json()) as { id: number }
  await settled(id)
  expect(prompts[0]).toContain("카페 랜딩 만들어줘")
  expect(prompts[0]).toMatch(/mockups\/\d+\/spec\.md/)
  expect(prompts[0]).toContain("COVA 규칙 본문")
  const v1 = await get(id)
  expect(v1.turns[0]!.issues).toEqual([])
  expect(v1).toMatchObject({
    status: "done",
    version: 1,
    title: "카페 랜딩 만들어줘",
    specName: "정의서.md",
  })

  answers.push(doc("<h1>고친 화면</h1>"))
  const edit = await app.request(`/api/mockups/${id}/turns`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      request: "제목 크게",
      target: { selector: "body > h1", html: "<h1>첫 화면</h1>" },
    }),
  })
  expect(edit.status).toBe(202)
  await settled(id)
  expect(prompts[1]).toContain("body > h1")
  expect(prompts[1]).toContain("<h1>첫 화면</h1>")
  // 고칠 때는 요청한 곳만 고치게: COVA 전체 규칙은 넣지 않는다
  expect(prompts[1]).not.toContain("COVA 규칙 본문")
  expect((await get(id)).version).toBe(2)

  const page = await app.request(`/api/mockups/${id}/versions/2?pick=1`)
  expect(page.headers.get("content-security-policy")).toBe(
    "sandbox allow-scripts"
  )
  const html = await page.text()
  expect(html).toContain("고친 화면")
  expect(html).toContain("da-picked")
})

const issue = (where: string): DesignIssue => ({
  code: "text-center",
  width: 1440,
  message: "글자가 세로 정중앙이 아니에요",
  where,
})
const versionHtml = async (id: number, v: number) =>
  (await app.request(`/api/mockups/${id}/versions/${v}`)).text()

test("점검에서 문제를 찾으면 한 번 자동으로 고치고, 줄어든 결과를 남긴다", async () => {
  checks = [[issue("a.btn"), issue("span.badge")], [issue("span.badge")]]
  answers.push(doc("<p>처음</p>"), doc("<p>자동으로 고침</p>"))
  const { id } = (await (await create("예약 화면")).json()) as { id: number }
  await settled(id)

  expect(prompts[1]).toContain("디자인 점검에서 찾은 문제를 고쳐 주세요")
  expect(prompts[1]).toContain("a.btn")
  expect(prompts[1]).toContain("<p>처음</p>")
  const m = await get(id)
  expect(m.version).toBe(1) // 자동 재수정은 새 버전을 만들지 않는다
  expect(m.turns[0]).toMatchObject({ autoFixed: 1, issues: [issue("span.badge")] })
  expect(await versionHtml(id, 1)).toContain("자동으로 고침")
})

test("자동 재수정이 문제를 줄이지 못하거나 실패하면 처음 HTML 을 쓴다", async () => {
  checks = [[issue("a.btn")], [issue("a.btn")]]
  answers.push(doc("<p>처음</p>"), doc("<p>나아지지 않음</p>"))
  const { id } = (await (await create("예약 화면")).json()) as { id: number }
  await settled(id)
  expect((await get(id)).turns[0]).toMatchObject({ autoFixed: 0, issues: [issue("a.btn")] })
  expect(await versionHtml(id, 1)).toContain("처음")

  checks = [[issue("p")]]
  answers.push(doc("<p>v2</p>"), "HTML 이 아닌 답")
  await app.request(`/api/mockups/${id}/turns`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ request: "글 바꿔 주세요", baseVersion: 1 }),
  })
  await settled(id)
  expect((await get(id)).status).toBe("done")
  expect(await versionHtml(id, 2)).toContain("v2")
})

test("점검기가 실패해도 시안은 만들어지고 점검 결과만 비어 있다", async () => {
  checks = [new Error("chromium 없음")]
  answers.push(doc("<p>v1</p>"))
  const { id } = (await (await create("목록 화면")).json()) as { id: number }
  await settled(id)
  const m = await get(id)
  expect(m).toMatchObject({ status: "done", version: 1 })
  expect(m.turns[0]!.issues).toBeNull()
  expect(prompts).toHaveLength(1) // 점검 결과가 없으면 자동 재수정도 없다
})

test("HTML 이 아닌 답이 오면 실패로 남고 이전 버전은 그대로다", async () => {
  answers.push(doc("<p>v1</p>"))
  const { id } = (await (await create("목록 화면")).json()) as { id: number }
  await settled(id)

  answers.push("죄송해요")
  await app.request(`/api/mockups/${id}/turns`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ request: "색 바꿔줘" }),
  })
  await settled(id)
  const m = await get(id)
  expect(m).toMatchObject({ status: "failed", version: 1 })
  expect(m.turns[1]?.error).toContain("HTML 문서를 받지 못했어요")
  expect(
    readFileSync(join(dataDir, `mockups/${id}/v1.html`), "utf8")
  ).toContain("v1")
})

const postTurn = (id: number, body: object) =>
  app.request(`/api/mockups/${id}/turns`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  })

test("화면정의서만 넣은 시안은 실패해도 빈 요청으로 다시 만들 수 있다", async () => {
  answers.push("실패")
  const { id } = (await (
    await create("", new File(["# 정의서"], "정의서.md"))
  ).json()) as { id: number }
  await settled(id)
  expect((await get(id)).status).toBe("failed")

  answers.push(doc("<p>다시</p>"))
  expect((await postTurn(id, { request: "", baseVersion: 0 })).status).toBe(202)
  await settled(id)
  expect((await get(id)).version).toBe(1)
  // 버전이 생긴 뒤에는 빈 요청을 받지 않는다
  expect((await postTurn(id, { request: "" })).status).toBe(400)
})

test("한 창에서 고른 영역과 진행 상태가 같은 시안을 연 다른 창에 전해진다", async () => {
  answers.push(doc("<h1>a</h1>"))
  const { id } = (await (await create("화면")).json()) as { id: number }
  await settled(id)
  const got: unknown[] = []
  const unsubscribe = events.subscribe(id, (e) => got.push(e))

  const target = { selector: "body > h1", html: "<h1>a</h1>", label: "h1 · a" }
  const res = await app.request(`/api/mockups/${id}/selection`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ from: "창A", version: 1, target }),
  })
  expect(res.status).toBe(204)
  answers.push(doc("<h1>b</h1>"))
  await postTurn(id, { request: "바꿔줘" })
  await settled(id)
  unsubscribe()
  expect(got).toEqual([
    { type: "selection", from: "창A", version: 1, target },
    { type: "changed" },
    { type: "changed" },
  ])
})

test("시안 iframe(출처 null)에서 온 쓰기 요청은 막는다", async () => {
  const res = await app.request("/api/analysis/run", {
    method: "POST",
    headers: { origin: "null" },
  })
  expect(res.status).toBe(403)
})

test("요청도 첨부도 없거나, 읽을 수 없는 첨부면 400", async () => {
  expect((await create("")).status).toBe(400)
  expect((await create("", new File(["x"], "정의서.pptx"))).status).toBe(400)
})
