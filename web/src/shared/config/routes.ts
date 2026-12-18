export const routes = {
  capture: "/",
  archive: "/archive",
  item: (id: number) => `/items/${id}`,
  itemPattern: "/items/:itemId",
  taste: "/taste",
  mockups: "/mockups",
  mockup: (id: number) => `/mockups/${id}`,
  mockupPattern: "/mockups/:mockupId",
  /** 새 창으로 크게 보기 (사이드바 없이) */
  mockupWindow: (id: number, version?: number) => `/mockups/${id}/window${version ? `?v=${version}` : ""}`,
  mockupWindowPattern: "/mockups/:mockupId/window",
} as const
