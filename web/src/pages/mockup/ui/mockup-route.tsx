import { useNavigate, useParams } from "react-router"

import { routes } from "@/shared/config/routes"
import { NotFound } from "@/shared/ui/not-found/not-found"
import { MockupWorkspace } from "@/widgets/mockup-workspace"

export function MockupRoute() {
  const { mockupId } = useParams()
  const navigate = useNavigate()
  const id = Number(mockupId)
  if (!Number.isInteger(id) || id <= 0) return <NotFound />
  return (
    <MockupWorkspace
      key={id}
      mockupId={id}
      onDeleted={() => void navigate(routes.mockups)}
      className="min-h-[calc(100dvh-3rem)] lg:h-[calc(100dvh-3rem)]"
    />
  )
}
