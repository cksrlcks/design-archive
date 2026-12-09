import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { apiClient } from "@/shared/api/api-client"

import type { ItemFilter, ItemSummary } from "../model/types"
import { itemKeys } from "./item-keys"

export function useItems(filter: ItemFilter) {
  return useQuery({
    queryKey: itemKeys.list(filter),
    queryFn: async () =>
      (
        await apiClient.get<{ items: ItemSummary[] }>("/items", {
          params: filter,
        })
      ).items,
    placeholderData: keepPreviousData,
  })
}
