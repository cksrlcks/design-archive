import type { ChipColor } from "@/shared/ui/base/badges/chip"
import type { MockupStatus } from "../model/types"

export const MOCKUP_STATUS_LABELS: Record<MockupStatus, string> = {
  generating: "만드는 중",
  done: "완료",
  failed: "실패",
}

export const MOCKUP_STATUS_COLORS: Record<MockupStatus, ChipColor> = {
  generating: "blue",
  done: "lime",
  failed: "rose",
}
