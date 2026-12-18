import { useEffect, useEffectEvent, useRef } from "react"

import type { MockupTarget } from "@/entities/mockup"

type Options = {
  picking: boolean
  target: MockupTarget | null
  onPicked: (target: MockupTarget) => void
}

/**
 * 미리보기 iframe(sandbox, 별도 출처) 안의 영역 고르기 스크립트와 메시지로 주고받는다.
 * 서버가 ?pick=1 일 때 넣는 스크립트: {da-pick, on} · {da-show, selector} · {da-clear} 를 받고 {da-picked} 를 보낸다.
 */
export function usePickerBridge({ picking, target, onPicked }: Options) {
  const ref = useRef<HTMLIFrameElement>(null)
  const send = (message: object) => ref.current?.contentWindow?.postMessage(message, "*")
  const picked = useEffectEvent(onPicked)

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      // 우리 iframe 에서 온 것만. 내용은 시안 HTML 이 만든 값이라 길이를 자른다
      if (!ref.current || e.source !== ref.current.contentWindow) return
      const d = e.data as { type?: unknown; selector?: unknown; html?: unknown; label?: unknown } | null
      if (d?.type !== "da-picked" || typeof d.selector !== "string" || typeof d.html !== "string") return
      picked({
        selector: d.selector.slice(0, 1000),
        html: d.html.slice(0, 3000),
        label: typeof d.label === "string" ? d.label.slice(0, 200) : undefined,
      })
    }
    window.addEventListener("message", onMessage)
    return () => window.removeEventListener("message", onMessage)
  }, [])

  const showTarget = () => send(target ? { type: "da-show", selector: target.selector } : { type: "da-clear" })

  useEffect(() => {
    send({ type: "da-pick", on: picking })
  }, [picking])

  // 다른 창에서 고른 영역도 여기 미리보기에 표시한다
  useEffect(showTarget, [target])

  // 다시 불러오면 iframe 안 상태가 초기화된다: 지금 상태를 다시 보낸다
  const onLoad = () => {
    send({ type: "da-pick", on: picking })
    showTarget()
  }

  return { ref, onLoad }
}
