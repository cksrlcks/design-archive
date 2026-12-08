import { z } from "zod"

const URL_MESSAGE = "http 또는 https 주소를 넣어 주세요"

export const captureUrlSchema = z.object({
  url: z
    .string()
    .trim()
    .refine((v) => {
      try {
        return ["http:", "https:"].includes(new URL(v).protocol)
      } catch {
        return false
      }
    }, URL_MESSAGE),
})

export type CaptureUrlValues = z.infer<typeof captureUrlSchema>
