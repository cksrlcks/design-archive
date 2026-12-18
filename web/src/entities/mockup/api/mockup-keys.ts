export const mockupKeys = {
  all: ["mockups"] as const,
  lists: () => [...mockupKeys.all, "list"] as const,
  details: () => [...mockupKeys.all, "detail"] as const,
  detail: (id: number) => [...mockupKeys.details(), id] as const,
}
