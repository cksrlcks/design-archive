export const routes = {
  capture: "/",
  archive: "/archive",
  item: (id: number) => `/items/${id}`,
  itemPattern: "/items/:itemId",
  taste: "/taste",
} as const
