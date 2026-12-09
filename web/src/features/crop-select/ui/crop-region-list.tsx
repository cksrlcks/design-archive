import { RiDeleteBinLine } from "@remixicon/react"

import { cx } from "@/shared/lib/cx"
import { Button } from "@/shared/ui/base/buttons/button"
import { Textarea } from "@/shared/ui/base/textarea/textarea"

import type { CropRegion } from "../model/use-crop-regions"

type Props = {
  regions: CropRegion[]
  disabled: boolean
  onMemo: (key: string, memo: string) => void
  onRemove: (key: string) => void
  className?: string
}

export function CropRegionList({ regions, disabled, onMemo, onRemove, className }: Props) {
  if (!regions.length)
    return (
      <p className={cx("text-body-regular text-text-tertiary", className)}>
        이미지 위를 드래그해 마음에 드는 부분을 고르세요. 여러 곳을 고를 수 있어요.
        고르지 않고 저장하면 화면 전체가 한 항목이 돼요.
      </p>
    )
  return (
    <ol className={cx("flex flex-col gap-4", className)}>
      {regions.map((r, i) => (
        <li key={r.key} className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-body-semibold text-text-primary">
              영역 {i + 1}
              <span className="ms-2 text-caption-1-regular text-text-tertiary">
                {r.rect.w}×{r.rect.h}
              </span>
            </span>
            <Button
              variant="ghost"
              size="xs"
              iconOnly
              leadingIcon={RiDeleteBinLine}
              aria-label={`영역 ${i + 1} 삭제`}
              disabled={disabled}
              onClick={() => onRemove(r.key)}
            />
          </div>
          <Textarea
            aria-label={`영역 ${i + 1} 메모`}
            placeholder="왜 좋은지 (선택) — 예: 버튼 호버 때 밑줄 애니메이션"
            rows={2}
            maxLength={500}
            value={r.memo}
            onChange={(v) => onMemo(r.key, v)}
            isDisabled={disabled}
          />
        </li>
      ))}
    </ol>
  )
}
