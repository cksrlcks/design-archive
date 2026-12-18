import { useEffect, useRef } from "react"
import { RiAddLine, RiLayoutGridLine, RiQuillPenLine, RiSparkling2Line } from "@remixicon/react"
import { useQueryClient } from "@tanstack/react-query"
import { matchPath, NavLink, useLocation } from "react-router"

import { useAnalysisStatus } from "@/entities/analysis"
import { itemKeys } from "@/entities/item"
import { tasteKeys } from "@/entities/taste"
import { RunAnalysisButton } from "@/features/analysis-run"
import { routes } from "@/shared/config/routes"
import { cx } from "@/shared/lib/cx"

const MOBILE_NAV = [
  { to: routes.capture, label: "수집", icon: RiAddLine, end: true },
  { to: routes.archive, label: "둘러보기", icon: RiLayoutGridLine, end: false },
  { to: routes.taste, label: "내 취향", icon: RiQuillPenLine, end: false },
  { to: routes.mockups, label: "시안", icon: RiSparkling2Line, end: false },
]

function titleOf(pathname: string) {
  const item = matchPath(routes.itemPattern, pathname)
  if (item) return `디자인 #${item.params.itemId}`
  const mockup = matchPath(routes.mockupPattern, pathname)
  if (mockup) return `시안 #${mockup.params.mockupId}`
  if (pathname === routes.mockups) return "시안 만들기"
  if (pathname === routes.archive) return "둘러보기"
  if (pathname === routes.taste) return "내 취향"
  if (pathname === routes.capture) return "새 수집"
  return "Design Archive"
}

/** Claude 데스크톱 앱 상단 바: 현재 화면 제목 · 오른쪽 작은 상태와 [지금 분석] */
export function TopBar() {
  const { pathname } = useLocation()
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
    <header className="sticky top-0 z-10 flex h-12 items-center gap-3 border-b border-separator-border bg-background-primary-default px-4 sm:px-6">
      <h1 className="sr-only truncate text-body-regular text-text-primary lg:not-sr-only">
        {titleOf(pathname)}
      </h1>
      <nav aria-label="주 메뉴" className="flex gap-1 lg:hidden">
        {MOBILE_NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cx(
                "flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-body-regular whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
                isActive
                  ? "bg-background-tertiary-default text-text-primary"
                  : "text-text-secondary hover:bg-background-secondary-hover"
              )
            }
          >
            <Icon aria-hidden className="hidden size-4 sm:block" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="ms-auto flex items-center gap-3">
        {status && (
          <span className="hidden text-caption-1-regular text-text-tertiary sm:inline">
            대기 {status.pending}개{status.failed > 0 && `, 실패 ${status.failed}개`}
          </span>
        )}
        <RunAnalysisButton running={running} />
      </div>
    </header>
  )
}
