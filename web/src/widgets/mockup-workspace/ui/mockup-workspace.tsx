import { useMockup } from "@/entities/mockup"
import { ApiError } from "@/shared/api/api-client"
import { toUserMessage } from "@/shared/api/to-user-message"
import { cx } from "@/shared/lib/cx"
import { Button } from "@/shared/ui/base/buttons/button"
import { Skeleton } from "@/shared/ui/base/skeleton/skeleton"
import { NotFound } from "@/shared/ui/not-found/not-found"

import { MockupWorkspaceView } from "./mockup-workspace-view"

export type MockupWorkspaceProps = {
  mockupId: number
  /**
   * panel: 앱 안 — 왼쪽 대화, 오른쪽 미리보기
   * window: 새 창으로 크게 보기 — 미리보기 전체 + 아래 수정 입력. 고른 영역은 앱 창 채팅과 맞춰진다
   */
  variant?: "panel" | "window"
  /** 새 창이 처음 보여 줄 버전 (없으면 최신) */
  initialVersion?: number
  onDeleted?: () => void
  className?: string
}

export function MockupWorkspace({ mockupId, variant = "panel", initialVersion, onDeleted, className }: MockupWorkspaceProps) {
  const { data: mockup, isPending, isError, error, refetch } = useMockup(mockupId)

  if (isPending)
    return (
      <div className={cx("grid gap-4 p-4 lg:grid-cols-[360px_1fr]", className)}>
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-[60dvh] rounded-xl" />
      </div>
    )
  if (isError)
    return error instanceof ApiError && error.status === 404 ? (
      <NotFound />
    ) : (
      <div role="alert" className="flex flex-col items-start gap-3 p-6">
        <p className="text-body-medium text-text-error-primary">{toUserMessage(error)}</p>
        <Button variant="secondary" size="small" onClick={() => refetch()}>
          다시 시도
        </Button>
      </div>
    )

  return (
    <MockupWorkspaceView
      mockup={mockup}
      variant={variant}
      initialVersion={initialVersion}
      onDeleted={onDeleted}
      className={className}
    />
  )
}
