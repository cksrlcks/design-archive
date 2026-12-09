import type { ChipColor } from "@/shared/ui/base/badges/chip"

import type { ItemStatus } from "../model/types"

export const STATUS_LABELS: Record<ItemStatus, string> = {
  pending: "대기",
  analyzing: "분석 중",
  done: "완료",
  failed: "실패",
}

export const STATUS_COLORS: Record<ItemStatus, ChipColor> = {
  pending: "gray",
  analyzing: "blue",
  done: "lime",
  failed: "rose",
}
