import { useMutation, useQueryClient } from "@tanstack/react-query"

import { analysisKeys } from "@/entities/analysis"
import { itemKeys } from "@/entities/item"
import { apiClient } from "@/shared/api/api-client"
import { toUserMessage } from "@/shared/api/to-user-message"
import { toast } from "@/shared/ui/base/toast/toast"

export function useDeleteItem(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => apiClient.delete<void>(`/items/${id}`),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: itemKeys.detail(id) })
      void queryClient.invalidateQueries({ queryKey: itemKeys.lists() })
      void queryClient.invalidateQueries({ queryKey: analysisKeys.all })
      toast("지웠어요", { status: "success" })
    },
    onError: (err) => toast(toUserMessage(err), { status: "error" }),
  })
}
