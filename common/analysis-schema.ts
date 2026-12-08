import { z } from "zod"

import { COMPONENT_TYPES } from "./component-types.ts"

const text = z.string().trim().min(1)

export const analysisSchema = z.object({
  componentType: z.enum(COMPONENT_TYPES),
  summary: text,
  whyGood: text,
  colors: z.array(
    z.object({ hex: z.string().regex(/^#[0-9a-fA-F]{6}$/), role: text })
  ),
  typography: text,
  layout: text,
  details: text,
  mood: z.array(text),
  tags: z.array(text),
  buildHints: text,
})

export type Analysis = z.infer<typeof analysisSchema>

// claude CLI의 --json-schema 는 2020-12 메타 스키마를 모른다
export const analysisJsonSchema = z.toJSONSchema(analysisSchema, {
  target: "draft-07",
})
