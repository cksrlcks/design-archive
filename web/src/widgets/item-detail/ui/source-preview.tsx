import { useState } from "react"

import type { Rect } from "@/entities/item"
import { cx } from "@/shared/lib/cx"

type Props = {
  originalUrl: string
  rect: Rect
  className?: string
}

const pct = (v: number, total: number) => `${(v / total) * 100}%`

/** 원본 전체 화면 위에 잘라낸 영역을 표시한다 */
export function SourcePreview({ originalUrl, rect, className }: Props) {
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null)
  return (
    <div className={cx("relative overflow-hidden rounded-2xl border border-border-button-default", className)}>
      <img
        src={originalUrl}
        alt="원본 전체 화면"
        className="block h-auto w-full"
        onLoad={(e) =>
          setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })
        }
      />
      {natural && (
        <div
          data-testid="crop-box"
          className="pointer-events-none absolute rounded-sm border-2 border-accent-500 bg-accent-500/10"
          style={{
            left: pct(rect.x, natural.w),
            top: pct(rect.y, natural.h),
            width: pct(rect.w, natural.w),
            height: pct(rect.h, natural.h),
          }}
        />
      )}
    </div>
  )
}
