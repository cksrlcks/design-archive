import { MockupCard, useMockups } from "@/entities/mockup"
import { toUserMessage } from "@/shared/api/to-user-message"
import { cx } from "@/shared/lib/cx"
import { Button } from "@/shared/ui/base/buttons/button"
import { Skeleton } from "@/shared/ui/base/skeleton/skeleton"

type Props = { className?: string }

export function MockupList({ className }: Props) {
  const { data: mockups, isPending, isError, error, refetch } = useMockups()
  return (
    <section
      aria-labelledby="mockup-list-title"
      className={cx("flex flex-col gap-4", className)}
    >
      <h2
        id="mockup-list-title"
        className="text-body-medium text-text-secondary"
      >
        만든 시안
      </h2>
      {isPending ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="aspect-[4/3] rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="text-body-medium text-text-error-primary">
            {toUserMessage(error)}
          </p>
          <Button variant="secondary" size="small" onClick={() => refetch()}>
            다시 시도
          </Button>
        </div>
      ) : mockups.length === 0 ? (
        <p className="text-body-regular text-text-tertiary">
          아직 만든 시안이 없어요. 위에 만들 화면을 적어 보세요.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {mockups.map((m) => (
            <li key={m.id}>
              <MockupCard mockup={m} className="h-full" />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
