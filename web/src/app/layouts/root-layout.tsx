import { NuqsAdapter } from "nuqs/adapters/react-router/v8"
import { Outlet, useMatch } from "react-router"

import { routes } from "@/shared/config/routes"
import { cx } from "@/shared/lib/cx"

import { AppSidebar } from "@/widgets/sidebar"
import { TopBar } from "@/widgets/top-bar"

export function RootLayout() {
  // 시안 작업 공간은 화면 전체를 쓴다
  const fullBleed = useMatch(routes.mockupPattern)
  return (
    <NuqsAdapter>
      <div className="min-h-dvh lg:ps-68">
        <AppSidebar className="fixed inset-y-0 start-0 hidden w-68 lg:flex" />
        <TopBar />
        <main className={cx(!fullBleed && "mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 lg:py-10")}>
          <Outlet />
        </main>
      </div>
    </NuqsAdapter>
  )
}
