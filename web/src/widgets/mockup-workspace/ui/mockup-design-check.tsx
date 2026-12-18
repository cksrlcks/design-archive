import { RiCheckboxCircleLine, RiErrorWarningLine } from "@remixicon/react"

import type { DesignIssue } from "@/entities/mockup"
import { cx } from "@/shared/lib/cx"
import { Button } from "@/shared/ui/base/buttons/button"

type Props = {
  /** 남은 문제 */
  issues: DesignIssue[]
  /** 자동 재수정으로 이미 고친 문제 수 */
  autoFixed: number
  onFix: () => void
  /** 최신 버전이 아니거나 만드는 중이면 고칠 수 없다 */
  fixDisabled: boolean
  className?: string
}

/** COVA 기준 디자인 점검 결과: 통과 · 자동으로 고친 개수 한 줄, 남은 문제가 있으면 목록 + 고치기 */
export function MockupDesignCheck({
  issues,
  autoFixed,
  onFix,
  fixDisabled,
  className,
}: Props) {
  const summary = (
    <p className="text-caption-1-regular text-text-tertiary flex items-center gap-1.5">
      <RiCheckboxCircleLine
        aria-hidden
        className="text-foreground-icon-tertiary size-3.5 shrink-0"
      />
      {autoFixed > 0
        ? `디자인 점검에서 찾은 ${autoFixed}개를 자동으로 고쳤어요`
        : "디자인 점검 통과"}
    </p>
  )
  if (issues.length === 0) return <div className={className}>{summary}</div>

  return (
    <div className={cx("flex flex-col gap-2", className)}>
      {autoFixed > 0 && summary}
      <div className="border-border-button-default flex flex-col gap-2.5 rounded-xl border px-3 py-2.5">
        <p className="text-caption-1-semibold text-text-primary flex items-center gap-1.5">
          <RiErrorWarningLine
            aria-hidden
            className="text-foreground-icon-secondary size-4 shrink-0"
          />
          디자인 점검에서 {autoFixed > 0 ? "남은 문제 " : ""}
          {issues.length}개를 찾았어요
        </p>
        <ul className="flex flex-col gap-1.5">
          {issues.map((issue, i) => (
            <li
              key={i}
              className="text-caption-1-regular flex flex-col gap-0.5"
            >
              <span className="text-text-secondary">
                <span className="text-text-tertiary">
                  {issue.width < 768 ? "모바일" : "PC"} ·{" "}
                </span>
                {issue.message}
              </span>
              {issue.where && (
                <span className="text-text-tertiary truncate">
                  {issue.where}
                </span>
              )}
            </li>
          ))}
        </ul>
        <Button
          variant="secondary"
          size="small"
          className="self-start"
          disabled={fixDisabled}
          onClick={onFix}
        >
          점검 결과대로 고치기
        </Button>
      </div>
    </div>
  )
}
