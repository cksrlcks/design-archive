import { RiDeleteBinLine, RiRefreshLine } from "@remixicon/react"

import type { ItemStatus } from "@/entities/item"
import { cx } from "@/shared/lib/cx"
import { useConfirm } from "@/shared/lib/use-confirm"
import { Button } from "@/shared/ui/base/buttons/button"

import { useDeleteItem } from "../api/use-delete-item"
import { useReanalyzeItem } from "../api/use-reanalyze-item"

type Props = {
  itemId: number
  status: ItemStatus
  onDeleted: () => void
  className?: string
}

export function ItemActions({ itemId, status, onDeleted, className }: Props) {
  const confirm = useConfirm()
  const remove = useDeleteItem(itemId)
  const reanalyze = useReanalyzeItem(itemId)
  const analyzing = status === "analyzing" || status === "pending"

  const onDelete = async () => {
    const ok = await confirm(
      "이 항목을 지울까요?",
      "취향 프로필에서도 빠져요. 되돌릴 수 없어요.",
      "취소",
      "지우기"
    )
    if (!ok) return
    try {
      await remove.mutateAsync()
      onDeleted()
    } catch {
      // 토스트는 훅이 띄운다
    }
  }

  return (
    <div className={cx("flex gap-2", className)}>
      <Button
        variant="secondary"
        size="small"
        leadingIcon={RiRefreshLine}
        disabled={analyzing || reanalyze.isPending}
        onClick={() => reanalyze.mutate()}
      >
        다시 분석
      </Button>
      <Button
        variant="secondary"
        size="small"
        leadingIcon={RiDeleteBinLine}
        disabled={remove.isPending}
        onClick={onDelete}
        className="text-text-error-primary"
      >
        삭제
      </Button>
    </div>
  )
}
