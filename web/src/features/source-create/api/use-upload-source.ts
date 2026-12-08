import { useMutation } from "@tanstack/react-query"

import { apiClient } from "@/shared/api/api-client"
import { toUserMessage } from "@/shared/api/to-user-message"
import { toast } from "@/shared/ui/base/toast/toast"

import type { CreatedSource } from "../model/types"

export function useUploadSource() {
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData()
      form.append("file", file)
      return apiClient.post<CreatedSource>("/sources", form)
    },
    onError: (err) => toast(toUserMessage(err), { status: "error" }),
  })
}
