import { RiErrorWarningLine } from "@remixicon/react"

import { buildFixRequest } from "@common/design-check"

import { MockupStatusBadge, mockupVersionUrl, type MockupDetail } from "@/entities/mockup"
import { MockupDeleteButton, MockupEditForm, useAddMockupTurn } from "@/features/mockup-edit"
import { routes } from "@/shared/config/routes"
import { cx } from "@/shared/lib/cx"
import { Spinner } from "@/shared/ui/base/spinner/spinner"

import { useMockupView } from "../model/use-mockup-view"
import { MockupPreview } from "./mockup-preview"
import { MockupToolbar } from "./mockup-toolbar"
import type { MockupWorkspaceProps } from "./mockup-workspace"
import { MockupTurnList } from "./mockup-turn-list"

type Props = Omit<MockupWorkspaceProps, "mockupId"> & { mockup: MockupDetail }

/** 데이터를 받은 뒤의 작업 공간 (미리보기 상태 훅은 시안 버전을 알아야 한다) */
export function MockupWorkspaceView({ mockup, variant, initialVersion, onDeleted, className }: Props) {
  const view = useMockupView(mockup.id, mockup.version, initialVersion)
  const retry = useAddMockupTurn(mockup.id)
  const generating = mockup.status === "generating"
  const { version } = view
  const lastTurn = mockup.turns.at(-1)

  const editForm = (
    <MockupEditForm
      mockupId={mockup.id}
      baseVersion={version}
      target={view.target}
      onClearTarget={view.clearTarget}
      busy={generating}
    />
  )

  const preview =
    version > 0 ? (
      <>
        <MockupToolbar
          picking={view.picking}
          onPickingChange={view.setPicking}
          canPick={!generating}
          device={view.device}
          onDeviceChange={view.setDevice}
          latestVersion={mockup.version}
          version={version}
          onVersionChange={view.viewVersion}
          windowUrl={
            variant === "panel"
              ? routes.mockupWindow(mockup.id, version === mockup.version ? undefined : version)
              : undefined
          }
          downloadUrl={mockupVersionUrl(mockup.id, version, { download: true })}
          leading={
            variant === "window" && (
              <span className="flex min-w-0 items-center gap-2 pe-2">
                <span className="truncate text-body-medium text-text-primary">{mockup.title}</span>
                {mockup.status !== "done" && <MockupStatusBadge status={mockup.status} />}
              </span>
            )
          }
          className="border-b border-separator-border px-3 py-2"
        />
        <MockupPreview
          src={mockupVersionUrl(mockup.id, version, { pick: true })}
          device={view.device}
          picking={view.picking}
          target={view.target}
          onPicked={view.pick}
          className={variant === "window" ? "min-h-0 flex-1" : "h-[70dvh] lg:h-auto lg:flex-1"}
        />
      </>
    ) : (
      <div className="flex h-[50dvh] flex-col items-center justify-center gap-3 bg-background-tertiary-default px-6 text-center lg:h-auto lg:flex-1">
        {generating ? (
          <>
            <Spinner size="md" aria-hidden />
            <p className="text-body-regular text-text-secondary">
              취향 프로필과 레퍼런스를 읽고 첫 시안을 만드는 중이에요
            </p>
          </>
        ) : (
          <p className="text-body-regular text-text-secondary">
            아직 시안이 없어요. {variant === "panel" ? "왼쪽에서" : "앱 창에서"} 다시 시도해 주세요.
          </p>
        )}
      </div>
    )

  if (variant === "window")
    return (
      <div className={cx("flex h-dvh flex-col bg-background-primary-default", className)}>
        <section aria-label="미리보기" className="flex min-h-0 flex-1 flex-col">
          {preview}
        </section>
        <div className="border-t border-separator-border bg-background-primary-default px-4 py-3">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-1.5">
            {generating ? (
              <p className="flex items-center gap-2 px-1 text-caption-1-regular text-text-secondary">
                <Spinner size="sm" aria-hidden />
                고치는 중이에요. 다 되면 미리보기가 바로 바뀌어요
              </p>
            ) : (
              lastTurn?.error && (
                <p role="alert" className="flex items-center gap-1.5 px-1 text-caption-1-regular text-text-error-primary">
                  <RiErrorWarningLine aria-hidden className="size-3.5 shrink-0" />
                  <span className="truncate">{lastTurn.error}</span>
                </p>
              )
            )}
            {editForm}
          </div>
        </div>
      </div>
    )

  return (
    <div className={cx("flex flex-col lg:grid lg:grid-cols-[minmax(320px,380px)_1fr]", className)}>
      <section aria-label="요청 기록" className="order-2 flex min-h-0 flex-col border-separator-border lg:order-1 lg:border-e">
        <div className="flex items-center gap-2 border-b border-separator-border px-4 py-2.5">
          <h2 className="min-w-0 flex-1 truncate text-body-medium text-text-primary">{mockup.title}</h2>
          {mockup.status !== "done" && <MockupStatusBadge status={mockup.status} />}
          {onDeleted && <MockupDeleteButton mockupId={mockup.id} onDeleted={onDeleted} />}
        </div>
        <MockupTurnList
          mockup={mockup}
          viewingVersion={version}
          onView={view.viewVersion}
          onRetry={(turn) =>
            retry.mutate({ request: turn.request, target: turn.target, baseVersion: turn.baseVersion })
          }
          retryDisabled={generating || retry.isPending}
          onFix={(turn) =>
            retry.mutate({ request: buildFixRequest(turn.issues ?? []), target: null, baseVersion: turn.version ?? version })
          }
          className="min-h-48 flex-1"
        />
        <div className="flex flex-col gap-1.5 p-3 pt-0">
          {mockup.version > 0 && version !== mockup.version && (
            <p className="px-1 text-caption-1-regular text-text-tertiary">v{version} 시안을 바탕으로 고쳐요</p>
          )}
          {editForm}
        </div>
      </section>
      <section aria-label="미리보기" className="order-1 flex min-h-0 flex-col lg:order-2">
        {preview}
      </section>
    </div>
  )
}
