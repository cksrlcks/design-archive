import type { Rect } from "@/entities/item"

type Size = { w: number; h: number }

const MIN_SIZE = 8

/** 화면에 축소해 보인 좌표를 원본 픽셀 좌표로 바꾼다. 이미지 밖은 자르고, 너무 작으면 null */
export function toNaturalRect(r: Rect, displayed: Size, natural: Size): Rect | null {
  const x1 = Math.max(0, Math.min(r.x, r.x + r.w))
  const y1 = Math.max(0, Math.min(r.y, r.y + r.h))
  const x2 = Math.min(displayed.w, Math.max(r.x, r.x + r.w))
  const y2 = Math.min(displayed.h, Math.max(r.y, r.y + r.h))
  const sx = natural.w / displayed.w
  const sy = natural.h / displayed.h
  const rect = {
    x: Math.round(x1 * sx),
    y: Math.round(y1 * sy),
    w: Math.round((x2 - x1) * sx),
    h: Math.round((y2 - y1) * sy),
  }
  return rect.w >= MIN_SIZE && rect.h >= MIN_SIZE ? rect : null
}
