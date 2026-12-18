import { RiDeleteBinLine } from "@remixicon/react"

import { useConfirm } from "@/shared/lib/use-confirm"
import { Button } from "@/shared/ui/base/buttons/button"
import { useDeleteMockup } from "../api/use-delete-mockup"

type Props = {
  mockupId: number
  onDeleted: () => void
  className?: string
}

export function MockupDeleteButton({ mockupId, onDeleted, className }: Props) {
  const confirm = useConfirm()
  const remove = useDeleteMockup(mockupId)

  const onDelete = async () => {
    const ok = await confirm(
      "이 시안을 지울까요?",
      "모든 버전이 지워져요. 되돌릴 수 없어요.",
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
    <Button
      variant="ghost"
      size="small"
      iconOnly
      leadingIcon={RiDeleteBinLine}
      aria-label="시안 지우기"
      disabled={remove.isPending}
      onClick={onDelete}
      className={className}
    />
  )
}
