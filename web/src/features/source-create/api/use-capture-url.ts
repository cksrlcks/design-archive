import { useMutation } from "@tanstack/react-query"

import { apiClient } from "@/shared/api/api-client"
import { toUserMessage } from "@/shared/api/to-user-message"
import { toast } from "@/shared/ui/base/toast/toast"

import type { CreatedSource } from "../model/types"

export function useCaptureUrl() {
  return useMutation({
    mutationFn: (url: string) =>
      apiClient.post<CreatedSource>("/captures", { url }),
    onError: (err) => toast(toUserMessage(err), { status: "error" }),
  })
}
