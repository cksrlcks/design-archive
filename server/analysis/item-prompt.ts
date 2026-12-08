import { COMPONENT_LABELS, COMPONENT_TYPES } from "../../common/component-types.ts"

const typeList = COMPONENT_TYPES.map((t) => `${t}(${COMPONENT_LABELS[t]})`).join(", ")

export function buildItemPrompt(i: {
  cropAbsPath: string
  originalAbsPath: string
  memo: string | null
}): string {
  return `당신은 웹 디자이너의 취향 아카이브를 정리하는 분석가예요.
사용자가 웹서핑 중 마음에 들어 잘라 저장한 디자인 조각을 분석해 주세요.
이 분석은 나중에 Claude Code가 이 사용자를 위해 웹 화면을 만들 때 취향 참고 자료로 씁니다.

1. Read 도구로 잘라낸 이미지를 여세요: ${i.cropAbsPath}
2. 필요하면 맥락용 원본 전체 화면도 보세요: ${i.originalAbsPath}

사용자 메모(왜 좋은지): ${i.memo ? `"${i.memo}" — 이 부분을 중심으로 분석하세요.` : "메모 없음 — 잘라낸 영역 전체에서 두드러진 특징을 뽑으세요."}

규칙:
- 구체적으로 쓰세요. 색은 hex로, 크기·간격·모서리·그림자·테두리는 대략의 수치나 비교로.
- "깔끔하고 모던한" 같은 어느 디자인에나 맞는 일반론은 쓰지 마세요.
- whyGood에는 이 조각만의 좋은 점을, 메모가 있으면 메모를 구체화해서 쓰세요.
- buildHints에는 Tailwind/CSS로 구현할 때 핵심이 되는 짧은 힌트를 쓰세요.
- componentType은 다음 중 하나: ${typeList}
- 모든 문장은 한국어로, 태그(tags)는 짧은 영어 소문자 키워드로.
- 결과는 지정된 JSON 스키마로만 답하세요.`
}
