import { RiSparkling2Line } from "@remixicon/react"

import { Button } from "@/shared/ui/base/buttons/button"

import { useRunAnalysis } from "../api/use-run-analysis"

type Props = {
  running: boolean
  className?: string
}

export function RunAnalysisButton({ running, className }: Props) {
  const run = useRunAnalysis()
  const busy = running || run.isPending
  return (
    <Button
      variant="secondary"
      size="small"
      leadingIcon={RiSparkling2Line}
      disabled={busy}
      onClick={() => run.mutate()}
      className={className}
    >
      {busy ? "분석 중…" : "지금 분석"}
    </Button>
  )
}
