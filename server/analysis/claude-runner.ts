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

/** 이 PC에 로그인된 Claude Code를 `claude -p` 로 실행한다. 이미지 읽기(Read)만 허용. */
export const runClaude: RunClaude = ({ prompt, jsonSchema, addDir, timeoutMs }) =>
  new Promise((resolve, reject) => {
    const args = [
      "-p",
      "--output-format",
      "json",
      "--allowedTools",
      "Read",
      "--add-dir",
      addDir,
      ...(jsonSchema ? ["--json-schema", JSON.stringify(jsonSchema)] : []),
    ]
    // 프롬프트는 stdin으로 보낸다 (Windows 인자 길이·따옴표 문제 회피)
    const child = spawn("claude", args, { cwd: addDir, shell: false })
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
    child.stdin.end(prompt)
  })
