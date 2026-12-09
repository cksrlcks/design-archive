import { useTaste } from "@/entities/taste"
import { toUserMessage } from "@/shared/api/to-user-message"
import { Button } from "@/shared/ui/base/buttons/button"
import { SkeletonText } from "@/shared/ui/base/skeleton/skeleton"
import { Markdown } from "@/shared/ui/markdown/markdown"

const formatter = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeStyle: "short" })

export function TastePage() {
  const { data, isPending, isError, error, refetch } = useTaste()
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <p className="text-caption-1-regular text-text-tertiary">
          모은 디자인을 분석해서 Claude가 정리한 취향 프로필이에요. 다른 작업에서 이 내용을 참고해요.
          {data?.updatedAt && ` 마지막 정리: ${formatter.format(new Date(data.updatedAt))}`}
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
        // Claude 답변처럼: 상자 없이 세리프 본문
        <article>
          <Markdown className="font-serif text-headline-regular leading-7">{data.markdown}</Markdown>
        </article>
      ) : (
        <p className="text-body-regular text-text-secondary">분석이 끝나면 여기에 취향이 정리돼요.</p>
      )}
    </div>
  )
}
