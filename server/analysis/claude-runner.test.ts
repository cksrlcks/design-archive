import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, expect, test } from "vitest"

import { createRunClaude } from "./claude-runner.ts"

let dir: string
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "runner-"))
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

// 가짜 claude: 주어진 node 코드를 실행하는 스크립트
const fake = (code: string) => {
  const file = join(dir, "fake-claude.mjs")
  writeFileSync(file, code)
  return createRunClaude(process.execPath, [file])
}

test("stdin을 읽기 전에 끝나도 프로세스가 죽지 않고 reject한다", async () => {
  const run = fake("process.exit(1)")
  await expect(
    run({ prompt: "가".repeat(300_000), addDir: dir, timeoutMs: 10_000 })
  ).rejects.toThrow("종료 코드 1")
})

test("structured_output과 result를 돌려준다", async () => {
  const run = fake(
    `process.stdin.resume();process.stdin.on("end",()=>console.log(JSON.stringify({result:"한글 결과",structured_output:{a:1}})))`
  )
  expect(await run({ prompt: "p", addDir: dir, timeoutMs: 10_000 })).toEqual({
    structured: { a: 1 },
    text: "한글 결과",
  })
})
