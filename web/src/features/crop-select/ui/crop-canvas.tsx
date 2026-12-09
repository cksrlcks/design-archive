import { useRef, useState, type PointerEvent, type RefObject } from "react"

import type { Rect } from "@/entities/item"
import { cx } from "@/shared/lib/cx"

import { toNaturalRect } from "../lib/to-natural-rect"
import type { CropRegion } from "../model/use-crop-regions"

type Props = {
  src: string
  imgRef: RefObject<HTMLImageElement | null>
  natural: { w: number; h: number } | null
  regions: CropRegion[]
  onLoad: (natural: { w: number; h: number }) => void
  onAdd: (rect: Rect) => void
  className?: string
}

const pct = (v: number, total: number) => `${(v / total) * 100}%`

export function CropCanvas({ src, imgRef, natural, regions, onLoad, onAdd, className }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [draft, setDraft] = useState<Rect | null>(null)

  const point = (e: PointerEvent) => {
    const r = box.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const finish = () => {
    const el = box.current
    if (draft && el && natural) {
      const rect = toNaturalRect(draft, { w: el.clientWidth, h: el.clientHeight }, natural)
      if (rect) onAdd(rect)
    }
    setDraft(null)
  }

  return (
    <div
      ref={box}
      className={cx("relative cursor-crosshair touch-none select-none", className)}
      onPointerDown={(e) => {
        if (!natural || e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        const p = point(e)
        setDraft({ ...p, w: 0, h: 0 })
      }}
      onPointerMove={(e) => {
        if (!draft) return
        const p = point(e)
        setDraft({ ...draft, w: p.x - draft.x, h: p.y - draft.y })
      }}
      onPointerUp={finish}
      onPointerCancel={() => setDraft(null)}
    >
      <img
        ref={imgRef}
        src={src}
        alt="원본 화면"
        draggable={false}
        className="block h-auto w-full"
        onLoad={(e) =>
          onLoad({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })
        }
      />
      {natural &&
        regions.map((r, i) => (
          <div
            key={r.key}
            className="pointer-events-none absolute rounded-sm border-2 border-accent-500 bg-accent-500/10"
            style={{
              left: pct(r.rect.x, natural.w),
              top: pct(r.rect.y, natural.h),
              width: pct(r.rect.w, natural.w),
              height: pct(r.rect.h, natural.h),
            }}
          >
            <span className="absolute -top-px -left-px rounded-br-md bg-accent-500 px-1.5 text-caption-1-semibold text-text-white">
              {i + 1}
            </span>
          </div>
        ))}
      {draft && (
        <div
          className="pointer-events-none absolute border-2 border-dashed border-accent-500 bg-accent-500/10"
          style={{
            left: Math.min(draft.x, draft.x + draft.w),
            top: Math.min(draft.y, draft.y + draft.h),
            width: Math.abs(draft.w),
            height: Math.abs(draft.h),
          }}
        />
      )}
    </div>
  )
}
