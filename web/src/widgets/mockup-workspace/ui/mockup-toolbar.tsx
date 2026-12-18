import type { ReactNode } from "react"
import {
  RiComputerLine,
  RiCursorLine,
  RiDownloadLine,
  RiFullscreenLine,
  RiSmartphoneLine,
} from "@remixicon/react"

import { cx } from "@/shared/lib/cx"
import { Button, ButtonLink } from "@/shared/ui/base/buttons/button"
import { Select, SelectItem } from "@/shared/ui/base/select/select"
import { PillTab, PillTabList } from "@/shared/ui/base/tabs/pill-tab"

import type { PreviewDevice } from "./mockup-preview"

type Props = {
  picking: boolean
  onPickingChange: (on: boolean) => void
  canPick: boolean
  device: PreviewDevice
  onDeviceChange: (device: PreviewDevice) => void
  latestVersion: number
  version: number
  onVersionChange: (version: number) => void
  /** 새 창으로 크게 보기. 이미 새 창이면 없다 */
  windowUrl?: string
  downloadUrl: string
  /** 왼쪽 끝 (새 창에서 시안 제목) */
  leading?: ReactNode
  className?: string
}

export function MockupToolbar({
  picking,
  onPickingChange,
  canPick,
  device,
  onDeviceChange,
  latestVersion,
  version,
  onVersionChange,
  windowUrl,
  downloadUrl,
  leading,
  className,
}: Props) {
  const versions = Array.from({ length: latestVersion }, (_, i) => latestVersion - i)
  return (
    <div className={cx("flex flex-wrap items-center gap-2", className)}>
      {leading}
      <Button
        variant={picking ? "primary" : "secondary"}
        size="small"
        leadingIcon={RiCursorLine}
        aria-pressed={picking}
        disabled={!canPick}
        onClick={() => onPickingChange(!picking)}
      >
        {picking ? "영역을 클릭하세요" : "영역 골라 수정"}
      </Button>
      <PillTabList aria-label="미리보기 크기">
        <PillTab
          variant="gray"
          icon={RiComputerLine}
          isSelected={device === "desktop"}
          onSelect={() => onDeviceChange("desktop")}
        >
          PC
        </PillTab>
        <PillTab
          variant="gray"
          icon={RiSmartphoneLine}
          isSelected={device === "mobile"}
          onSelect={() => onDeviceChange("mobile")}
        >
          모바일
        </PillTab>
      </PillTabList>
      <div className="ms-auto flex items-center gap-1">
        <Select
          aria-label="버전"
          size="sm"
          className="w-24"
          selectedKey={String(version)}
          onSelectionChange={(k) => onVersionChange(Number(k))}
        >
          {versions.map((v) => (
            <SelectItem key={v} id={String(v)}>
              {`v${v}${v === latestVersion ? " 최신" : ""}`}
            </SelectItem>
          ))}
        </Select>
        {windowUrl && (
          // 새 창에서도 영역을 골라 요청할 수 있고, 고른 영역은 이 창 채팅에도 나타난다
          <ButtonLink
            href={windowUrl}
            target="_blank"
            rel="noopener"
            variant="ghost"
            size="small"
            iconOnly
            leadingIcon={RiFullscreenLine}
            aria-label="새 창으로 크게 보기"
            title="새 창으로 크게 보기"
          />
        )}
        <ButtonLink
          href={downloadUrl}
          variant="ghost"
          size="small"
          iconOnly
          leadingIcon={RiDownloadLine}
          aria-label="HTML 받기"
          title="HTML 받기"
        />
      </div>
    </div>
  )
}
