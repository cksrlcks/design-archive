import { RiAddLine, RiLayoutGridLine, RiQuillPenLine, RiSparkling2Line } from "@remixicon/react"
import { NavLink } from "react-router"

import { useItems } from "@/entities/item"
import { routes } from "@/shared/config/routes"
import { cx } from "@/shared/lib/cx"
import { ScrollFade, useScrollFade } from "@/shared/ui/foundations/scroll-fade/scroll-fade"

const NAV = [
  { to: routes.capture, label: "새 수집", icon: RiAddLine, end: true },
  { to: routes.archive, label: "둘러보기", icon: RiLayoutGridLine, end: false },
  { to: routes.taste, label: "내 취향", icon: RiQuillPenLine, end: false },
  { to: routes.mockups, label: "시안 만들기", icon: RiSparkling2Line, end: false },
]

const RECENT_LIMIT = 30

const rowClass = (isActive: boolean) =>
  cx(
    "flex items-center gap-3 rounded-lg px-2.5 py-1.5 text-body-regular text-text-primary transition-colors outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring",
    isActive ? "bg-background-tertiary-default" : "hover:bg-background-secondary-hover"
  )

type Props = { className?: string }

/** Claude 데스크톱 앱 사이드바: 메뉴 · 최근 수집(세션 목록 자리) · 아래 앱 이름 줄 */
export function AppSidebar({ className }: Props) {
  const { data: items } = useItems({})
  const fade = useScrollFade()

  return (
    <aside
      className={cx(
        "flex-col border-e border-separator-border bg-background-secondary-default",
        className
      )}
    >
      <nav aria-label="주 메뉴" className="flex flex-col gap-0.5 px-2 pt-3 pb-4">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => rowClass(isActive)}>
            <Icon aria-hidden className="size-[18px] text-foreground-icon-primary" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="relative min-h-0 flex-1">
        <ScrollFade progress={fade.progress} surfaceClassName="from-background-secondary-default" />
        <div onScroll={fade.onScroll} className="h-full overflow-y-auto px-2 pb-3">
          <p className="px-2.5 pt-2 pb-1.5 text-caption-1-regular text-text-secondary">최근 수집</p>
          {items?.length ? (
            <ul className="flex flex-col gap-0.5">
              {items.slice(0, RECENT_LIMIT).map((item) => (
                <li key={item.id}>
                  <NavLink to={routes.item(item.id)} className={({ isActive }) => rowClass(isActive)}>
                    <span className="truncate">
                      {item.summary ?? item.memo ?? `분석 대기 중 #${item.id}`}
                    </span>
                  </NavLink>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-2.5 py-1.5 text-body-regular text-text-tertiary">아직 없어요</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5 border-t border-separator-border px-4 py-3">
        <span
          aria-hidden
          className="flex size-6 items-center justify-center rounded-full bg-accent-500 text-caption-1-semibold text-text-white"
        >
          D
        </span>
        <span className="text-body-regular text-text-primary">Design Archive</span>
        <span className="text-caption-1-regular text-text-tertiary">· 이 기기</span>
      </div>
    </aside>
  )
}
