import { Link } from "react-router"

import { routes } from "@/shared/config/routes"

export function NotFound() {
  return (
    <div className="flex flex-col items-start gap-2 py-16">
      <h1 className="text-title-3-semibold text-text-primary">페이지를 찾을 수 없어요</h1>
      <Link to={routes.capture} className="text-body-medium text-accent-600 underline">
        수집 화면으로 가기
      </Link>
    </div>
  )
}
