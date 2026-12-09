import { useQuery } from "@tanstack/react-query"

import { apiClient } from "@/shared/api/api-client"

import type { ItemDetail } from "../model/types"
import { itemKeys } from "./item-keys"

export function useItem(id: number) {
  return useQuery({
    queryKey: itemKeys.detail(id),
    queryFn: () => apiClient.get<ItemDetail>(`/items/${id}`),
    // 분석이 끝날 때까지 상태를 따라간다
    refetchInterval: (q) =>
      q.state.data && ["pending", "analyzing"].includes(q.state.data.status)
        ? 5_000
        : false,
  })
}
