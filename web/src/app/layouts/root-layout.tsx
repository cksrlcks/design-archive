import { NuqsAdapter } from "nuqs/adapters/react-router/v8"
import { Outlet } from "react-router"

import { Header } from "@/widgets/header"

export function RootLayout() {
  return (
    <NuqsAdapter>
      <div className="flex min-h-dvh flex-col">
        <Header />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
          <Outlet />
        </main>
      </div>
    </NuqsAdapter>
  )
}
