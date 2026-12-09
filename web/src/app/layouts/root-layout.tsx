import { NuqsAdapter } from "nuqs/adapters/react-router/v8"
import { Outlet } from "react-router"

import { AppSidebar } from "@/widgets/sidebar"

export function RootLayout() {
  return (
    <NuqsAdapter>
      <div className="min-h-dvh lg:ps-64">
        <AppSidebar />
        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8 lg:py-12">
          <Outlet />
        </main>
      </div>
    </NuqsAdapter>
  )
}
