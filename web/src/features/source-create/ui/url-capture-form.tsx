import { zodResolver } from "@hookform/resolvers/zod"
import { RiCameraLine, RiLink } from "@remixicon/react"
import { Controller, useForm } from "react-hook-form"

import { Button } from "@/shared/ui/base/buttons/button"
import { Input } from "@/shared/ui/base/input/input"

import { useCaptureUrl } from "../api/use-capture-url"
import {
  captureUrlSchema,
  type CaptureUrlValues,
} from "../model/capture-url-schema"
import type { CreatedSource } from "../model/types"

type Props = {
  onCreated: (source: CreatedSource) => void
  className?: string
}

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
    <form onSubmit={onSubmit} noValidate className={className}>
      <div className="flex items-start gap-2">
        <Controller
          control={control}
          name="url"
          render={({ field, fieldState }) => (
            <Input
              label="페이지 주소"
              placeholder="https://"
              type="url"
              inputDir="ltr"
              leadingIcon={RiLink}
              className="flex-1"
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
        <Button
          type="submit"
          variant="secondary"
          leadingIcon={RiCameraLine}
          disabled={capture.isPending}
          className="mt-6"
        >
          캡처
        </Button>
      </div>
    </form>
  )
}
