import type { DatabaseSync, SQLInputValue } from "node:sqlite"

import type { Analysis } from "../common/analysis-schema.ts"
import type { ComponentType } from "../common/component-types.ts"

export type ItemStatus = "pending" | "analyzing" | "done" | "failed"
export type Rect = { x: number; y: number; w: number; h: number }
export type SourceKind = "upload" | "url"

export type ItemSummary = {
  id: number
  sourceId: number
  cropUrl: string
  status: ItemStatus
  componentType: ComponentType | null
  summary: string | null
  tags: string[]
  memo: string | null
  createdAt: string
}

export type ItemDetail = ItemSummary & {
  rect: Rect
  analysis: Analysis | null
  error: string | null
  analyzedAt: string | null
  source: {
    id: number
    kind: SourceKind
    url: string | null
    pageTitle: string | null
    originalUrl: string
  }
}

export type SourceRow = {
  id: number
  kind: SourceKind
  url: string | null
  pageTitle: string | null
  originalPath: string
}

/** 분석에 필요한 최소 정보 */
export type ItemRow = {
  id: number
  sourceId: number
  cropPath: string
  originalPath: string
  memo: string | null
}

export type ItemFilter = {
  component?: ComponentType
  status?: ItemStatus
  q?: string
  color?: string
}

type SettingKey = "taste_dirty" | "last_run_at" | "taste_updated_at"

type Row = Record<string, SQLInputValue>

const now = () => new Date().toISOString()
const toUrl = (relPath: string) => "/" + relPath.replaceAll("\\", "/")
const splitWords = (s: unknown) =>
  typeof s === "string" && s ? s.split(" ") : []

function toSummary(r: Row): ItemSummary {
  return {
    id: Number(r.id),
    sourceId: Number(r.source_id),
    cropUrl: toUrl(String(r.crop_path)),
    status: r.status as ItemStatus,
    componentType: (r.component_type as ComponentType | null) ?? null,
    summary: (r.summary as string | null) ?? null,
    tags: splitWords(r.tags),
    memo: (r.memo as string | null) ?? null,
    createdAt: String(r.created_at),
  }
}

export function createSource(
  db: DatabaseSync,
  s: { kind: SourceKind; url?: string; pageTitle?: string; originalPath: string }
): number {
  const res = db
    .prepare(
      "INSERT INTO sources (kind, url, page_title, original_path, created_at) VALUES (?, ?, ?, ?, ?)"
    )
    .run(s.kind, s.url ?? null, s.pageTitle ?? null, s.originalPath, now())
  return Number(res.lastInsertRowid)
}

export function getSource(db: DatabaseSync, id: number): SourceRow | undefined {
  const r = db.prepare("SELECT * FROM sources WHERE id = ?").get(id) as
    | Row
    | undefined
  if (!r) return undefined
  return {
    id: Number(r.id),
    kind: r.kind as SourceKind,
    url: (r.url as string | null) ?? null,
    pageTitle: (r.page_title as string | null) ?? null,
    originalPath: String(r.original_path),
  }
}

