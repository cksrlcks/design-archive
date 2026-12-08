import { useQuery } from "@tanstack/react-query"

import { apiClient } from "@/shared/api/api-client"

import type { AnalysisStatus } from "../model/types"
import { analysisKeys } from "./analysis-keys"

export function useAnalysisStatus() {
  return useQuery({
    queryKey: analysisKeys.status(),
    queryFn: () => apiClient.get<AnalysisStatus>("/status"),
    refetchInterval: (query) => (query.state.data?.running ? 3_000 : 30_000),
  })
}
