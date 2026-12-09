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

  if (isPending) return <Skeleton className="h-96 rounded-3xl" />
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

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex flex-col gap-8">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-serif text-title-1-regular text-text-primary">
            {item.componentType ? COMPONENT_LABELS[item.componentType] : "미분류"}
          </h1>
          <ItemStatusBadge status={item.status} />
          <span className="text-caption-1-regular text-text-tertiary">#{item.id}</span>
        </div>
        <div className="flex items-center justify-center rounded-3xl border border-border-button-default bg-background-secondary-default p-4">
          <img src={item.cropUrl} alt="저장한 디자인 조각" className="max-h-[70vh] max-w-full object-contain" />
        </div>
        {item.analysis ? (
          <AnalysisView analysis={item.analysis} tags={item.tags} />
        ) : item.status === "failed" ? (
          <p role="alert" className="text-body-regular whitespace-pre-wrap text-text-error-primary">
            {item.error ?? "분석하지 못했어요"}
          </p>
        ) : (
          <p className="text-body-regular text-text-secondary">
            아직 분석 전이에요. 헤더의 [지금 분석]을 누르면 바로 분석해요.
          </p>
        )}
      </div>
      <aside className="flex flex-col gap-6 lg:sticky lg:top-20 lg:self-start">
        <ItemActions itemId={item.id} status={item.status} onDeleted={onDeleted} />
        <ItemEditForm key={item.analyzedAt ?? item.id} item={item} />
        <section className="flex flex-col gap-2">
          <h2 className="text-caption-1-semibold text-text-tertiary">원본</h2>
          <SourcePreview originalUrl={item.source.originalUrl} rect={item.rect} />
          {item.source.url && (
            <a
              href={item.source.url}
              target="_blank"
              rel="noreferrer"
              className="truncate text-body-2-regular text-accent-600 underline"
            >
              {item.source.pageTitle ?? item.source.url}
            </a>
          )}
        </section>
      </aside>
    </div>
  )
}