export function createItem(
  db: DatabaseSync,
  i: { sourceId: number; cropPath: string; rect: Rect; memo?: string }
): number {
  const res = db
    .prepare(
      `INSERT INTO items (source_id, crop_path, crop_x, crop_y, crop_w, crop_h, memo, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
    )
    .run(
      i.sourceId,
      i.cropPath,
      i.rect.x,
      i.rect.y,
      i.rect.w,
      i.rect.h,
      i.memo?.trim() || null,
      now()
    )
  return Number(res.lastInsertRowid)
}

export function listItems(db: DatabaseSync, f: ItemFilter): ItemSummary[] {
  const where: string[] = []
  const params: SQLInputValue[] = []
  if (f.component) {
    where.push("component_type = ?")
    params.push(f.component)
  }
  if (f.status) {
    where.push("status = ?")
    params.push(f.status)
  }
  if (f.q) {
    where.push(
      "(summary LIKE ? OR tags LIKE ? OR memo LIKE ?)"
    )
    const like = `%${f.q}%`
    params.push(like, like, like)
  }
  if (f.color) {
    where.push("lower(colors) LIKE ?")
    params.push(`%${f.color.toLowerCase()}%`)
  }
  const sql = `SELECT * FROM items ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY id DESC`
  return (db.prepare(sql).all(...params) as Row[]).map(toSummary)
}

export function getItem(db: DatabaseSync, id: number): ItemDetail | undefined {
  const r = db
    .prepare(
      `SELECT items.*, sources.kind, sources.url, sources.page_title, sources.original_path
       FROM items JOIN sources ON sources.id = items.source_id WHERE items.id = ?`
    )
    .get(id) as Row | undefined
  if (!r) return undefined
  return {
    ...toSummary(r),
    rect: {
      x: Number(r.crop_x),
      y: Number(r.crop_y),
      w: Number(r.crop_w),
      h: Number(r.crop_h),
    },
    analysis: r.analysis ? (JSON.parse(String(r.analysis)) as Analysis) : null,
    error: (r.error as string | null) ?? null,
    analyzedAt: (r.analyzed_at as string | null) ?? null,
    source: {
      id: Number(r.source_id),
      kind: r.kind as SourceKind,
      url: (r.url as string | null) ?? null,
      pageTitle: (r.page_title as string | null) ?? null,
      originalUrl: toUrl(String(r.original_path)),
    },
  }
}

export function updateItem(
  db: DatabaseSync,
  id: number,
  p: { componentType?: ComponentType; tags?: string[]; memo?: string | null }
): boolean {
  const sets: string[] = []
  const params: SQLInputValue[] = []
  if (p.componentType !== undefined) {
    sets.push("component_type = ?")
    params.push(p.componentType)
  }
  if (p.tags !== undefined) {
    sets.push("tags = ?")
    params.push(p.tags.map((t) => t.trim().replaceAll(" ", "-")).filter(Boolean).join(" "))
  }
  if (p.memo !== undefined) {
    sets.push("memo = ?")
    params.push(p.memo?.trim() || null)
  }
  if (!sets.length) return getItem(db, id) !== undefined
  const res = db
    .prepare(`UPDATE items SET ${sets.join(", ")} WHERE id = ?`)
    .run(...params, id)
  if (res.changes === 0) return false
  setSetting(db, "taste_dirty", "1")
  return true
}

export function deleteItem(
  db: DatabaseSync,
  id: number
): { cropPath: string; orphanOriginalPath: string | null } | null {
  const r = db
    .prepare("SELECT crop_path, source_id FROM items WHERE id = ?")
    .get(id) as Row | undefined
  if (!r) return null
  db.prepare("DELETE FROM items WHERE id = ?").run(id)
  setSetting(db, "taste_dirty", "1")
  const left = db
    .prepare("SELECT count(*) AS n FROM items WHERE source_id = ?")
    .get(Number(r.source_id)) as Row
  let orphanOriginalPath: string | null = null
  if (Number(left.n) === 0) {
    orphanOriginalPath = getSource(db, Number(r.source_id))?.originalPath ?? null
    db.prepare("DELETE FROM sources WHERE id = ?").run(Number(r.source_id))
  }
  return { cropPath: String(r.crop_path), orphanOriginalPath }
}

export function claimPending(db: DatabaseSync): ItemRow[] {
  const rows = db
    .prepare(
      `UPDATE items SET status = 'analyzing', error = NULL WHERE status = 'pending'
       RETURNING id, source_id, crop_path, memo`
    )
    .all() as Row[]
  return rows
    .map((r) => ({
      id: Number(r.id),
      sourceId: Number(r.source_id),
      cropPath: String(r.crop_path),
      originalPath: getSource(db, Number(r.source_id))?.originalPath ?? "",
      memo: (r.memo as string | null) ?? null,
    }))
    .sort((a, b) => a.id - b.id)
}

export function saveAnalysis(
  db: DatabaseSync,
  id: number,
  a: Analysis
): boolean {
  const res = db
    .prepare(
      `UPDATE items SET status = 'done', component_type = ?, summary = ?, tags = ?, colors = ?,
       analysis = ?, error = NULL, analyzed_at = ? WHERE id = ? AND status = 'analyzing'`
    )
    .run(
      a.componentType,
      a.summary,
      a.tags.map((t) => t.replaceAll(" ", "-")).join(" "),
      a.colors.map((c) => c.hex).join(" "),
      JSON.stringify(a),
      now(),
      id
    )
  if (res.changes === 0) return false
  setSetting(db, "taste_dirty", "1")
  return true
}

export function markFailed(db: DatabaseSync, id: number, error: string): void {
  db.prepare("UPDATE items SET status = 'failed', error = ? WHERE id = ? AND status = 'analyzing'").run(
    error,
    id
  )
}

export function setPending(db: DatabaseSync, id: number): boolean {
  const res = db
    .prepare(
      "UPDATE items SET status = 'pending', error = NULL WHERE id = ? AND status != 'analyzing'"
    )
    .run(id)
  return res.changes > 0
}

export function resetStuck(db: DatabaseSync): number {
  return Number(
    db
      .prepare("UPDATE items SET status = 'pending' WHERE status = 'analyzing'")
      .run().changes
  )
}

export function countByStatus(db: DatabaseSync): Record<ItemStatus, number> {
  const counts: Record<ItemStatus, number> = {
    pending: 0,
    analyzing: 0,
    done: 0,
    failed: 0,
  }
  for (const r of db
    .prepare("SELECT status, count(*) AS n FROM items GROUP BY status")
    .all() as Row[])
    counts[r.status as ItemStatus] = Number(r.n)
  return counts
}

export function listDoneForTaste(db: DatabaseSync): {
  id: number
  componentType: ComponentType
  memo: string | null
  tags: string[]
  analysis: Analysis
}[] {
  return (
    db
      .prepare(
        "SELECT id, component_type, memo, tags, analysis FROM items WHERE status = 'done' ORDER BY id"
      )
      .all() as Row[]
  ).map((r) => ({
    id: Number(r.id),
    componentType: r.component_type as ComponentType,
    memo: (r.memo as string | null) ?? null,
    tags: splitWords(r.tags),
    analysis: JSON.parse(String(r.analysis)) as Analysis,
  }))
}

export function getSetting(db: DatabaseSync, key: SettingKey): string | null {
  const r = db.prepare("SELECT value FROM settings WHERE key = ?").get(key) as
    | Row
    | undefined
  return r ? String(r.value) : null
}

export function setSetting(
  db: DatabaseSync,
  key: SettingKey,
  value: string
): void {
  db.prepare(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
  ).run(key, value)
}
