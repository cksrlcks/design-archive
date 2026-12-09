import { useMutation, useQueryClient } from "@tanstack/react-query"

import type { ComponentType } from "@common/component-types"

import { itemKeys, type ItemDetail } from "@/entities/item"
import { apiClient } from "@/shared/api/api-client"
import { toUserMessage } from "@/shared/api/to-user-message"
import { toast } from "@/shared/ui/base/toast/toast"

export type ItemPatch = {
  componentType: ComponentType
  tags: string[]
  memo: string | null
}

export function useUpdateItem(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (patch: ItemPatch) => apiClient.patch<ItemDetail>(`/items/${id}`, patch),
    onSuccess: (item) => {
      queryClient.setQueryData(itemKeys.detail(id), item)
      void queryClient.invalidateQueries({ queryKey: itemKeys.lists() })
      toast("저장했어요", {
        status: "success",
        description: "다음 분석 때 취향 프로필에 반영돼요.",
      })
    },
    onError: (err) => toast(toUserMessage(err), { status: "error" }),
  })
}
