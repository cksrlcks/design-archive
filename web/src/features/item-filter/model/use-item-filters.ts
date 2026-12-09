import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs"

import { COMPONENT_TYPES } from "@common/component-types"

const ITEM_STATUSES = ["pending", "analyzing", "done", "failed"] as const

const parsers = {
  component: parseAsStringLiteral(COMPONENT_TYPES),
  status: parseAsStringLiteral(ITEM_STATUSES),
  q: parseAsString,
  color: parseAsString,
}

export function useItemFilters() {
  const [filters, setFilters] = useQueryStates(parsers)
  return { filters, setFilters }
}
