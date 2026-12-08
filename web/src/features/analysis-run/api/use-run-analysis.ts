import { useMutation, useQueryClient } from "@tanstack/react-query"

import { analysisKeys } from "@/entities/analysis"
import { apiClient } from "@/shared/api/api-client"
import { toUserMessage } from "@/shared/api/to-user-message"
import { toast } from "@/shared/ui/base/toast/toast"

export function useRunAnalysis() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => apiClient.post<{ started: boolean }>("/analysis/run"),
    onSuccess: ({ started }) => {
      void queryClient.invalidateQueries({ queryKey: analysisKeys.all })
      toast(started ? "분석을 시작했어요" : "이미 분석 중이에요", {
        status: started ? "success" : "information",
      })
    },
    onError: (err) => toast(toUserMessage(err), { status: "error" }),
  })
}
