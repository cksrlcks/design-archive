import { existsSync, readFileSync } from "node:fs"
import type { DatabaseSync } from "node:sqlite"
import { randomUUID } from "node:crypto"
import { Hono, type Context } from "hono"
import { z } from "zod"

import { COMPONENT_TYPES } from "../common/component-types.ts"

import type { AnalysisRunner } from "./analysis/run-analysis.ts"
import { validateCaptureUrl, type CaptureFn } from "./capture.ts"
import { config } from "./config.ts"
import type { MockupEvents } from "./mockup/mockup-events.ts"
import type { MockupRunner } from "./mockup/mockup-runner.ts"
import { registerMockupRoutes } from "./mockup/mockup-routes.ts"
import {
  removeFile,
  removeSourceDir,
  resolveImagePath,
  saveImage,
} from "./files.ts"
import {
  createItem,
  createSource,
  deleteItem,
  getItem,
  getSetting,
  getSource,
  listItems,
  setPending,
  updateItem,
  type ItemStatus,
} from "./repo.ts"

export type AppDeps = {
  db: DatabaseSync
  dataDir: string
  capture: CaptureFn
  analysis: AnalysisRunner
  mockups: MockupRunner
  mockupEvents: MockupEvents
}

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"]
const EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
}
const CONTENT_TYPE: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
}

const rectSchema = z.object({
  x: z.number().int().min(0),
  y: z.number().int().min(0),
  w: z.number().int().positive(),
  h: z.number().int().positive(),
})
const metaSchema = z
  .array(z.object({ rect: rectSchema, memo: z.string().max(500).optional() }))
  .min(1)
const patchSchema = z.object({
  componentType: z.enum(COMPONENT_TYPES).optional(),
  tags: z.array(z.string().max(50)).max(30).optional(),
  memo: z.string().max(500).nullable().optional(),
})
const ITEM_STATUSES: ItemStatus[] = ["pending", "analyzing", "done", "failed"]

const bad = (c: Context, message: string) => c.json({ message }, 400)
const notFound = (c: Context) => c.json({ message: "Not found" }, 404)

function isImage(v: unknown): v is File {
  return (
    v instanceof File &&
    IMAGE_TYPES.includes(v.type) &&
    v.size > 0 &&
    v.size <= config.MAX_UPLOAD_BYTES
  )
}

const idParam = (c: Context) => {
  const id = Number(c.req.param("id"))
  return Number.isInteger(id) && id > 0 ? id : null
}

const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"])
const isLocal = (url: string) => {
  try {
    return LOCAL_HOSTS.has(new URL(url).hostname)
  } catch {
    return false
  }
}

