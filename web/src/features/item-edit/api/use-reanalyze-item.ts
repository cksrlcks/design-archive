import { useMutation, useQueryClient } from "@tanstack/react-query"

import { analysisKeys } from "@/entities/analysis"
import { itemKeys } from "@/entities/item"
import { apiClient } from "@/shared/api/api-client"
import { toUserMessage } from "@/shared/api/to-user-message"
import { toast } from "@/shared/ui/base/toast/toast"

export function useReanalyzeItem(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => apiClient.post<{ started: boolean }>(`/items/${id}/reanalyze`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: itemKeys.all })
      void queryClient.invalidateQueries({ queryKey: analysisKeys.all })
      toast("다시 분석할게요", { status: "information" })
    },
    onError: (err) => toast(toUserMessage(err), { status: "error" }),
  })
}
