import { useEffect, useEffectEvent } from "react"
import { useQueryClient } from "@tanstack/react-query"

import { CLIENT_ID } from "../lib/client-id"
import type { MockupSelection } from "../model/types"
import { mockupKeys } from "./mockup-keys"

type ServerEvent = { type: "changed" } | ({ type: "selection"; from: string } & MockupSelection)

/**
 * 같은 시안을 연 다른 창(새 창으로 연 브라우저 등)의 소식을 실시간으로 받는다.
 * 데스크톱 앱은 새 창을 기본 브라우저로 열어서, 창끼리 직접 말고 서버(SSE)를 거친다.
 * - changed: 다른 창에서 요청했거나 시안이 다 됐다 → 다시 받는다
 * - selection: 다른 창에서 영역을 골랐다 → onSelection
 */
export function useMockupEvents(id: number, onSelection: (s: MockupSelection) => void) {
  const queryClient = useQueryClient()
  const selected = useEffectEvent(onSelection)

  useEffect(() => {
    // EventSource 는 끊기면 스스로 다시 붙는다
    const source = new EventSource(`/api/mockups/${id}/events`)
    source.onmessage = (e: MessageEvent<string>) => {
      let event: ServerEvent
      try {
        event = JSON.parse(e.data) as ServerEvent
      } catch {
        return
      }
      if (event.type === "changed") {
        void queryClient.invalidateQueries({ queryKey: mockupKeys.detail(id) })
        void queryClient.invalidateQueries({ queryKey: mockupKeys.lists() })
      } else if (event.type === "selection" && event.from !== CLIENT_ID) {
        selected({ version: event.version, target: event.target })
      }
    }
    return () => source.close()
  }, [id, queryClient])
}
