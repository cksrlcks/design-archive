import { Link } from "react-router"

import { ItemCard, useItems } from "@/entities/item"
import { ItemFilterBar, useItemFilters } from "@/features/item-filter"
import { toUserMessage } from "@/shared/api/to-user-message"
import { routes } from "@/shared/config/routes"
import { Button } from "@/shared/ui/base/buttons/button"
import { Skeleton } from "@/shared/ui/base/skeleton/skeleton"

export function ItemGallery() {
  const { filters } = useItemFilters()
  const { data: items, isPending, isError, error, refetch } = useItems(filters)
  const filtered = Object.values(filters).some((v) => v)

  return (
    <div className="flex flex-col gap-6">
      <ItemFilterBar />
      {isPending ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="aspect-[4/3] rounded-3xl" />
          ))}
        </div>
      ) : isError ? (
        <div role="alert" className="flex flex-col items-start gap-3 py-10">
          <p className="text-body-medium text-text-error-primary">{toUserMessage(error)}</p>
          <Button variant="secondary" size="small" onClick={() => refetch()}>
            다시 시도
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-start gap-2 py-16">
          <p className="text-headline-medium text-text-primary">
            {filtered ? "조건에 맞는 항목이 없어요" : "아직 모은 디자인이 없어요"}
          </p>
          {!filtered && (
            <Link to={routes.capture} className="text-body-medium text-accent-600 underline">
              수집 화면에서 첫 디자인을 넣어 보세요
            </Link>
          )}
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item.id}>
              <ItemCard item={item} className="h-full" />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
