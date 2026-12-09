import { useEffect, useRef, useState } from "react"
import { RiImageAddLine } from "@remixicon/react"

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

/** Claude 입력창처럼 생긴 수집 상자: 위는 이미지 놓는 곳, 아래는 URL 캡처 */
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
        "overflow-hidden rounded-3xl border bg-background-primary-default shadow-sm transition-colors",
        dragging ? "border-accent-400 ring-4 ring-accent-100" : "border-border-button-default",
        className
      )}
    >
      <div className="flex min-h-48 flex-col items-center justify-center gap-3 px-6 py-10 text-center">
        {upload.isPending ? (
          <>
            <Spinner size="lg" aria-label="올리는 중" />
            <p className="text-body-medium text-text-secondary">올리는 중이에요…</p>
          </>
        ) : (
          <>
            <RiImageAddLine aria-hidden className="size-7 text-foreground-icon-tertiary" />
            <p className="text-body-medium text-text-primary">
              스크린샷을 붙여넣거나(Ctrl+V) 여기에 끌어다 놓으세요
            </p>
            <Button variant="secondary" size="small" onClick={() => fileInput.current?.click()}>
              파일 선택
            </Button>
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
          </>
        )}
      </div>
      <UrlCaptureForm
        onCreated={onCreated}
        className="border-t border-separator-border bg-background-secondary-default/60 p-3"
      />
    </div>
  )
}
