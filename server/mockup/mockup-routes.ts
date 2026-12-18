import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import type { DatabaseSync } from "node:sqlite"
import type { Context, Hono } from "hono"
import { streamSSE } from "hono/streaming"
import { z } from "zod"

import { config } from "../config.ts"
import {
  mockupPath,
  removeMockupDir,
  versionFile,
  writeDataFile,
} from "../files.ts"
import { injectScript } from "./extract-html.ts"
import {
  createMockup,
  deleteMockup,
  getMockup,
  listMockups,
  setSpec,
  startTurn,
} from "./mockup-repo.ts"
import type { MockupEvents } from "./mockup-events.ts"
import type { MockupRunner } from "./mockup-runner.ts"
import { PICKER_SCRIPT } from "./picker-script.ts"

/** 화면정의서로 받는 형식: Claude 의 Read 도구가 여는 것만 */
const SPEC_EXTS = ["pdf", "png", "jpg", "jpeg", "webp", "md", "txt"]

const targetSchema = z.object({
  selector: z.string().max(1000),
  html: z.string().max(3000),
  label: z.string().max(200).optional(),
})
const editSchema = z.object({
  request: z.string().trim().max(2000),
  baseVersion: z.number().int().min(0).optional(),
  target: targetSchema.nullable().optional(),
})
const selectionSchema = z.object({
  from: z.string().max(100),
  version: z.number().int().min(0),
  target: targetSchema.nullable(),
})

const bad = (c: Context, message: string) => c.json({ message }, 400)
const notFound = (c: Context) => c.json({ message: "Not found" }, 404)
const busy = (c: Context) =>
  c.json({ message: "이미 시안을 만드는 중이에요" }, 409)
const intParam = (v: string | undefined) => {
  const n = Number(v)
  return Number.isInteger(n) && n >= 0 ? n : null
}

const titleOf = (prompt: string, specName: string | null) =>
  prompt.split("\n")[0]!.trim().slice(0, 60) || specName || "새 시안"

