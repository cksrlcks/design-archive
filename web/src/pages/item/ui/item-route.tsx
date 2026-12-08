import { useParams } from "react-router"

import { NotFound } from "@/shared/ui/not-found/not-found"

export function ItemRoute() {
  const { itemId } = useParams()
  const id = Number(itemId)
  if (!Number.isInteger(id) || id <= 0) return <NotFound />
  return <h1 className="text-title-2-medium text-text-primary">Item {id}</h1>
}
