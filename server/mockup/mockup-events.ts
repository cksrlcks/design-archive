import type { MockupTarget } from "./mockup-repo.ts"

/** 한 시안을 연 창들(앱 창 · 새 창으로 연 브라우저)에 보내는 알림 */
export type MockupEvent =
  | { type: "changed" }
  | { type: "selection"; from: string; version: number; target: MockupTarget | null }

export type MockupEvents = {
  subscribe(mockupId: number, fn: (e: MockupEvent) => void): () => void
  publish(mockupId: number, e: MockupEvent): void
}

export function createMockupEvents(): MockupEvents {
  const subs = new Map<number, Set<(e: MockupEvent) => void>>()
  return {
    subscribe(id, fn) {
      const set = subs.get(id) ?? new Set()
      set.add(fn)
      subs.set(id, set)
      return () => {
        set.delete(fn)
        if (!set.size) subs.delete(id)
      }
    },
    publish(id, e) {
      for (const fn of subs.get(id) ?? []) fn(e)
    },
  }
}
