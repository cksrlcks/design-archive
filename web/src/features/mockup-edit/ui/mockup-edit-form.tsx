import { useEffect } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { RiArrowUpLine, RiCloseLine, RiCursorLine } from "@remixicon/react"

import type { MockupTarget } from "@/entities/mockup"
import { cx } from "@/shared/lib/cx"
import { Button } from "@/shared/ui/base/buttons/button"
import { Textarea } from "@/shared/ui/base/textarea/textarea"
import { useAddMockupTurn } from "../api/use-add-mockup-turn"
import {
  mockupEditSchema,
  type MockupEditValues,
} from "../model/mockup-edit-schema"

type Props = {
  mockupId: number
  baseVersion: number
  target: MockupTarget | null
  onClearTarget: () => void
  /** 만드는 중이면 보낼 수 없다 */
  busy: boolean
  className?: string
}

/** 아래 고정 입력창: 고른 영역 칩 + 수정 요청 */
export function MockupEditForm({
  mockupId,
  baseVersion,
  target,
  onClearTarget,
  busy,
  className,
}: Props) {
  const add = useAddMockupTurn(mockupId)
  const { control, handleSubmit, reset, setFocus, formState } =
    useForm<MockupEditValues>({
      resolver: zodResolver(mockupEditSchema),
      defaultValues: { request: "" },
    })
  const locked = busy || add.isPending

  // 미리보기에서 영역을 고르면 바로 적을 수 있게
  useEffect(() => {
    if (target) setFocus("request")
  }, [target, setFocus])

  const onSubmit = handleSubmit(async ({ request }) => {
    try {
      await add.mutateAsync({ request, baseVersion, target })
      reset()
      onClearTarget()
    } catch {
      // 토스트는 훅이 띄운다
    }
  })

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className={cx(
        "border-border-button-default bg-background-primary-default focus-within:border-border-button-hover flex flex-col gap-1 rounded-xl border p-2 shadow-xs transition-colors",
        className
      )}
    >
      {target && (
        <span className="bg-accent-50 text-body-2-regular text-accent-700 flex max-w-full items-center gap-1.5 self-start rounded-lg py-1 ps-2 pe-1">
          <RiCursorLine aria-hidden className="size-4 shrink-0" />
          <span className="truncate">{target.label ?? target.selector}</span>
          <Button
            variant="ghost"
            size="xs"
            iconOnly
            leadingIcon={RiCloseLine}
            aria-label="고른 영역 빼기"
            onClick={onClearTarget}
          />
        </span>
      )}
      <div className="flex items-end gap-1">
        <Controller
          control={control}
          name="request"
          render={({ field }) => (
            <Textarea
              aria-label="수정 요청"
              placeholder={
                busy
                  ? "시안을 만드는 중이에요…"
                  : target
                    ? "이 영역을 어떻게 바꿀까요?"
                    : "무엇을 바꿀까요? 미리보기에서 영역을 골라 요청할 수도 있어요"
              }
              autoResize
              rows={1}
              maxRows={8}
              className="flex-1"
              fieldClassName="bg-transparent ring-0 px-1"
              ref={field.ref}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              name={field.name}
              isDisabled={locked}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault()
                  void onSubmit()
                }
              }}
            />
          )}
        />
        <Button
          type="submit"
          size="small"
          iconOnly
          leadingIcon={RiArrowUpLine}
          aria-label="보내기"
          disabled={locked}
        />
      </div>
      {formState.errors.request && (
        <p
          role="alert"
          className="text-caption-1-regular text-text-error-primary px-1"
        >
          {formState.errors.request.message}
        </p>
      )}
    </form>
  )
}
