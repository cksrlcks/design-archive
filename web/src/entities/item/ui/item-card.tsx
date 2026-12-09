import { Link } from "react-router"

import { COMPONENT_LABELS } from "@common/component-types"

import { routes } from "@/shared/config/routes"
import { cx } from "@/shared/lib/cx"

import type { ItemSummary } from "../model/types"
import { ItemStatusBadge } from "./item-status-badge"

type Props = {
  item: ItemSummary
  className?: string
}

export function ItemCard({ item, className }: Props) {
  return (
    <Link
      to={routes.item(item.id)}
      className={cx(
        "group flex flex-col overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default transition-colors outline-none hover:border-border-button-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring",
        className
      )}
    >
      <div className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-background-secondary-default">
        <img
          src={item.cropUrl}
          alt=""
          loading="lazy"
          className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>
      <div className="flex flex-col gap-1.5 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-caption-1-semibold text-text-secondary">
            {item.componentType ? COMPONENT_LABELS[item.componentType] : "미분류"}
          </span>
          {item.status !== "done" && <ItemStatusBadge status={item.status} />}
        </div>
        <p className="line-clamp-2 text-body-regular text-text-primary">
          {item.summary ?? item.memo ?? "분석을 기다리는 중이에요"}
        </p>
      </div>
    </Link>
  )
}
