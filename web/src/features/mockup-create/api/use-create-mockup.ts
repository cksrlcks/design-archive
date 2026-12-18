import { useMutation, useQueryClient } from "@tanstack/react-query"

import { mockupKeys } from "@/entities/mockup"
import { apiClient } from "@/shared/api/api-client"
import { toUserMessage } from "@/shared/api/to-user-message"
import { toast } from "@/shared/ui/base/toast/toast"
import type { MockupCreateValues } from "../model/mockup-create-schema"

export function useCreateMockup() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ prompt, spec }: MockupCreateValues) => {
      const form = new FormData()
      form.append("prompt", prompt)
      if (spec) form.append("spec", spec)
      return apiClient.post<{ id: number }>("/mockups", form)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: mockupKeys.lists() })
      toast("시안을 만들기 시작했어요", {
        status: "success",
        description: "몇 분 걸려요. 다 되면 바로 보여 드려요.",
      })
    },
    onError: (err) => toast(toUserMessage(err), { status: "error" }),
  })
}
