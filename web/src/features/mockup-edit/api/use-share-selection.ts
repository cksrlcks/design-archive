import { useMutation } from "@tanstack/react-query"

import { CLIENT_ID, type MockupSelection } from "@/entities/mockup"
import { apiClient } from "@/shared/api/api-client"
import { toUserMessage } from "@/shared/api/to-user-message"
import { toast } from "@/shared/ui/base/toast/toast"

/** 이 창에서 고른 영역을 같은 시안을 연 다른 창에도 알린다 */
export function useShareSelection(id: number) {
  return useMutation({
    mutationFn: (selection: MockupSelection) =>
      apiClient.post<void>(`/mockups/${id}/selection`, { from: CLIENT_ID, ...selection }),
    onError: (err) => toast(toUserMessage(err, "다른 창에 고른 영역을 알리지 못했어요"), { status: "error" }),
  })
}
