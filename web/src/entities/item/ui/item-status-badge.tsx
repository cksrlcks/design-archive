import { Chip } from "@/shared/ui/base/badges/chip"

import { STATUS_COLORS, STATUS_LABELS } from "../config/status-labels"
import type { ItemStatus } from "../model/types"

type Props = {
  status: ItemStatus
  className?: string
}

export function ItemStatusBadge({ status, className }: Props) {
  return (
    <Chip variant="caption" color={STATUS_COLORS[status]} className={className}>
      {STATUS_LABELS[status]}
    </Chip>
  )
}
