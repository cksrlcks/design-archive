import { useQuery } from "@tanstack/react-query"

import { apiClient } from "@/shared/api/api-client"
import type { MockupSummary } from "../model/types"
import { mockupKeys } from "./mockup-keys"

export function useMockups() {
  return useQuery({
    queryKey: mockupKeys.lists(),
    queryFn: async () =>
      (await apiClient.get<{ mockups: MockupSummary[] }>("/mockups")).mockups,
    // 만드는 중인 시안이 있으면 끝날 때까지 따라간다
    refetchInterval: (q) =>
      q.state.data?.some((m) => m.status === "generating") ? 3_000 : false,
  })
}
