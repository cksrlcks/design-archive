import type { Analysis } from "@common/analysis-schema"
import type { ComponentType } from "@common/component-types"

export type ItemStatus = "pending" | "analyzing" | "done" | "failed"
export type Rect = { x: number; y: number; w: number; h: number }

export type ItemFilter = {
  component?: ComponentType | null
  status?: ItemStatus | null
  q?: string | null
  color?: string | null
}

export type ItemSummary = {
  id: number
  sourceId: number
  cropUrl: string
  status: ItemStatus
  componentType: ComponentType | null
  summary: string | null
  tags: string[]
  memo: string | null
  createdAt: string
}

export type ItemDetail = ItemSummary & {
  rect: Rect
  analysis: Analysis | null
  error: string | null
  analyzedAt: string | null
  source: {
    id: number
    kind: "upload" | "url"
    url: string | null
    pageTitle: string | null
    originalUrl: string
  }
}
