import { useEffect, useRef } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { NavLink } from "react-router"

import { useAnalysisStatus } from "@/entities/analysis"
import { itemKeys } from "@/entities/item"
import { tasteKeys } from "@/entities/taste"
import { RunAnalysisButton } from "@/features/analysis-run"
import { routes } from "@/shared/config/routes"
import { cx } from "@/shared/lib/cx"

const NAV = [
  { to: routes.capture, label: "수집", end: true },
  { to: routes.archive, label: "둘러보기", end: false },
  { to: routes.taste, label: "내 취향", end: false },
]

export function Header() {
  const { data: status } = useAnalysisStatus()
  const queryClient = useQueryClient()
  const wasRunning = useRef(false)
  const running = status?.running ?? false

  // 분석이 끝나면 목록과 취향 프로필을 새로 받는다
  useEffect(() => {
    if (wasRunning.current && !running) {
      void queryClient.invalidateQueries({ queryKey: itemKeys.all })
      void queryClient.invalidateQueries({ queryKey: tasteKeys.all })
    }
    wasRunning.current = running
  }, [running, queryClient])

  return (
    <header className="sticky top-0 z-10 border-b border-separator-border bg-background-primary-default/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <span className="text-headline-semibold text-text-primary">
          Design Archive
        </span>
        <nav aria-label="주 메뉴" className="flex gap-1">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                cx(
                  "rounded-full px-3 py-1.5 text-body-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                  isActive
                    ? "bg-background-tertiary-default text-text-primary"
                    : "text-text-secondary hover:bg-background-secondary-hover"
                )
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-3">
          {status && (
            <span className="text-caption-1-medium text-text-tertiary">
              대기 {status.pending}개
              {status.failed > 0 && ` · 실패 ${status.failed}개`}
            </span>
          )}
          <RunAnalysisButton running={running} />
        </div>
      </div>
    </header>
  )
}