export function createApp(deps: AppDeps) {
  const { db, dataDir } = deps
  const app = new Hono()

  // 이 기기 전용 앱: 다른 사이트(CSRF)나 DNS rebinding 으로 들어온 요청은 막는다
  app.use("*", async (c, next) => {
    const host = c.req.header("host") ?? new URL(c.req.url).host
    const origin = c.req.header("origin")
    const mutating = !["GET", "HEAD", "OPTIONS"].includes(c.req.method)
    if (!isLocal(`http://${host}`) || (mutating && origin && !isLocal(origin)))
      return c.json({ message: "이 기기에서 연 화면에서만 쓸 수 있어요" }, 403)
    await next()
  })

  app.get("/api/health", (c) => c.json({ ok: true }))

  app.post("/api/sources", async (c) => {
    const form = await c.req.formData().catch(() => null)
    const file = form?.get("file")
    if (!isImage(file)) return bad(c, "png, jpg, webp 이미지만 올릴 수 있어요")
    const ext = EXT[file.type]
    const sourceId = createSource(db, { kind: "upload", originalPath: "" })
    const originalPath = saveImage(
      dataDir,
      sourceId,
      `original.${ext}`,
      new Uint8Array(await file.arrayBuffer())
    )
    db.prepare("UPDATE sources SET original_path = ? WHERE id = ?").run(
      originalPath,
      sourceId
    )
    return c.json({ sourceId, originalUrl: "/" + originalPath }, 201)
  })

  app.post("/api/captures", async (c) => {
    const body = (await c.req.json().catch(() => null)) as { url?: unknown } | null
    const url = typeof body?.url === "string" ? validateCaptureUrl(body.url) : null
    if (!url) return bad(c, "http 또는 https 주소만 캡처할 수 있어요")
    let shot: Awaited<ReturnType<CaptureFn>>
    try {
      shot = await deps.capture(url)
    } catch (err) {
      const message = err instanceof Error ? err.message : "캡처 실패"
      return c.json({ message }, 502)
    }
    const sourceId = createSource(db, {
      kind: "url",
      url: url.href,
      pageTitle: shot.pageTitle,
      originalPath: "",
    })
    const originalPath = saveImage(dataDir, sourceId, "original.png", shot.png)
    db.prepare("UPDATE sources SET original_path = ? WHERE id = ?").run(
      originalPath,
      sourceId
    )
    return c.json(
      { sourceId, originalUrl: "/" + originalPath, pageTitle: shot.pageTitle },
      201
    )
  })

  app.post("/api/sources/:id/items", async (c) => {
    const sourceId = idParam(c)
    if (!sourceId || !getSource(db, sourceId)) return notFound(c)
    const form = await c.req.formData().catch(() => null)
    if (!form) return bad(c, "폼 데이터가 필요해요")
    const crops = form.getAll("crops")
    let meta: z.infer<typeof metaSchema>
    try {
      meta = metaSchema.parse(JSON.parse(String(form.get("meta"))))
    } catch {
      return bad(c, "meta가 올바르지 않아요")
    }
    if (crops.length !== meta.length) return bad(c, "crops와 meta 개수가 달라요")
    if (!crops.every(isImage)) return bad(c, "crops는 이미지여야 해요")
    const itemIds: number[] = []
    for (const [i, crop] of crops.entries()) {
      const m = meta[i]!
      const cropPath = saveImage(
        dataDir,
        sourceId,
        `${randomUUID()}.png`,
        new Uint8Array(await crop.arrayBuffer())
      )
      itemIds.push(createItem(db, { sourceId, cropPath, rect: m.rect, memo: m.memo }))
    }
    return c.json({ itemIds }, 201)
  })

  app.get("/api/items", (c) => {
    const q = c.req.query()
    const component = z.enum(COMPONENT_TYPES).safeParse(q.component).data
    const status = ITEM_STATUSES.find((s) => s === q.status)
    return c.json({
      items: listItems(db, {
        component,
        status,
        q: q.q?.trim() || undefined,
        color: q.color?.trim() || undefined,
      }),
    })
  })

  app.get("/api/items/:id", (c) => {
    const id = idParam(c)
    const item = id ? getItem(db, id) : undefined
    return item ? c.json(item) : notFound(c)
  })

  app.patch("/api/items/:id", async (c) => {
    const id = idParam(c)
    if (!id) return notFound(c)
    const parsed = patchSchema.safeParse(await c.req.json().catch(() => null))
    if (!parsed.success) return bad(c, "입력값이 올바르지 않아요")
    if (!updateItem(db, id, parsed.data)) return notFound(c)
    return c.json(getItem(db, id))
  })

  app.delete("/api/items/:id", (c) => {
    const id = idParam(c)
    const removed = id ? deleteItem(db, id) : null
    if (!removed) return notFound(c)
    removeFile(dataDir, removed.cropPath)
    if (removed.orphanOriginalPath) {
      const sourceId = Number(removed.orphanOriginalPath.split("/")[1])
      removeSourceDir(dataDir, sourceId)
    }
    return c.body(null, 204)
  })

  app.get("/api/status", (c) => c.json(deps.analysis.status()))

  app.post("/api/analysis/run", async (c) =>
    c.json(await deps.analysis.run(), 202)
  )

  app.post("/api/items/:id/reanalyze", async (c) => {
    const id = idParam(c)
    if (!id || !getItem(db, id)) return notFound(c)
    if (!setPending(db, id)) return c.json({ message: "이미 분석 중이에요" }, 409)
    return c.json(await deps.analysis.run(), 202)
  })

  app.get("/api/taste", (c) => {
    const file = `${dataDir}/taste.md`
    return c.json({
      markdown: existsSync(file) ? readFileSync(file, "utf8") : "",
      updatedAt: getSetting(db, "taste_updated_at"),
    })
  })

  registerMockupRoutes(app, deps)

  app.get("/images/*", (c) => {
    const full = resolveImagePath(dataDir, c.req.path.slice("/images/".length))
    if (!full || !existsSync(full)) return c.notFound()
    const ext = full.split(".").pop() ?? ""
    return c.body(readFileSync(full), 200, {
      "content-type": CONTENT_TYPE[ext] ?? "application/octet-stream",
      "cache-control": "public, max-age=31536000, immutable",
    })
  })

  return app
}
