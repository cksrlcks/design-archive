import { z } from "zod"

export const mockupEditSchema = z.object({
  request: z
    .string()
    .trim()
    .min(1, "무엇을 바꿀지 적어 주세요")
    .max(2000, "요청은 2000자까지 쓸 수 있어요"),
})

export type MockupEditValues = z.infer<typeof mockupEditSchema>
