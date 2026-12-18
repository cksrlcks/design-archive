import { Link } from "react-router"
import { RiFileTextLine } from "@remixicon/react"

import { routes } from "@/shared/config/routes"
import { cx } from "@/shared/lib/cx"
import { mockupVersionUrl } from "../lib/mockup-version-url"
import type { MockupSummary } from "../model/types"
import { MockupStatusBadge } from "./mockup-status-badge"

type Props = {
  mockup: MockupSummary
  className?: string
}

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeStyle: "short",
})

export function MockupCard({ mockup, className }: Props) {
  return (
    <Link
      to={routes.mockup(mockup.id)}
      className={cx(
        "group border-separator-border bg-background-primary-default hover:border-border-button-hover focus-visible:ring-border-focus-ring flex flex-col overflow-hidden rounded-xl border transition-colors outline-none focus-visible:ring-2",
        className
      )}
    >
      <div className="bg-background-secondary-default relative aspect-[4/3] overflow-hidden">
        {mockup.version > 0 && (
          // 4배 크게 그려 1/4 로 줄인다: 데스크톱 폭으로 본 썸네일. 스크립트는 돌리지 않는다
          <iframe
            src={mockupVersionUrl(mockup.id, mockup.version)}
            title=""
            aria-hidden
            tabIndex={-1}
            sandbox=""
            loading="lazy"
            className="bg-background-primary-default pointer-events-none absolute start-0 top-0 h-[400%] w-[400%] origin-top-left scale-25 border-0"
          />
        )}
      </div>
      <div className="flex flex-col gap-1.5 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-caption-1-regular text-text-tertiary">
            {dateFormat.format(new Date(mockup.updatedAt))}
          </span>
          {mockup.status !== "done" && (
            <MockupStatusBadge status={mockup.status} />
          )}
        </div>
        <p className="text-body-regular text-text-primary line-clamp-2">
          {mockup.title}
        </p>
        {mockup.specName && (
          <p className="text-caption-1-regular text-text-secondary flex items-center gap-1">
            <RiFileTextLine
              aria-hidden
              className="text-foreground-icon-tertiary size-3.5 shrink-0"
            />
            <span className="truncate">{mockup.specName}</span>
          </p>
        )}
      </div>
    </Link>
  )
}
