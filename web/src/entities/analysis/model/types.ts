export type AnalysisStatus = {
  pending: number
  failed: number
  running: boolean
  lastRunAt: string | null
  nextRunAt: string | null
}
