import { useState } from "react"

import { useMockupEvents, type MockupTarget } from "@/entities/mockup"
import { useShareSelection } from "@/features/mockup-edit"

import type { PreviewDevice } from "../ui/mockup-preview"

/**
 * 미리보기 상태: 보는 버전 · 기기 크기 · 영역 고르기 · 고른 영역.
 * 고른 영역은 같은 시안을 연 다른 창(앱 창 ↔ 새 창)과 실시간으로 맞춘다.
 */
export function useMockupView(mockupId: number, latestVersion: number, initialVersion?: number) {
  const share = useShareSelection(mockupId)
  // null = 항상 최신 버전을 본다
  const [pickedVersion, setPickedVersion] = useState<number | null>(initialVersion ?? null)
  const [device, setDevice] = useState<PreviewDevice>("desktop")
  const [picking, setPicking] = useState(false)
  const [target, setTarget] = useState<MockupTarget | null>(null)
  const version = pickedVersion ?? latestVersion
  const showVersion = (v: number) => setPickedVersion(v === latestVersion ? null : v)

  useMockupEvents(mockupId, (s) => {
    // 다른 창에서 고른 영역: 그 창이 보던 버전으로 맞춘다
    if (s.target) showVersion(s.version)
    setTarget(s.target)
    setPicking(false)
  })

  return {
    version,
    device,
    setDevice,
    picking,
    setPicking,
    target,
    viewVersion: (v: number) => {
      showVersion(v)
      setTarget(null)
      setPicking(false)
    },
    pick: (t: MockupTarget) => {
      setTarget(t)
      setPicking(false)
      share.mutate({ version, target: t })
    },
    clearTarget: () => {
      if (!target) return
      setTarget(null)
      share.mutate({ version, target: null })
    },
  }
}
