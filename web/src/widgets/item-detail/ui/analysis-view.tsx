import type { Analysis } from "@common/analysis-schema"

import { cx } from "@/shared/lib/cx"

type Props = {
  analysis: Analysis
  /** 사용자가 고친 태그 (분석 원본 태그 대신 보여준다) */
  tags: string[]
  className?: string
}

const SECTIONS: { key: keyof Analysis; label: string }[] = [
  { key: "whyGood", label: "좋은 점" },
  { key: "typography", label: "타이포그래피" },
  { key: "layout", label: "레이아웃" },
  { key: "details", label: "디테일" },
  { key: "buildHints", label: "구현 힌트" },
]

export function AnalysisView({ analysis, tags, className }: Props) {
  return (
    <div className={cx("flex flex-col gap-6", className)}>
      <p className="font-serif text-headline-regular leading-7 text-text-primary">{analysis.summary}</p>
      <section className="flex flex-col gap-2">
        <h3 className="text-caption-1-semibold text-text-tertiary">색</h3>
        <ul className="flex flex-wrap gap-2">
          {analysis.colors.map((c) => (
            <li
              key={c.hex + c.role}
              className="flex items-center gap-2 rounded-full border border-border-button-default py-1 ps-1 pe-3"
              title={c.role}
            >
              <span
                className="size-5 rounded-full border border-separator-border"
                style={{ backgroundColor: c.hex }}
              />
              <span className="font-mono text-caption-1-medium text-text-secondary">{c.hex}</span>
            </li>
          ))}
        </ul>
      </section>
      {SECTIONS.map(({ key, label }) => (
        <section key={key} className="flex flex-col gap-1">
          <h3 className="text-caption-1-semibold text-text-tertiary">{label}</h3>
          <p
            className={cx(
              "text-body-regular whitespace-pre-wrap text-text-primary",
              key === "buildHints"
                ? "rounded-2xl bg-background-secondary-default p-4 font-mono text-body-2-regular"
                : "font-serif text-headline-regular leading-7"
            )}
          >
            {String(analysis[key])}
          </p>
        </section>
      ))}
      <section className="flex flex-col gap-1">
        <h3 className="text-caption-1-semibold text-text-tertiary">분위기 · 태그</h3>
        <p className="text-body-regular text-text-secondary">
          {[...analysis.mood, ...tags].map((t) => `#${t}`).join("  ")}
        </p>
      </section>
    </div>
  )
}
