import { RiCursorLine, RiErrorWarningLine } from "@remixicon/react"

import type { MockupTurn } from "@/entities/mockup"
import { cx } from "@/shared/lib/cx"
import { Button } from "@/shared/ui/base/buttons/button"
import { Spinner } from "@/shared/ui/base/spinner/spinner"
import { MockupDesignCheck } from "./mockup-design-check"

type Props = {
  turn: MockupTurn
  /** 첫 요청에 붙은 화면정의서 이름 */
  specName: string | null
  running: boolean
  viewing: boolean
  onView: (version: number) => void
  onRetry: (turn: MockupTurn) => void
  retryDisabled: boolean
  /** 디자인 점검 결과대로 고쳐 달라고 요청 */
  onFix: (turn: MockupTurn) => void
  fixDisabled: boolean
  className?: string
}

/** 대화 한 번: 사용자 요청 말풍선 + Claude 결과 한 줄 */
export function MockupTurnItem({
  turn,
  specName,
  running,
  viewing,
  onView,
  onRetry,
  retryDisabled,
  onFix,
  fixDisabled,
  className,
}: Props) {
  const first = turn.baseVersion === 0
  return (
    <li className={cx("flex flex-col gap-3", className)}>
      <div className="bg-background-tertiary-default flex max-w-[90%] flex-col gap-1.5 self-end rounded-2xl px-3.5 py-2.5">
        {turn.target && (
          <span className="text-caption-1-regular text-text-secondary flex items-center gap-1">
            <RiCursorLine aria-hidden className="size-3.5 shrink-0" />
            <span className="truncate">
              {turn.target.label ?? turn.target.selector}
            </span>
          </span>
        )}
        <p className="text-body-regular text-text-primary break-words whitespace-pre-wrap">
          {turn.request || "화면정의서대로 만들어 주세요"}
        </p>
        {first && specName && (
          <p className="text-caption-1-regular text-text-tertiary">
            첨부: {specName}
          </p>
        )}
      </div>

      {turn.version !== null ? (
        <div className="flex flex-col items-start gap-2">
          <div className="flex items-center gap-2">
            <p className="text-body-regular text-text-primary">
              {first ? "" : "고친 "}v{turn.version} 시안을 만들었어요.
            </p>
            {viewing ? (
              <span className="text-caption-1-regular text-text-tertiary">
                보는 중
              </span>
            ) : (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => onView(turn.version!)}
              >
                보기
              </Button>
            )}
          </div>
          {turn.issues && (
            <MockupDesignCheck
              issues={turn.issues}
              autoFixed={turn.autoFixed ?? 0}
              onFix={() => onFix(turn)}
              fixDisabled={fixDisabled}
              className="self-stretch"
            />
          )}
        </div>
      ) : turn.error ? (
        <div role="alert" className="flex flex-col items-start gap-2">
          <p className="text-body-regular text-text-error-primary flex gap-1.5">
            <RiErrorWarningLine
              aria-hidden
              className="mt-0.5 size-4 shrink-0"
            />
            <span className="line-clamp-4 break-all">{turn.error}</span>
          </p>
          <Button
            variant="secondary"
            size="small"
            disabled={retryDisabled}
            onClick={() => onRetry(turn)}
          >
            다시 시도
          </Button>
        </div>
      ) : running ? (
        <p className="text-body-regular text-text-secondary flex items-center gap-2">
          <Spinner size="sm" aria-hidden />
          {turn.issues?.length
            ? `디자인 점검에서 ${turn.issues.length}개를 찾아 자동으로 고치는 중이에요`
            : first
              ? "취향을 읽고 시안을 만드는 중이에요. 보통 2~5분 걸려요"
              : "고치는 중이에요…"}
        </p>
      ) : null}
    </li>
  )
}
