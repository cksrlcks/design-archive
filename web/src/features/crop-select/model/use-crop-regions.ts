import { useState } from "react"

import type { Rect } from "@/entities/item"

export type CropRegion = { key: string; rect: Rect; memo: string }

export function useCropRegions() {
  const [regions, setRegions] = useState<CropRegion[]>([])
  return {
    regions,
    add: (rect: Rect) =>
      setRegions((rs) => [...rs, { key: crypto.randomUUID(), rect, memo: "" }]),
    remove: (key: string) => setRegions((rs) => rs.filter((r) => r.key !== key)),
    setMemo: (key: string, memo: string) =>
      setRegions((rs) => rs.map((r) => (r.key === key ? { ...r, memo } : r))),
  }
}
