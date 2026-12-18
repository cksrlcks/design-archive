import { useEffect, useRef } from "react"

import type { MockupDetail, MockupTurn } from "@/entities/mockup"
import { cx } from "@/shared/lib/cx"
import {
  ScrollFade,
  useScrollFade,
} from "@/shared/ui/foundations/scroll-fade/scroll-fade"
import { MockupTurnItem } from "./mockup-turn-item"

type Props = {
  mockup: MockupDetail
  viewingVersion: number
  onView: (version: number) => void
  onRetry: (turn: MockupTurn) => void
  retryDisabled: boolean
  onFix: (turn: MockupTurn) => void
  className?: string
}

export function MockupTurnList({
  mockup,
  viewingVersion,
  onView,
  onRetry,
  retryDisabled,
  onFix,
  className,
}: Props) {
  const fade = useScrollFade()
  const scroller = useRef<HTMLDivElement>(null)
  const running = mockup.status === "generating"
  const last = mockup.turns.at(-1)

  // 새 요청 · 결과가 오면 맨 아래로
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight })
  }, [mockup.turns.length, last?.version, last?.error])

  return (
    <div className={cx("relative min-h-0", className)}>
      <ScrollFade
        progress={fade.progress}
        surfaceClassName="from-background-primary-default"
      />
      <div
        ref={scroller}
        onScroll={fade.onScroll}
        className="h-full overflow-y-auto px-4 py-4"
      >
        <ol className="flex flex-col gap-6">
          {mockup.turns.map((turn) => (
            <MockupTurnItem
              key={turn.id}
              turn={turn}
              specName={mockup.specName}
              running={running && turn === last}
              viewing={turn.version === viewingVersion}
              onView={onView}
              onRetry={onRetry}
              retryDisabled={retryDisabled || turn !== last}
              onFix={onFix}
              fixDisabled={retryDisabled || turn.version !== mockup.version}
            />
          ))}
        </ol>
      </div>
    </div>
  )
}
