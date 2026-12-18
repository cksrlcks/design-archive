import { useMutation, useQueryClient } from "@tanstack/react-query"

import { mockupKeys } from "@/entities/mockup"
import { apiClient } from "@/shared/api/api-client"
import { toUserMessage } from "@/shared/api/to-user-message"
import { toast } from "@/shared/ui/base/toast/toast"

export function useDeleteMockup(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => apiClient.delete<void>(`/mockups/${id}`),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: mockupKeys.detail(id) })
      void queryClient.invalidateQueries({ queryKey: mockupKeys.lists() })
      toast("시안을 지웠어요", { status: "success" })
    },
    onError: (err) => toast(toUserMessage(err), { status: "error" }),
  })
}
