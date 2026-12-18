import { existsSync, readFileSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"

/** cova-make-design 스킬의 참고 문서 폴더. COVA_SKILL_DIR 로 바꿀 수 있다 */
export const COVA_DIR =
  process.env.COVA_SKILL_DIR ??
  join(homedir(), ".claude", "skills", "cova-make-design", "references")

/** 이 앱과 안 맞는 절: 외부 이미지 URL 을 쓰라는 규칙(모델이 주소를 확인할 수 없어 깨진 이미지가 된다) */
const DROP_SECTIONS = ["## 이미지"]

function read(dir: string, name: string): string {
  const file = join(dir, name)
  return existsSync(file) ? readFileSync(file, "utf8") : ""
}

/**
 * COVA 디자인 규칙 + 트렌드 문서를 시안 프롬프트에 넣을 글로 읽는다.
 * 스킬이 없으면 "" — 그때는 취향만으로 만든다.
 */
export function loadCovaRules(dir = COVA_DIR): string {
  const rules = read(dir, "design-rules.md")
    .split(/^(?=## )/m)
    .filter((s) => !DROP_SECTIONS.some((h) => s.startsWith(h)))
    .join("")
    .trim()
  const trends = read(dir, "design-trends.md").trim()
  return [rules, trends].filter(Boolean).join("\n\n---\n\n")
}
