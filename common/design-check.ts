/** COVA self-test 항목 중 기계로 잴 수 있는 것 */
export type DesignIssueCode =
  | "overflow" // 가로로 넘침
  | "text-center" // 버튼 · 뱃지 · 칩 글자가 세로 정중앙이 아님
  | "font" // Pretendard 가 적용되지 않음
  | "image" // 깨진 이미지
  | "squeezed" // 모바일에서 글이 좁은 칸에 끼임 (1열로 정리되지 않음)

export type DesignIssue = {
  code: DesignIssueCode
  /** 잰 화면 너비 (px) */
  width: number
  message: string
  /** 문제 요소를 사람이 알아볼 수 있게: 태그 · 클래스 · 글 앞부분 */
  where?: string
}

const MAX_REQUEST = 2000

/** 디자인 점검 결과를 "이대로 고쳐 주세요" 수정 요청 글로 (자동 재수정 · 고치기 버튼이 같이 쓴다) */
export function buildFixRequest(issues: DesignIssue[]): string {
  const lines = issues.map(
    (i) =>
      `- [${i.width < 768 ? "모바일" : "PC"} ${i.width}px] ${i.message}${i.where ? ` — ${i.where}` : ""}`
  )
  return `디자인 점검에서 찾은 문제를 고쳐 주세요. 다른 곳은 그대로 두세요.\n${lines.join("\n")}`.slice(
    0,
    MAX_REQUEST
  )
}
