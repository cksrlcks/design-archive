import { z } from "zod"

import { COMPONENT_TYPES } from "@common/component-types"

export const itemEditSchema = z.object({
  componentType: z.enum(COMPONENT_TYPES),
  tags: z.string().max(500),
  memo: z.string().max(500, "메모는 500자까지 쓸 수 있어요"),
})

export type ItemEditValues = z.infer<typeof itemEditSchema>

export function toItemPatch(v: ItemEditValues) {
  return {
    componentType: v.componentType,
    tags: v.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    memo: v.memo.trim() || null,
  }
}
