import { useNavigate, useParams } from "react-router"

import { routes } from "@/shared/config/routes"
import { NotFound } from "@/shared/ui/not-found/not-found"
import { ItemDetail } from "@/widgets/item-detail"

export function ItemRoute() {
  const { itemId } = useParams()
  const navigate = useNavigate()
  const id = Number(itemId)
  if (!Number.isInteger(id) || id <= 0) return <NotFound />
  return <ItemDetail itemId={id} onDeleted={() => void navigate(routes.archive)} />
}
