import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type PropsWithChildren,
} from "react"

import { AlertDialog } from "@/shared/ui/base/modal/modal"

type ConfirmOptions = {
  title: string
  description: string
  cancelLabel: string
  okLabel: string
}
type ConfirmFn = (
  title: string,
  description: string,
  cancelLabel?: string,
  okLabel?: string
) => Promise<boolean>

const ConfirmContext = createContext<ConfirmFn | null>(null)

export function ConfirmProvider({ children }: PropsWithChildren) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null)
  const resolveRef = useRef<((value: boolean) => void) | null>(null)

  const confirm: ConfirmFn = useCallback(
    (title, description, cancelLabel = "취소", okLabel = "확인") =>
      new Promise<boolean>((resolve) => {
        resolveRef.current = resolve
        setOptions({ title, description, cancelLabel, okLabel })
      }),
    []
  )

  const settle = (value: boolean) => {
    resolveRef.current?.(value)
    resolveRef.current = null
    setOptions(null)
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <AlertDialog
        isOpen={!!options}
        onOpenChange={(open) => !open && settle(false)}
        title={options?.title}
        description={options?.description}
        cancelLabel={options?.cancelLabel}
        confirmLabel={options?.okLabel}
        onConfirm={() => settle(true)}
        onCancel={() => settle(false)}
      />
    </ConfirmContext.Provider>
  )
}

export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext)
  if (!ctx) throw new Error("useConfirm must be used within ConfirmProvider")
  return ctx
}
