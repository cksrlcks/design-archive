import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import type { DatabaseSync } from "node:sqlite"

import type { RunClaude } from "../analysis/claude-runner.ts"
import { mockupPath, versionFile, writeDataFile } from "../files.ts"
import { extractHtml } from "./extract-html.ts"
import type { MockupEvents } from "./mockup-events.ts"
import { buildCreatePrompt, buildEditPrompt } from "./mockup-prompt.ts"
import {
  failTurn,
  finishTurn,
  getMockup,
  getSpecPath,
  getTurn,
  listReferences,
} from "./mockup-repo.ts"

export type MockupRunner = {
  /** startTurn 으로 받은 요청을 백그라운드에서 처리한다 */
  start(turnId: number): void
}

const TIMEOUT_MS = 900_000

export function createMockupRunner(d: {
  db: DatabaseSync
  dataDir: string
  runClaude: RunClaude
  events: MockupEvents
}): MockupRunner {
  const abs = (rel: string) => join(d.dataDir, rel).replaceAll("\\", "/")

  async function run(turnId: number) {
    const turn = getTurn(d.db, turnId)
    if (!turn) return
    const { mockupId } = turn
    try {
      const tasteFile = join(d.dataDir, "taste.md")
      const taste = existsSync(tasteFile) ? readFileSync(tasteFile, "utf8") : ""
      const refs = listReferences(d.db)
      const specPath = getSpecPath(d.db, mockupId)
      const prompt =
        turn.baseVersion === 0
          ? buildCreatePrompt({
              request: turn.request,
              specAbsPath: specPath && abs(specPath),
              taste,
              refs,
              abs,
            })
          : buildEditPrompt({
              html: readFileSync(
                abs(mockupPath(mockupId, versionFile(turn.baseVersion))),
                "utf8"
              ),
              request: turn.request,
              target: turn.target,
              taste,
              refs,
              abs,
            })
      const out = await d.runClaude({
        prompt,
        addDir: d.dataDir,
        timeoutMs: TIMEOUT_MS,
      })
      const html = extractHtml(out.text)
      if (!html)
        throw new Error(`HTML 문서를 받지 못했어요: ${out.text.slice(0, 200)}`)
      const mockup = getMockup(d.db, mockupId)
      if (!mockup) return // 만드는 중에 지워졌다
      // 새 파일로만 쓴다: 이전 버전은 그대로 남는다
      const version = mockup.version + 1
      writeDataFile(d.dataDir, mockupPath(mockupId, versionFile(version)), html)
      finishTurn(d.db, mockupId, turnId, version)
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      failTurn(d.db, mockupId, turnId, `시안을 만들지 못했어요: ${message}`)
    }
    d.events.publish(mockupId, { type: "changed" })
  }

  return {
    start(turnId) {
      void run(turnId).catch((err) => console.error("시안 실행 오류:", err))
    },
  }
}
