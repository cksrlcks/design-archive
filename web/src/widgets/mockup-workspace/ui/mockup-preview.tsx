import type { MockupTarget } from "@/entities/mockup"
import { cx } from "@/shared/lib/cx"
import { usePickerBridge } from "../model/use-picker-bridge"

export type PreviewDevice = "desktop" | "mobile"

type Props = {
  src: string
  device: PreviewDevice
  picking: boolean
  target: MockupTarget | null
  onPicked: (target: MockupTarget) => void
  className?: string
}

/** 시안 미리보기. sandbox 에 allow-same-origin 을 주지 않는다: 시안 스크립트가 이 앱에 닿지 못하게 */
export function MockupPreview({
  src,
  device,
  picking,
  target,
  onPicked,
  className,
}: Props) {
  const bridge = usePickerBridge({ picking, target, onPicked })
  return (
    <div
      className={cx(
        "bg-background-tertiary-default flex justify-center overflow-hidden",
        device === "mobile" && "py-4",
        className
      )}
    >
      <iframe
        ref={bridge.ref}
        key={src}
        src={src}
        title="시안 미리보기"
        sandbox="allow-scripts"
        onLoad={bridge.onLoad}
        className={cx(
          "bg-background-primary-default h-full border-0",
          device === "mobile"
            ? "border-separator-border w-[390px] max-w-full rounded-2xl border shadow-sm"
            : "w-full",
          picking && "ring-accent-500 ring-2 ring-inset"
        )}
      />
    </div>
  )
}
