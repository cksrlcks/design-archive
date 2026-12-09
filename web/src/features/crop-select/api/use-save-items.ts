import { useMutation, useQueryClient } from "@tanstack/react-query"

import { analysisKeys } from "@/entities/analysis"
import { itemKeys, type Rect } from "@/entities/item"
import { apiClient } from "@/shared/api/api-client"
import { toUserMessage } from "@/shared/api/to-user-message"
import { toast } from "@/shared/ui/base/toast/toast"

export type CropToSave = { rect: Rect; memo?: string; blob: Blob }

export function useSaveItems(sourceId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (crops: CropToSave[]) => {
      const form = new FormData()
      crops.forEach((c, i) => form.append("crops", c.blob, `crop-${i}.png`))
      form.append(
        "meta",
        JSON.stringify(crops.map(({ rect, memo }) => (memo ? { rect, memo } : { rect })))
      )
      return apiClient.post<{ itemIds: number[] }>(`/sources/${sourceId}/items`, form)
    },
    onSuccess: ({ itemIds }) => {
      void queryClient.invalidateQueries({ queryKey: itemKeys.all })
      void queryClient.invalidateQueries({ queryKey: analysisKeys.all })
      toast(`${itemIds.length}개를 저장했어요`, {
        status: "success",
        description: "다음 분석 때 정리할게요.",
      })
    },
    onError: (err) => toast(toUserMessage(err), { status: "error" }),
  })
}
