import { useEffect, useRef, useState } from "react"
import { RiAddLine } from "@remixicon/react"

import { cx } from "@/shared/lib/cx"
import { Button } from "@/shared/ui/base/buttons/button"
import { Spinner } from "@/shared/ui/base/spinner/spinner"
import { toast } from "@/shared/ui/base/toast/toast"

import { useUploadSource } from "../api/use-upload-source"
import { pickImageFile } from "../lib/pick-image-file"
import type { CreatedSource } from "../model/types"
import { UrlCaptureForm } from "./url-capture-form"

type Props = {
  onCreated: (source: CreatedSource) => void
  className?: string
}

/** Claude 입력창 모양의 수집 상자: [+ 파일] [주소] [캡처], 스크린샷은 붙여넣기 · 끌어다 놓기 */
export function SourceInput({ onCreated, className }: Props) {
  const upload = useUploadSource()
  const fileInput = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const send = async (files: ArrayLike<File> | null | undefined) => {
    const file = files ? pickImageFile(files) : null
    if (!file) {
      toast("png, jpg, webp 이미지만 넣을 수 있어요", { status: "error" })
      return
    }
    try {
      onCreated(await upload.mutateAsync(file))
    } catch {
      // 토스트는 훅이 띄운다
    }
  }

  // 화면 어디서든 Ctrl+V 로 스크린샷 붙여넣기 (입력칸에 글자를 붙여넣을 때는 무시)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files = e.clipboardData?.files
      if (!files?.length || upload.isPending) return
      e.preventDefault()
      void send(files)
    }
    window.addEventListener("paste", onPaste)
    return () => window.removeEventListener("paste", onPaste)
  })

  return (
    <div className={cx("flex flex-col gap-2.5", className)}>
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false)
        }}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          void send(e.dataTransfer.files)
        }}
        className={cx(
          "rounded-xl border bg-background-primary-default p-2 shadow-xs transition-colors focus-within:border-border-button-hover",
          dragging ? "border-dashed border-border-button-active bg-background-secondary-default" : "border-border-button-default"
        )}
      >
        <div className="flex items-start gap-1">
          {upload.isPending ? (
            <span className="flex size-8 items-center justify-center">
              <Spinner size="sm" aria-label="올리는 중" />
            </span>
          ) : (
            <Button
              variant="ghost"
              size="small"
              iconOnly
              leadingIcon={RiAddLine}
              aria-label="이미지 파일 선택"
              onClick={() => fileInput.current?.click()}
            />
          )}
          <UrlCaptureForm onCreated={onCreated} className="flex-1" />
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            void send(e.target.files)
            e.target.value = ""
          }}
        />
      </div>
      <p className="px-1 text-caption-1-regular text-text-tertiary">
        {dragging
          ? "여기에 놓으면 올라가요"
          : upload.isPending
            ? "올리는 중이에요…"
            : "Ctrl+V로 스크린샷 붙여넣기, 또는 이 상자에 끌어다 놓기 (png, jpg, webp)"}
      </p>
    </div>
  )
}
