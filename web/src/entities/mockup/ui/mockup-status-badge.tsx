import { Chip } from "@/shared/ui/base/badges/chip"
import {
  MOCKUP_STATUS_COLORS,
  MOCKUP_STATUS_LABELS,
} from "../config/status-labels"
import type { MockupStatus } from "../model/types"

type Props = {
  status: MockupStatus
  className?: string
}

export function MockupStatusBadge({ status, className }: Props) {
  return (
    <Chip
      variant="caption"
      color={MOCKUP_STATUS_COLORS[status]}
      className={className}
    >
      {MOCKUP_STATUS_LABELS[status]}
    </Chip>
  )
}
