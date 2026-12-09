import { useQuery } from "@tanstack/react-query"

import { apiClient } from "@/shared/api/api-client"

import { tasteKeys } from "./taste-keys"

export type Taste = { markdown: string; updatedAt: string | null }

export function useTaste() {
  return useQuery({
    queryKey: tasteKeys.all,
    queryFn: () => apiClient.get<Taste>("/taste"),
  })
}
