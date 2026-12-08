import { isRouteErrorResponse, useRouteError } from "react-router"

import { Button } from "@/shared/ui/base/buttons/button"

export function RootErrorBoundary() {
  const error = useRouteError()
  const notFound = isRouteErrorResponse(error) && error.status === 404
  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-start gap-3 p-8">
      <h1 className="text-title-3-semibold text-text-primary">
        {notFound ? "페이지를 찾을 수 없어요" : "화면을 그리지 못했어요"}
      </h1>
      <p className="text-body-regular text-text-secondary">
        {notFound
          ? "주소를 다시 확인해 주세요."
          : "앱을 다시 불러오면 대부분 해결돼요."}
      </p>
      <Button variant="secondary" onClick={() => window.location.reload()}>
        새로고침
      </Button>
    </div>
  )
}
