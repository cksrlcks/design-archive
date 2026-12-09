import { useRef, useState } from "react"
import { RiArrowGoBackLine, RiSave3Line } from "@remixicon/react"

import { cx } from "@/shared/lib/cx"
import { Button } from "@/shared/ui/base/buttons/button"

import { useSaveItems } from "../api/use-save-items"
import { cropToBlob } from "../lib/crop-to-blob"
import { useCropRegions } from "../model/use-crop-regions"
import { CropCanvas } from "./crop-canvas"
import { CropRegionList } from "./crop-region-list"

type Props = {
  source: { sourceId: number; originalUrl: string; pageTitle?: string }
  onSaved: () => void
  onCancel?: () => void
  className?: string
}

export function CropSelect({ source, onSaved, onCancel, className }: Props) {
  const imgRef = useRef<HTMLImageElement>(null)
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null)
  const { regions, add, remove, setMemo } = useCropRegions()
  const save = useSaveItems(source.sourceId)
  const busy = save.isPending

  const onSave = async () => {
    const img = imgRef.current
    if (!img || !natural) return
    const targets = regions.length
      ? regions
      : [{ rect: { x: 0, y: 0, w: natural.w, h: natural.h }, memo: "" }]
    try {
      const crops = await Promise.all(
        targets.map(async (t) => ({
          rect: t.rect,
          memo: t.memo.trim() || undefined,
          blob: await cropToBlob(img, t.rect),
        }))
      )
      await save.mutateAsync(crops)
      onSaved()
    } catch {
      // 토스트는 훅이 띄운다
    }
  }

  return (
    <div className={cx("grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]", className)}>
      <div className="overflow-hidden rounded-3xl border border-border-button-default bg-background-secondary-default">
        <CropCanvas
          src={source.originalUrl}
          imgRef={imgRef}
          natural={natural}
          regions={regions}
          onLoad={setNatural}
          onAdd={add}
        />
      </div>
      <aside className="flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
        {source.pageTitle && (
          <p className="truncate text-body-medium text-text-secondary" title={source.pageTitle}>
            {source.pageTitle}
          </p>
        )}
        <CropRegionList
          regions={regions}
          disabled={busy}
          onMemo={setMemo}
          onRemove={remove}
        />
        <div className="flex gap-2">
          {onCancel && (
            <Button
              variant="secondary"
              leadingIcon={RiArrowGoBackLine}
              disabled={busy}
              onClick={onCancel}
            >
              다른 이미지
            </Button>
          )}
          <Button
            leadingIcon={RiSave3Line}
            disabled={busy || !natural}
            onClick={onSave}
            className="flex-1"
          >
            {busy
              ? "저장하는 중…"
              : regions.length
                ? `${regions.length}개 저장`
                : "전체 화면 저장"}
          </Button>
        </div>
      </aside>
    </div>
  )
}
