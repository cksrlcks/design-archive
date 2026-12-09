import { zodResolver } from "@hookform/resolvers/zod"
import { RiCameraLine } from "@remixicon/react"
import { Controller, useForm } from "react-hook-form"

import { cx } from "@/shared/lib/cx"
import { Button } from "@/shared/ui/base/buttons/button"
import { Input } from "@/shared/ui/base/input/input"

import { useCaptureUrl } from "../api/use-capture-url"
import { captureUrlSchema, type CaptureUrlValues } from "../model/capture-url-schema"
import type { CreatedSource } from "../model/types"

type Props = {
  onCreated: (source: CreatedSource) => void
  className?: string
}

/** 입력창 안에 들어가는 주소 칸 + [캡처] (테두리 없이 상자에 녹아든다) */
export function UrlCaptureForm({ onCreated, className }: Props) {
  const capture = useCaptureUrl()
  const { control, handleSubmit } = useForm<CaptureUrlValues>({
    resolver: zodResolver(captureUrlSchema),
    defaultValues: { url: "" },
  })

  const onSubmit = handleSubmit(async ({ url }) => {
    try {
      onCreated(await capture.mutateAsync(url))
    } catch {
      // 토스트는 훅이 띄운다
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate className={cx("flex items-start gap-2", className)}>
      <Controller
        control={control}
        name="url"
        render={({ field, fieldState }) => (
          <Input
            aria-label="페이지 주소"
            placeholder="페이지 주소 또는 스크린샷"
            type="url"
            inputDir="ltr"
            className="flex-1"
            fieldClassName="bg-transparent ring-0 px-1"
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            name={field.name}
            isDisabled={capture.isPending}
            isInvalid={!!fieldState.error}
            errorMessage={fieldState.error?.message}
            hint={capture.isPending ? "페이지를 찍는 중이에요…" : undefined}
          />
        )}
      />
      <Button type="submit" size="small" leadingIcon={RiCameraLine} disabled={capture.isPending}>
        캡처
      </Button>
    </form>
  )
}
