import { useMutation, useQueryClient } from "@tanstack/react-query"

import {
  mockupKeys,
  type AddMockupTurnInput,
  type MockupDetail,
} from "@/entities/mockup"
import { apiClient } from "@/shared/api/api-client"
import { toUserMessage } from "@/shared/api/to-user-message"
import { toast } from "@/shared/ui/base/toast/toast"

/** 수정 요청 (첫 버전이 없으면 처음부터 다시 만든다) */
export function useAddMockupTurn(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: AddMockupTurnInput) =>
      apiClient.post<MockupDetail>(`/mockups/${id}/turns`, input),
    onSuccess: (mockup) => {
      queryClient.setQueryData(mockupKeys.detail(id), mockup)
      void queryClient.invalidateQueries({ queryKey: mockupKeys.lists() })
    },
    onError: (err) => toast(toUserMessage(err), { status: "error" }),
  })
}
