import { useEffect, useRef } from "react"
import { RiAddLine, RiLayoutGridLine, RiQuillPenLine } from "@remixicon/react"
import { useQueryClient } from "@tanstack/react-query"
import { NavLink } from "react-router"

import { useAnalysisStatus } from "@/entities/analysis"
import { itemKeys } from "@/entities/item"
import { tasteKeys } from "@/entities/taste"
import { RunAnalysisButton } from "@/features/analysis-run"
import { routes } from "@/shared/config/routes"
import { cx } from "@/shared/lib/cx"

const NAV = [
  { to: routes.archive, label: "둘러보기", icon: RiLayoutGridLine },
  { to: routes.taste, label: "내 취향", icon: RiQuillPenLine },
]

const linkClass = (isActive: boolean) =>
  cx(
    "flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-body-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
    isActive
      ? "bg-background-tertiary-default text-text-primary"
      : "text-text-secondary hover:bg-background-secondary-hover hover:text-text-primary"
  )

export function AppSidebar() {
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
    <aside className="sticky top-0 z-10 flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-separator-border bg-background-secondary-default px-4 py-3 lg:fixed lg:inset-y-0 lg:start-0 lg:w-64 lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-6 lg:border-e lg:border-b-0 lg:px-3 lg:py-5">
      <span className="font-serif text-title-3-regular text-text-primary lg:px-2.5">
        Design Archive
      </span>
      <div className="ms-auto flex items-center gap-3 lg:order-last lg:ms-0 lg:mt-auto lg:flex-col lg:items-stretch lg:gap-2">
        {status && (
          <p className="text-caption-1-medium text-text-tertiary lg:px-2.5">
            대기 {status.pending}개
            {status.failed > 0 && `, 실패 ${status.failed}개`}
          </p>
        )}
        <RunAnalysisButton running={running} className="lg:w-full" />
      </div>
      <nav aria-label="주 메뉴" className="flex w-full gap-1 lg:flex-col">
        <NavLink to={routes.capture} end className={({ isActive }) => linkClass(isActive)}>
          <span className="flex size-6 items-center justify-center rounded-full bg-accent-500 text-text-white">
            <RiAddLine aria-hidden className="size-4" />
          </span>
          새 수집
        </NavLink>
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => linkClass(isActive)}>
            <Icon aria-hidden className="size-5 text-foreground-icon-secondary" />
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
