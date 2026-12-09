import { spawn } from "node:child_process"

export type RunClaude = (o: {
  prompt: string
  jsonSchema?: object
  addDir: string
  timeoutMs: number
}) => Promise<{ structured?: unknown; text: string }>

type CliOutput = {
  is_error?: boolean
  result?: unknown
  structured_output?: unknown
}

/** bin 으로 Claude Code를 실행하는 RunClaude 를 만든다 (테스트는 가짜 실행 파일을 넘긴다) */
export const createRunClaude =
  (bin: string, preArgs: string[] = []): RunClaude =>
  ({ prompt, jsonSchema, addDir, timeoutMs }) =>
  new Promise((resolve, reject) => {
    const args = [
      ...preArgs,
      "-p",
      "--output-format",
      "json",
      // 도구는 Read 하나만 켠다. --allowedTools 는 사용자 전역 허용 목록에 "더할" 뿐이라
      // 캡처한 웹페이지 글자로 프롬프트 인젝션이 들어와도 다른 도구를 못 쓰게 막는다.
      "--tools",
      "Read",
      "--strict-mcp-config",
      "--no-session-persistence",
      "--add-dir",
      addDir,
      ...(jsonSchema ? ["--json-schema", JSON.stringify(jsonSchema)] : []),
    ]
    // 프롬프트는 stdin으로 보낸다 (Windows 인자 길이·따옴표 문제 회피)
    const child = spawn(bin, args, { cwd: addDir, shell: false })
    let stdout = ""
    let stderr = ""
    const timer = setTimeout(() => {
      child.kill()
      reject(new Error(`${Math.round(timeoutMs / 1000)}초 안에 끝나지 않았어요`))
    }, timeoutMs)
    child.stdout.on("data", (d) => (stdout += d))
    child.stderr.on("data", (d) => (stderr += d))
    child.on("error", (err) => {
      clearTimeout(timer)
      reject(new Error(`claude 실행 실패: ${err.message}`))
    })
    child.on("close", (code) => {
      clearTimeout(timer)
      let out: CliOutput
      try {
        out = JSON.parse(stdout) as CliOutput
      } catch {
        return reject(
          new Error(`claude 종료 코드 ${code}: ${(stderr || stdout).slice(0, 300)}`)
        )
      }
      if (code !== 0 || out.is_error)
        return reject(new Error(String(out.result ?? stderr).slice(0, 300)))
      resolve({ structured: out.structured_output, text: String(out.result ?? "") })
    })
    // claude 가 stdin 을 다 읽기 전에 끝나면 EOF/EPIPE 가 난다. 원인은 close 에서 보고한다.
    child.stdin.on("error", () => {})
    child.stdin.end(prompt)
  })

/** 이 PC에 로그인된 Claude Code를 `claude -p` 로 실행한다. 이미지 읽기(Read)만 허용. */
export const runClaude = createRunClaude("claude")
