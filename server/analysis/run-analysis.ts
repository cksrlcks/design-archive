import { join } from "node:path"
import type { DatabaseSync } from "node:sqlite"

import {
  analysisJsonSchema,
  analysisSchema,
} from "../../common/analysis-schema.ts"
import {
  claimPending,
  countByStatus,
  getSetting,
  markFailed,
  saveAnalysis,
  setSetting,
} from "../repo.ts"
import type { RunClaude } from "./claude-runner.ts"
import { buildItemPrompt } from "./item-prompt.ts"

export type AnalysisStatus = {
  pending: number
  failed: number
  running: boolean
  lastRunAt: string | null
  nextRunAt: string | null
}

export type AnalysisRunner = {
  /** 분석을 백그라운드로 시작한다. 이미 돌고 있으면 started:false */
  run(): Promise<{ started: boolean }>
  /** 진행 중인 실행이 끝날 때까지 기다린다 */
  whenIdle(): Promise<void>
  status(): AnalysisStatus
  start(): void
  stop(): void
}

const ITEM_TIMEOUT_MS = 180_000
const abs = (dataDir: string, rel: string) =>
  join(dataDir, rel).replaceAll("\\", "/")

export function createAnalysisRunner(d: {
  db: DatabaseSync
  dataDir: string
  runClaude: RunClaude
  rebuildTaste: () => Promise<void>
  intervalMs: number
}): AnalysisRunner {
  let current: Promise<void> | null = null
  let timer: ReturnType<typeof setInterval> | null = null
  let nextRunAt: string | null = null

  async function work() {
    // 실행 중에 들어온 항목(새 저장 · 다시 분석)까지 대기열이 빌 때까지 돈다
    for (let batch = claimPending(d.db); batch.length; batch = claimPending(d.db))
    for (const item of batch) {
      try {
        const out = await d.runClaude({
          prompt: buildItemPrompt({
            cropAbsPath: abs(d.dataDir, item.cropPath),
            originalAbsPath: abs(d.dataDir, item.originalPath),
            memo: item.memo,
          }),
          jsonSchema: analysisJsonSchema,
          addDir: d.dataDir,
          timeoutMs: ITEM_TIMEOUT_MS,
        })
        const parsed = analysisSchema.safeParse(out.structured)
        if (!parsed.success) {
          markFailed(
            d.db,
            item.id,
            `분석 결과 형식이 맞지 않아요: ${JSON.stringify(out.structured ?? out.text).slice(0, 200)}`
          )
          continue
        }
        // 분석 중 삭제된 항목이면 false — 결과를 버린다 (성공하면 taste_dirty 가 켜진다)
        saveAnalysis(d.db, item.id, parsed.data)
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err)
        markFailed(d.db, item.id, `분석을 실행하지 못했어요: ${message}`)
      }
    }
    if (getSetting(d.db, "taste_dirty") === "1") {
      try {
        await d.rebuildTaste()
      } catch (err) {
        console.error("취향 프로필 갱신 실패:", err)
      }
    }
    setSetting(d.db, "last_run_at", new Date().toISOString())
  }

  const runner: AnalysisRunner = {
    async run() {
      if (current) return { started: false }
      current = work()
        .catch((err) => console.error("분석 실행 오류:", err))
        .finally(() => {
          current = null
        })
      return { started: true }
    },
    async whenIdle() {
      await current
    },
    status() {
      const counts = countByStatus(d.db)
      return {
        pending: counts.pending,
        failed: counts.failed,
        running: current !== null,
        lastRunAt: getSetting(d.db, "last_run_at"),
        nextRunAt,
      }
    },
    start() {
      const schedule = () => {
        nextRunAt = new Date(Date.now() + d.intervalMs).toISOString()
      }
      schedule()
      timer = setInterval(() => {
        schedule()
        void runner.run()
      }, d.intervalMs)
    },
    stop() {
      if (timer) clearInterval(timer)
      timer = null
      nextRunAt = null
    },
  }
  return runner
}
