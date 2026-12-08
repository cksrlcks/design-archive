export const COMPONENT_TYPES = [
  "nav",
  "hero",
  "section",
  "card",
  "button",
  "form",
  "pricing",
  "list",
  "modal",
  "footer",
  "typography",
  "color",
  "illustration",
  "other",
] as const

export type ComponentType = (typeof COMPONENT_TYPES)[number]

export const COMPONENT_LABELS: Record<ComponentType, string> = {
  nav: "내비게이션/헤더",
  hero: "히어로",
  section: "섹션 레이아웃",
  card: "카드",
  button: "버튼",
  form: "폼·입력",
  pricing: "가격표",
  list: "리스트·테이블",
  modal: "모달·오버레이",
  footer: "푸터",
  typography: "타이포그래피",
  color: "색 조합",
  illustration: "아이콘·일러스트",
  other: "기타",
}

export function isComponentType(value: unknown): value is ComponentType {
  return COMPONENT_TYPES.includes(value as ComponentType)
}
