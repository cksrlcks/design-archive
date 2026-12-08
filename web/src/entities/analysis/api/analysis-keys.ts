export const analysisKeys = {
  all: ["analysis"] as const,
  status: () => [...analysisKeys.all, "status"] as const,
}
