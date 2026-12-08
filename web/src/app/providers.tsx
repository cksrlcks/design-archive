import { useState, type ReactNode } from "react"
import { QueryClientProvider } from "@tanstack/react-query"

import { ConfirmProvider } from "@/shared/lib/use-confirm"
import { Toaster } from "@/shared/ui/base/toast/toast"

import { createQueryClient } from "./query-client"

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient)
  return (
    <QueryClientProvider client={queryClient}>
      <ConfirmProvider>
        {children}
        <Toaster closeLabel="닫기" aria-label="알림" />
      </ConfirmProvider>
    </QueryClientProvider>
  )
}
