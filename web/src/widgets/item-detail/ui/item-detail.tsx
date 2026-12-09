import { COMPONENT_LABELS } from "@common/component-types"

import { ItemStatusBadge, useItem } from "@/entities/item"
import { ItemActions, ItemEditForm } from "@/features/item-edit"
import { ApiError } from "@/shared/api/api-client"
import { toUserMessage } from "@/shared/api/to-user-message"
import { Button } from "@/shared/ui/base/buttons/button"
import { Skeleton } from "@/shared/ui/base/skeleton/skeleton"
import { NotFound } from "@/shared/ui/not-found/not-found"

import { AnalysisView } from "./analysis-view"
import { SourcePreview } from "./source-preview"

type Props = {
  itemId: number
  onDeleted: () => void
}

export function ItemDetail({ itemId, onDeleted }: Props) {
  const { data: item, isPending, isError, error, refetch } = useItem(itemId)

  if (isPending) return <Skeleton className="h-96 rounded-xl" />
  if (isError) {
    if (error instanceof ApiError && error.status === 404) return <NotFound />
    return (
      <div role="alert" className="flex flex-col items-start gap-3 py-10">
        <p className="text-body-medium text-text-error-primary">{toUserMessage(error)}</p>
        <Button variant="secondary" size="small" onClick={() => refetch()}>
          다시 시도
        </Button>
      </div>
    )
  }

  const typeLabel = item.componentType ? COMPONENT_LABELS[item.componentType] : null

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
      {/* 대화처럼: 내가 넣은 조각과 메모(오른쪽 말풍선) → Claude 의 분석(답변) */}
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
        <div className="flex flex-col items-end gap-2">
          <img
            src={item.cropUrl}
            alt="저장한 디자인 조각"
            className="max-h-[60vh] max-w-full rounded-xl border border-separator-border object-contain"
          />
          {item.memo && (
            <p className="max-w-[80%] rounded-2xl bg-background-secondary-default px-4 py-2.5 text-body-regular text-text-primary">
              {item.memo}
            </p>
          )}
        </div>
        {item.analysis ? (
          <div className="flex flex-col gap-3">
            {typeLabel && (
              <p className="text-body-regular text-text-tertiary">{typeLabel}(으)로 분류했어요</p>
            )}
            <AnalysisView analysis={item.analysis} tags={item.tags} />
          </div>
        ) : item.status === "failed" ? (
          <p role="alert" className="text-body-regular whitespace-pre-wrap text-text-error-primary">
            {item.error ?? "분석하지 못했어요"}
          </p>
        ) : (
          <p className="text-body-regular text-text-tertiary">
            {item.status === "analyzing"
              ? "분석하는 중이에요…"
              : "아직 분석 전이에요. 위의 [지금 분석]을 누르면 바로 분석해요."}
          </p>
        )}
      </div>

      {/* Claude 데스크톱 앱 오른쪽 패널처럼: 작은 제목 + 얇은 구분선 */}
      <aside className="flex flex-col divide-y divide-separator-border lg:sticky lg:top-20 lg:self-start lg:border-s lg:border-separator-border lg:ps-6">
        <section className="flex items-center justify-between gap-3 pb-4">
          <h2 className="text-body-medium text-text-primary">상태</h2>
          <span className="flex items-center gap-2">
            <ItemStatusBadge status={item.status} />
            <span className="text-caption-1-regular text-text-tertiary">#{item.id}</span>
          </span>
        </section>
        <section className="flex flex-col gap-3 py-4">
          <h2 className="text-body-medium text-text-primary">작업</h2>
          <ItemActions itemId={item.id} status={item.status} onDeleted={onDeleted} />
        </section>
        <section className="flex flex-col gap-3 py-4">
          <h2 className="text-body-medium text-text-primary">편집</h2>
          <ItemEditForm key={item.analyzedAt ?? item.id} item={item} />
        </section>
        <section className="flex flex-col gap-3 pt-4">
          <h2 className="text-body-medium text-text-primary">원본</h2>
          <SourcePreview originalUrl={item.source.originalUrl} rect={item.rect} />
          {item.source.url && (
            <a
              href={item.source.url}
              target="_blank"
              rel="noreferrer"
              className="truncate text-body-2-regular text-text-secondary underline underline-offset-4"
            >
              {item.source.pageTitle ?? item.source.url}
            </a>
          )}
        </section>
      </aside>
    </div>
  )
}
