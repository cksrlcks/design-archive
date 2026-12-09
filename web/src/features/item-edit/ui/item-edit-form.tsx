import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"

import { COMPONENT_LABELS, COMPONENT_TYPES } from "@common/component-types"

import type { ItemDetail } from "@/entities/item"
import { cx } from "@/shared/lib/cx"
import { Button } from "@/shared/ui/base/buttons/button"
import { Input } from "@/shared/ui/base/input/input"
import { Select, SelectItem } from "@/shared/ui/base/select/select"
import { Textarea } from "@/shared/ui/base/textarea/textarea"

import { useUpdateItem } from "../api/use-update-item"
import {
  itemEditSchema,
  toItemPatch,
  type ItemEditValues,
} from "../model/item-edit-schema"

type Props = {
  item: ItemDetail
  className?: string
}

export function ItemEditForm({ item, className }: Props) {
  const update = useUpdateItem(item.id)
  const { control, handleSubmit, formState } = useForm<ItemEditValues>({
    resolver: zodResolver(itemEditSchema),
    defaultValues: {
      componentType: item.componentType ?? "other",
      tags: item.tags.join(", "),
      memo: item.memo ?? "",
    },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await update.mutateAsync(toItemPatch(values))
    } catch {
      // 토스트는 훅이 띄운다
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate className={cx("flex flex-col gap-4", className)}>
      <Controller
        control={control}
        name="componentType"
        render={({ field }) => (
          <Select
            label="컴포넌트 종류"
            className="w-full"
            selectedKey={field.value}
            onSelectionChange={(k) => field.onChange(k)}
            isDisabled={update.isPending}
          >
            {COMPONENT_TYPES.map((t) => (
              <SelectItem key={t} id={t}>
                {COMPONENT_LABELS[t]}
              </SelectItem>
            ))}
          </Select>
        )}
      />
      <Controller
        control={control}
        name="tags"
        render={({ field }) => (
          <Input
            label="태그"
            hint="쉼표로 구분해요"
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            isDisabled={update.isPending}
          />
        )}
      />
      <Controller
        control={control}
        name="memo"
        render={({ field, fieldState }) => (
          <Textarea
            label="메모"
            placeholder="왜 좋은지"
            rows={3}
            maxLength={500}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            isDisabled={update.isPending}
            isInvalid={!!fieldState.error}
          />
        )}
      />
      <Button
        type="submit"
        size="small"
        disabled={update.isPending || !formState.isDirty}
        className="self-start"
      >
        {update.isPending ? "저장하는 중…" : "저장"}
      </Button>
    </form>
  )
}