export function registerMockupRoutes(
  app: Hono,
  d: {
    db: DatabaseSync
    dataDir: string
    mockups: MockupRunner
    mockupEvents: MockupEvents
  }
) {
  const { db, dataDir } = d

  app.get("/api/mockups", (c) => c.json({ mockups: listMockups(db) }))

  app.post("/api/mockups", async (c) => {
    const form = await c.req.formData().catch(() => null)
    if (!form) return bad(c, "폼 데이터가 필요해요")
    const prompt = String(form.get("prompt") ?? "").trim()
    const spec = form.get("spec")
    const file = spec instanceof File && spec.size > 0 ? spec : null
    const ext = file?.name.split(".").pop()?.toLowerCase() ?? ""
    if (!prompt && !file)
      return bad(c, "만들 화면을 적거나 화면정의서를 첨부해 주세요")
    if (prompt.length > 4000) return bad(c, "요청은 4000자까지 쓸 수 있어요")
    if (
      file &&
      (!SPEC_EXTS.includes(ext) || file.size > config.MAX_UPLOAD_BYTES)
    )
      return bad(
        c,
        "화면정의서는 20MB 이하 pdf, 이미지, md, txt 만 첨부할 수 있어요"
      )

    const id = createMockup(db, titleOf(prompt, file?.name ?? null))
    if (file) {
      const rel = mockupPath(id, `spec.${ext}`)
      writeDataFile(dataDir, rel, new Uint8Array(await file.arrayBuffer()))
      setSpec(db, id, file.name.slice(0, 200), rel)
    }
    const turnId = startTurn(db, id, {
      request: prompt,
      target: null,
      baseVersion: 0,
    })!
    d.mockups.start(turnId)
    return c.json({ id }, 201)
  })

  app.get("/api/mockups/:id", (c) => {
    const id = intParam(c.req.param("id"))
    const mockup = id ? getMockup(db, id) : undefined
    return mockup ? c.json(mockup) : notFound(c)
  })

  app.post("/api/mockups/:id/turns", async (c) => {
    const id = intParam(c.req.param("id"))
    const mockup = id ? getMockup(db, id) : undefined
    if (!mockup) return notFound(c)
    const parsed = editSchema.safeParse(await c.req.json().catch(() => null))
    if (!parsed.success) return bad(c, "입력값이 올바르지 않아요")
    const baseVersion = parsed.data.baseVersion ?? mockup.version
    if (baseVersion > mockup.version) return bad(c, "없는 버전이에요")
    // 빈 요청은 화면정의서만으로 처음부터 다시 만들 때만 (화면정의서만 넣은 시안의 다시 시도)
    if (!parsed.data.request && !(baseVersion === 0 && mockup.specName))
      return bad(c, "무엇을 바꿀지 적어 주세요")
    const turnId = startTurn(db, mockup.id, {
      request: parsed.data.request,
      // 첫 버전이 없으면 처음부터 다시 만든다: 고른 영역은 의미가 없다
      target: baseVersion === 0 ? null : (parsed.data.target ?? null),
      baseVersion,
    })
    if (!turnId) return busy(c)
    d.mockups.start(turnId)
    d.mockupEvents.publish(mockup.id, { type: "changed" })
    return c.json(getMockup(db, mockup.id), 202)
  })

  // 이 시안을 연 창들끼리 고른 영역 · 진행 상태를 실시간으로 나눈다 (앱 창 ↔ 새 창으로 연 브라우저)
  app.get("/api/mockups/:id/events", (c) => {
    const id = intParam(c.req.param("id"))
    if (!id || !getMockup(db, id)) return notFound(c)
    return streamSSE(c, async (stream) => {
      const unsubscribe = d.mockupEvents.subscribe(id, (e) => {
        void stream.writeSSE({ data: JSON.stringify(e) })
      })
      stream.onAbort(unsubscribe)
      // 연결이 살아 있는 동안 주기적으로 주석을 보내 끊기지 않게 한다
      while (!stream.aborted) {
        await stream.write(": ping\n\n")
        await stream.sleep(20_000)
      }
      unsubscribe()
    })
  })

  app.post("/api/mockups/:id/selection", async (c) => {
    const id = intParam(c.req.param("id"))
    if (!id || !getMockup(db, id)) return notFound(c)
    const parsed = selectionSchema.safeParse(
      await c.req.json().catch(() => null)
    )
    if (!parsed.success) return bad(c, "입력값이 올바르지 않아요")
    d.mockupEvents.publish(id, { type: "selection", ...parsed.data })
    return c.body(null, 204)
  })

  app.delete("/api/mockups/:id", (c) => {
    const id = intParam(c.req.param("id"))
    if (!id || !deleteMockup(db, id)) return notFound(c)
    removeMockupDir(dataDir, id)
    return c.body(null, 204)
  })

  // 시안 HTML. sandbox CSP 로 별도 출처가 되어 이 앱의 API 를 부를 수 없다. ?pick=1 이면 영역 고르기 스크립트를 넣는다
  app.get("/api/mockups/:id/versions/:v", (c) => {
    const id = intParam(c.req.param("id"))
    const v = intParam(c.req.param("v"))
    if (!id || !v) return notFound(c)
    const file = join(dataDir, mockupPath(id, versionFile(v)))
    if (!existsSync(file)) return notFound(c)
    const html = readFileSync(file, "utf8")
    const download = c.req.query("download") === "1"
    return c.body(
      c.req.query("pick") === "1" ? injectScript(html, PICKER_SCRIPT) : html,
      200,
      {
        "content-type": "text/html; charset=utf-8",
        "content-security-policy": "sandbox allow-scripts",
        "cache-control": "no-cache",
        ...(download && {
          "content-disposition": `attachment; filename="mockup-${id}-v${v}.html"`,
        }),
      }
    )
  })
}
