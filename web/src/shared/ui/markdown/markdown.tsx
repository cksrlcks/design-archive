import ReactMarkdown, { type Components } from "react-markdown"

import { cx } from "@/shared/lib/cx"

type Props = {
  children: string
  className?: string
}

// 원문 HTML 은 그리지 않는다(react-markdown 기본값). 링크는 새 탭으로.
const components: Components = {
  h1: (p) => <h1 className="mt-2 mb-4 text-title-2-medium first:mt-0" {...p} />,
  h2: (p) => <h2 className="mt-10 mb-3 text-title-3-medium first:mt-0" {...p} />,
  h3: (p) => <h3 className="mt-6 mb-2 text-headline-semibold first:mt-0" {...p} />,
  p: (p) => <p className="my-3" {...p} />,
  ul: (p) => <ul className="my-3 list-disc space-y-1.5 ps-6 marker:text-foreground-icon-tertiary" {...p} />,
  ol: (p) => <ol className="my-3 list-decimal space-y-1.5 ps-6" {...p} />,
  strong: (p) => <strong className="font-semibold" {...p} />,
  code: (p) => (
    <code className="rounded-md bg-background-secondary-default px-1.5 py-0.5 font-mono text-body-2-regular" {...p} />
  ),
  a: (p) => <a className="text-accent-600 underline underline-offset-4" target="_blank" rel="noreferrer" {...p} />,
  hr: () => <hr className="my-8 border-separator-border" />,
}

export function Markdown({ children, className }: Props) {
  return (
    <div className={cx("text-text-primary", className)}>
      <ReactMarkdown components={components}>{children}</ReactMarkdown>
    </div>
  )
}
