import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import type { DatabaseSync } from "node:sqlite"

import { buildFixRequest } from "../../common/design-check.ts"
import type { RunClaude } from "../analysis/claude-runner.ts"
import { mockupPath, versionFile, writeDataFile } from "../files.ts"
import { loadCovaRules } from "./cova-rules.ts"
import type { CheckDesign } from "./design-check.ts"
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
  setTurnIssues,
  type ReferenceItem,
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
  checkDesign: CheckDesign
  /** COVA 디자인 규칙 글 (없으면 "") */
  covaRules?: () => string
}): MockupRunner {
  const covaRules = d.covaRules ?? loadCovaRules
  const abs = (rel: string) => join(d.dataDir, rel).replaceAll("\\", "/")

  async function generate(prompt: string): Promise<string> {
    const out = await d.runClaude({
      prompt,
      addDir: d.dataDir,
      timeoutMs: TIMEOUT_MS,
    })
    const html = extractHtml(out.text)
    if (!html)
      throw new Error(`HTML 문서를 받지 못했어요: ${out.text.slice(0, 200)}`)
    return html
  }

  // 점검이 실패해도 시안은 살린다 (결과만 null)
  const check = (html: string) =>
    d.checkDesign(html).catch((err) => {
      console.error("디자인 점검 실패:", err)
      return null
    })

  /** COVA self-test: 점검해서 문제가 있으면 한 번 자동으로 고치고 다시 잰다 */
  async function checkAndFix(
    mockupId: number,
    turnId: number,
    html: string,
    ctx: { taste: string; refs: ReferenceItem[] }
  ) {
    const issues = await check(html)
    const asIs = { html, issues, autoFixed: 0 }
    if (!issues?.length) return asIs
    setTurnIssues(d.db, turnId, issues) // 화면: "n개를 찾아 고치는 중"
    d.events.publish(mockupId, { type: "changed" })
    try {
      const fixed = await generate(
        buildEditPrompt({
          html,
          request: buildFixRequest(issues),
          target: null,
          ...ctx,
          abs,
        })
      )
      const left = await check(fixed)
      // 다시 잰 문제가 줄었을 때만 고친 것을 쓴다
      if (left && left.length < issues.length)
        return { html: fixed, issues: left, autoFixed: issues.length - left.length }
    } catch (err) {
      console.error("자동 재수정 실패:", err)
    }
    return asIs
  }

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
              covaRules: covaRules(),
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
      const result = await checkAndFix(mockupId, turnId, await generate(prompt), {
        taste,
        refs,
      })
      const mockup = getMockup(d.db, mockupId)
      if (!mockup) return // 만드는 중에 지워졌다
      // 새 파일로만 쓴다: 이전 버전은 그대로 남는다
      const version = mockup.version + 1
      writeDataFile(
        d.dataDir,
        mockupPath(mockupId, versionFile(version)),
        result.html
      )
      finishTurn(d.db, mockupId, turnId, version, result.issues, result.autoFixed)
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
