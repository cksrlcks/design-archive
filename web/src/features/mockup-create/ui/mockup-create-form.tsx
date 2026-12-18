import { useRef, useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  RiAttachment2,
  RiCloseLine,
  RiFileTextLine,
  RiSparkling2Line,
} from "@remixicon/react"

import { cx } from "@/shared/lib/cx"
import { Button } from "@/shared/ui/base/buttons/button"
import { Textarea } from "@/shared/ui/base/textarea/textarea"
import { useCreateMockup } from "../api/use-create-mockup"
import { SPEC_ACCEPT } from "../config/spec-formats"
import {
  mockupCreateSchema,
  type MockupCreateValues,
} from "../model/mockup-create-schema"

type Props = {
  onCreated: (id: number) => void
  className?: string
}

/** Claude 입력창 모양: 만들 화면 설명 + [화면정의서 첨부] + [만들기]. 파일은 끌어다 놓아도 된다 */
export function MockupCreateForm({ onCreated, className }: Props) {
  const create = useCreateMockup()
  const fileInput = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const { control, handleSubmit, setValue, watch, formState } =
    useForm<MockupCreateValues>({
      resolver: zodResolver(mockupCreateSchema),
      defaultValues: { prompt: "", spec: null },
    })
  const spec = watch("spec")
  const error =
    formState.errors.prompt?.message ?? formState.errors.spec?.message

  const attach = (files: FileList | null | undefined) => {
    const file = files?.[0]
    if (file) setValue("spec", file, { shouldValidate: true })
  }

  const onSubmit = handleSubmit(async (values) => {
    try {
      const { id } = await create.mutateAsync(values)
      onCreated(id)
    } catch {
      // 토스트는 훅이 띄운다
    }
  })

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className={cx("flex flex-col gap-2.5", className)}
    >
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null))
            setDragging(false)
        }}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          attach(e.dataTransfer.files)
        }}
        className={cx(
          "bg-background-primary-default focus-within:border-border-button-hover flex flex-col gap-1 rounded-xl border p-2 shadow-xs transition-colors",
          dragging
            ? "border-border-button-active bg-background-secondary-default border-dashed"
            : "border-border-button-default"
        )}
      >
        <Controller
          control={control}
          name="prompt"
          render={({ field }) => (
            <Textarea
              aria-label="만들 화면"
              placeholder="어떤 화면을 만들까요? 예: 동네 카페 브랜드 랜딩 페이지, 메뉴 소개와 예약 버튼"
              autoResize
              rows={3}
              maxRows={12}
              fieldClassName="bg-transparent ring-0 px-1"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              name={field.name}
              isDisabled={create.isPending}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey))
                  void onSubmit()
              }}
            />
          )}
        />
        <div className="flex flex-wrap items-center gap-2">
          {spec ? (
            <span className="bg-background-secondary-default text-body-2-regular text-text-primary flex max-w-full items-center gap-1.5 rounded-lg py-1 ps-2 pe-1">
              <RiFileTextLine
                aria-hidden
                className="text-foreground-icon-secondary size-4 shrink-0"
              />
              <span className="truncate">{spec.name}</span>
              <Button
                variant="ghost"
                size="xs"
                iconOnly
                leadingIcon={RiCloseLine}
                aria-label="첨부 빼기"
                onClick={() =>
                  setValue("spec", null, {
                    shouldValidate: formState.isSubmitted,
                  })
                }
              />
            </span>
          ) : (
            <Button
              variant="ghost"
              size="small"
              leadingIcon={RiAttachment2}
              onClick={() => fileInput.current?.click()}
              disabled={create.isPending}
            >
              화면정의서
            </Button>
          )}
          <Button
            type="submit"
            size="small"
            leadingIcon={RiSparkling2Line}
            disabled={create.isPending}
            className="ms-auto"
          >
            {create.isPending ? "보내는 중" : "만들기"}
          </Button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept={SPEC_ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            attach(e.target.files)
            e.target.value = ""
          }}
        />
      </div>
      <p
        role={error ? "alert" : undefined}
        className={cx(
          "text-caption-1-regular px-1",
          error ? "text-text-error-primary" : "text-text-tertiary"
        )}
      >
        {error ??
          (dragging
            ? "여기에 놓으면 첨부돼요"
            : "화면정의서는 pdf · 이미지 · md · txt 로 첨부해요 (pptx · xlsx 는 PDF 로 저장해서). Ctrl+Enter 로 보내기")}
      </p>
    </form>
  )
}
