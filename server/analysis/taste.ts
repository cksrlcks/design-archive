import { writeFileSync } from "node:fs"
import { join } from "node:path"
import type { DatabaseSync } from "node:sqlite"

import { COMPONENT_LABELS, type ComponentType } from "../../common/component-types.ts"
import { listDoneForTaste, setSetting } from "../repo.ts"
import type { RunClaude } from "./claude-runner.ts"

const TIMEOUT_MS = 300_000
const EMPTY = "아직 분석된 항목이 없어요.\n"

type DoneItem = ReturnType<typeof listDoneForTaste>[number]

const RULES = `규칙:
- 여러 항목에 걸쳐 반복되는 경향만 쓰세요. 한 번만 나온 특징은 빼세요.
- 각 경향 끝에 근거 항목을 (#3, #12) 처럼 붙이세요. 위 목록에 있는 번호만 쓰세요.
- 색은 hex로, 크기·간격·모서리는 대략의 수치로 구체적으로 쓰세요.
- "깔끔하고 모던한" 같은 어느 디자인에나 맞는 일반론은 쓰지 마세요.
- 한국어로, 마크다운만 출력하세요. 앞뒤 인사말 없이.`

const FORMAT = `출력 형식:
# 내 디자인 취향 (항목 N개 기준)
## 전체 취향
### 색
### 타이포그래피
### 레이아웃·여백
### 디테일 (모서리·그림자·테두리·모션)
### 분위기
## 컴포넌트별 취향
### <종류 이름>  ← 항목이 있는 종류만`

function itemLine(i: DoneItem) {
  const { buildHints: _, componentType: __, ...a } = i.analysis
  // 태그는 사용자가 고친 값(tags 컬럼)을 쓴다
  return JSON.stringify({ id: i.id, type: COMPONENT_LABELS[i.componentType], memo: i.memo, ...a, tags: i.tags })
}

function fullPrompt(items: DoneItem[]) {
  return `당신은 한 웹 디자이너의 취향을 정리하는 분석가예요.
아래는 이 사용자가 마음에 들어 모은 디자인 조각 ${items.length}개의 분석 결과예요 (한 줄에 하나, JSON).
이 문서는 나중에 Claude Code가 이 사용자를 위해 웹 화면을 만들 때 취향 기준으로 읽어요.

${items.map(itemLine).join("\n")}

${FORMAT}

${RULES}`
}

function groupPrompt(type: ComponentType, items: DoneItem[]) {
  return `아래는 한 웹 디자이너가 모은 "${COMPONENT_LABELS[type]}" 조각 ${items.length}개의 분석 결과예요 (JSON 한 줄씩).

${items.map(itemLine).join("\n")}

이 종류에서 이 사용자가 좋아하는 경향을 색·타이포·레이아웃·디테일·분위기로 나눠 짧은 목록으로 요약하세요.

${RULES}`
}

function mergePrompt(total: number, summaries: string[]) {
  return `아래는 한 웹 디자이너가 모은 디자인 조각 ${total}개를 컴포넌트 종류별로 요약한 결과예요.
이것들을 합쳐 하나의 취향 프로필을 만드세요. 이 문서는 나중에 Claude Code가 웹 화면을 만들 때 취향 기준으로 읽어요.

${summaries.join("\n\n---\n\n")}

${FORMAT}

${RULES}`
}

export async function rebuildTaste(d: {
  db: DatabaseSync
  dataDir: string
  runClaude: RunClaude
  chunkThreshold?: number
}): Promise<void> {
  // 먼저 내린다: 재생성 도중 바뀐 것은 다시 1이 되어 다음 실행에서 반영된다
  setSetting(d.db, "taste_dirty", "0")
  try {
    await build(d)
  } catch (err) {
    setSetting(d.db, "taste_dirty", "1")
    throw err
  }
}

async function build(d: { db: DatabaseSync; dataDir: string; runClaude: RunClaude; chunkThreshold?: number }) {
  const items = listDoneForTaste(d.db)
  const ask = async (prompt: string) =>
    (await d.runClaude({ prompt, addDir: d.dataDir, timeoutMs: TIMEOUT_MS })).text.trim()

  let markdown: string
  if (items.length === 0) {
    markdown = EMPTY
  } else if (items.length <= (d.chunkThreshold ?? 150)) {
    markdown = await ask(fullPrompt(items))
  } else {
    const groups = Map.groupBy(items, (i) => i.componentType)
    const summaries: string[] = []
    for (const [type, group] of groups)
      summaries.push(`## ${COMPONENT_LABELS[type]} (${group.length}개)\n${await ask(groupPrompt(type, group))}`)
    markdown = await ask(mergePrompt(items.length, summaries))
  }

  writeFileSync(join(d.dataDir, "taste.md"), markdown.endsWith("\n") ? markdown : markdown + "\n")
  setSetting(d.db, "taste_updated_at", new Date().toISOString())
}
