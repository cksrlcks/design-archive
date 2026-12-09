import type { Rect } from "@/entities/item"

export function cropToBlob(img: HTMLImageElement, r: Rect): Promise<Blob> {
  const canvas = document.createElement("canvas")
  canvas.width = r.w
  canvas.height = r.h
  canvas.getContext("2d")!.drawImage(img, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h)
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("이미지를 자르지 못했어요"))),
      "image/png"
    )
  )
}
