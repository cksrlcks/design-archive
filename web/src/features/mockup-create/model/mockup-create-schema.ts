import { z } from "zod"

import { SPEC_EXTS, SPEC_MAX_BYTES } from "../config/spec-formats"

const extOf = (f: File) => f.name.split(".").pop()?.toLowerCase() ?? ""

export const mockupCreateSchema = z
  .object({
    prompt: z.string().trim().max(4000, "요청은 4000자까지 쓸 수 있어요"),
    spec: z
      .instanceof(File)
      .nullable()
      .refine(
        (f) => !f || SPEC_EXTS.includes(extOf(f)),
        "pdf, 이미지(png · jpg · webp), md, txt 만 첨부할 수 있어요"
      )
      .refine(
        (f) => !f || f.size <= SPEC_MAX_BYTES,
        "20MB 이하 파일만 첨부할 수 있어요"
      ),
  })
  .refine((v) => v.prompt || v.spec, {
    message: "만들 화면을 적거나 화면정의서를 첨부해 주세요",
    path: ["prompt"],
  })

export type MockupCreateValues = z.infer<typeof mockupCreateSchema>
