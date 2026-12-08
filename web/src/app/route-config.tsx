import type { RouteObject } from "react-router"

import { routes } from "@/shared/config/routes"

import { RootErrorBoundary } from "./layouts/root-error-boundary"
import { RootLayout } from "./layouts/root-layout"

export const routeConfig: RouteObject[] = [
  {
    element: <RootLayout />,
    errorElement: <RootErrorBoundary />,
    children: [
      {
        index: true,
        lazy: async () => ({
          Component: (await import("@/pages/capture")).CapturePage,
        }),
      },
      {
        path: routes.archive,
        lazy: async () => ({
          Component: (await import("@/pages/archive")).ArchivePage,
        }),
      },
      {
        path: routes.itemPattern,
        lazy: async () => ({
          Component: (await import("@/pages/item")).ItemRoute,
        }),
      },
      {
        path: routes.taste,
        lazy: async () => ({
          Component: (await import("@/pages/taste")).TastePage,
        }),
      },
      {
        path: "*",
        lazy: async () => ({
          Component: (await import("@/pages/not-found")).NotFoundPage,
        }),
      },
    ],
  },
]
