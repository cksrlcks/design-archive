import { useTaste } from "@/entities/taste"
import { toUserMessage } from "@/shared/api/to-user-message"
import { Button } from "@/shared/ui/base/buttons/button"
import { SkeletonText } from "@/shared/ui/base/skeleton/skeleton"

const formatter = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeStyle: "short" })

export function TastePage() {
  const { data, isPending, isError, error, refetch } = useTaste()
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-title-1-semibold text-text-primary">내 취향</h1>
        <p className="text-body-regular text-text-secondary">
          모은 디자인을 분석해서 Claude가 정리한 취향 프로필이에요. 다른 작업에서 이 내용을 참고해요.
          {data?.updatedAt && ` · ${formatter.format(new Date(data.updatedAt))} 갱신`}
        </p>
      </div>
      {isPending ? (
        <SkeletonText lines={8} />
      ) : isError ? (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="text-body-medium text-text-error-primary">{toUserMessage(error)}</p>
          <Button variant="secondary" size="small" onClick={() => refetch()}>
            다시 시도
          </Button>
        </div>
      ) : data.markdown.trim() ? (
        // ponytail: 마크다운 렌더러 없음 — 읽기 불편하면 react-markdown
        <article className="rounded-3xl border border-border-button-default bg-background-primary-default p-6 text-body-regular whitespace-pre-wrap text-text-primary">
          {data.markdown}
        </article>
      ) : (
        <p className="text-body-regular text-text-secondary">분석이 끝나면 여기에 취향이 정리돼요.</p>
      )}
    </div>
  )
}
