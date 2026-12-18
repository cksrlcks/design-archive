import { useQuery } from "@tanstack/react-query"

import { apiClient } from "@/shared/api/api-client"
import type { MockupDetail } from "../model/types"
import { mockupKeys } from "./mockup-keys"

export function useMockup(id: number) {
  return useQuery({
    queryKey: mockupKeys.detail(id),
    queryFn: () => apiClient.get<MockupDetail>(`/mockups/${id}`),
    refetchInterval: (q) =>
      q.state.data?.status === "generating" ? 2_000 : false,
  })
}
