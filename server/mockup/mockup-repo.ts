import type { DatabaseSync, SQLInputValue } from "node:sqlite"

import type { ComponentType } from "../../common/component-types.ts"
import type { DesignIssue } from "./design-check.ts"

export type MockupStatus = "generating" | "done" | "failed"

/** 화면에서 고른 영역 */
export type MockupTarget = { selector: string; html: string; label?: string }

export type MockupTurn = {
  id: number
  request: string
  target: MockupTarget | null
  baseVersion: number
  /** 이 요청으로 만든 버전. 진행 중이거나 실패면 null */
  version: number | null
  error: string | null
  /**
   * 디자인 점검 결과. 만드는 중이면 자동으로 고치고 있는 문제, 끝나면 남은 문제.
   * 점검 전이거나 점검이 실패하면 null
   */
  issues: DesignIssue[] | null
  /** 자동 재수정으로 고친 문제 수 */
  autoFixed: number
  createdAt: string
}

export type MockupSummary = {
  id: number
  title: string
  status: MockupStatus
  /** 마지막 버전 (0 = 아직 없음) */
  version: number
  specName: string | null
  createdAt: string
  updatedAt: string
}

export type MockupDetail = MockupSummary & { turns: MockupTurn[] }

type Row = Record<string, SQLInputValue>

const now = () => new Date().toISOString()

function toSummary(r: Row): MockupSummary {
  return {
    id: Number(r.id),
    title: String(r.title),
    status: r.status as MockupStatus,
    version: Number(r.version),
    specName: (r.spec_name as string | null) ?? null,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }
}

function toTurn(r: Row): MockupTurn {
  return {
    id: Number(r.id),
    request: String(r.request),
    target: r.target ? (JSON.parse(String(r.target)) as MockupTarget) : null,
    baseVersion: Number(r.base_version),
    version: r.version === null ? null : Number(r.version),
    error: (r.error as string | null) ?? null,
    issues: r.issues ? (JSON.parse(String(r.issues)) as DesignIssue[]) : null,
    autoFixed: Number(r.auto_fixed ?? 0),
    createdAt: String(r.created_at),
  }
}

export function createMockup(db: DatabaseSync, title: string): number {
  const t = now()
  const res = db
    .prepare(
      "INSERT INTO mockups (title, status, created_at, updated_at) VALUES (?, 'done', ?, ?)"
    )
    .run(title, t, t)
  return Number(res.lastInsertRowid)
}

export function setSpec(
  db: DatabaseSync,
  id: number,
  name: string,
  path: string
): void {
  db.prepare(
    "UPDATE mockups SET spec_name = ?, spec_path = ? WHERE id = ?"
  ).run(name, path, id)
}

export function listMockups(db: DatabaseSync): MockupSummary[] {
  return (
    db.prepare("SELECT * FROM mockups ORDER BY updated_at DESC").all() as Row[]
  ).map(toSummary)
}

export function getMockup(
  db: DatabaseSync,
  id: number
): MockupDetail | undefined {
  const r = db.prepare("SELECT * FROM mockups WHERE id = ?").get(id) as
    Row | undefined
  if (!r) return undefined
  const turns = db
    .prepare("SELECT * FROM mockup_turns WHERE mockup_id = ? ORDER BY id")
    .all(id) as Row[]
  return { ...toSummary(r), turns: turns.map(toTurn) }
}

export function getSpecPath(db: DatabaseSync, id: number): string | null {
  const r = db.prepare("SELECT spec_path FROM mockups WHERE id = ?").get(id) as
    Row | undefined
  return (r?.spec_path as string | null) ?? null
}

/** 요청을 하나 받는다. 이미 만드는 중이면 null */
export function startTurn(
  db: DatabaseSync,
  mockupId: number,
  t: { request: string; target: MockupTarget | null; baseVersion: number }
): number | null {
  const res = db
    .prepare(
      "UPDATE mockups SET status = 'generating', updated_at = ? WHERE id = ? AND status != 'generating'"
    )
    .run(now(), mockupId)
  if (res.changes === 0) return null
  const turn = db
    .prepare(
      "INSERT INTO mockup_turns (mockup_id, request, target, base_version, created_at) VALUES (?, ?, ?, ?, ?)"
    )
    .run(
      mockupId,
      t.request,
      t.target ? JSON.stringify(t.target) : null,
      t.baseVersion,
      now()
    )
  return Number(turn.lastInsertRowid)
}

export function getTurn(
  db: DatabaseSync,
  turnId: number
): (MockupTurn & { mockupId: number }) | undefined {
  const r = db
    .prepare("SELECT * FROM mockup_turns WHERE id = ?")
    .get(turnId) as Row | undefined
  return r ? { ...toTurn(r), mockupId: Number(r.mockup_id) } : undefined
}

export function finishTurn(
  db: DatabaseSync,
  mockupId: number,
  turnId: number,
  version: number,
  issues: DesignIssue[] | null = null,
  autoFixed = 0
): void {
  db.prepare(
    "UPDATE mockup_turns SET version = ?, issues = ?, auto_fixed = ? WHERE id = ?"
  ).run(version, issues && JSON.stringify(issues), autoFixed, turnId)
  db.prepare(
    "UPDATE mockups SET status = 'done', version = ?, updated_at = ? WHERE id = ?"
  ).run(version, now(), mockupId)
}

/** 만드는 중에 점검 결과를 남긴다 (자동 재수정 중인 문제를 화면에 보이려고) */
export function setTurnIssues(
  db: DatabaseSync,
  turnId: number,
  issues: DesignIssue[]
): void {
  db.prepare("UPDATE mockup_turns SET issues = ? WHERE id = ?").run(
    JSON.stringify(issues),
    turnId
  )
}

export function failTurn(
  db: DatabaseSync,
  mockupId: number,
  turnId: number,
  error: string
): void {
  db.prepare("UPDATE mockup_turns SET error = ? WHERE id = ?").run(
    error,
    turnId
  )
  db.prepare(
    "UPDATE mockups SET status = 'failed', updated_at = ? WHERE id = ?"
  ).run(now(), mockupId)
}

export function deleteMockup(db: DatabaseSync, id: number): boolean {
  return db.prepare("DELETE FROM mockups WHERE id = ?").run(id).changes > 0
}

/** 만드는 도중 앱이 꺼졌던 시안을 실패로 돌린다 */
export function resetStuckMockups(db: DatabaseSync): void {
  db.prepare(
    "UPDATE mockup_turns SET error = '앱이 꺼져서 멈췄어요. 다시 요청해 주세요' WHERE version IS NULL AND error IS NULL"
  ).run()
  db.prepare(
    "UPDATE mockups SET status = 'failed' WHERE status = 'generating'"
  ).run()
}

export type ReferenceItem = {
  id: number
  componentType: ComponentType
  summary: string | null
  memo: string | null
  tags: string[]
  cropPath: string
}

/** 시안 프롬프트에 넣을 최근 분석 완료 항목 */
export function listReferences(db: DatabaseSync, limit = 80): ReferenceItem[] {
  return (
    db
      .prepare(
        "SELECT id, component_type, summary, memo, tags, crop_path FROM items WHERE status = 'done' ORDER BY id DESC LIMIT ?"
      )
      .all(limit) as Row[]
  ).map((r) => ({
    id: Number(r.id),
    componentType: r.component_type as ComponentType,
    summary: (r.summary as string | null) ?? null,
    memo: (r.memo as string | null) ?? null,
    tags: typeof r.tags === "string" && r.tags ? r.tags.split(" ") : [],
    cropPath: String(r.crop_path),
  }))
}
