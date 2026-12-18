import type { DesignIssue } from "@common/design-check"

export type { DesignIssue }

export type MockupStatus = "generating" | "done" | "failed"

/** 미리보기에서 고른 영역 */
export type MockupTarget = { selector: string; html: string; label?: string }


export type MockupTurn = {
  id: number
  request: string
  target: MockupTarget | null
  baseVersion: number
  /** 이 요청으로 만든 버전. 진행 중이거나 실패면 null */
  version: number | null
  error: string | null
  /**
   * 디자인 점검 결과. 만드는 중이면 자동으로 고치고 있는 문제, 끝나면 남은 문제.
   * 점검 전 · 점검 실패 · 점검이 없던 서버면 없음
   */
  issues?: DesignIssue[] | null
  /** 자동 재수정으로 고친 문제 수 */
  autoFixed?: number
  createdAt: string
}

export type MockupSummary = {
  id: number
  title: string
  status: MockupStatus
  /** 마지막 버전 (0 = 아직 없음) */
  version: number
  specName: string | null
  createdAt: string
  updatedAt: string
}

export type MockupDetail = MockupSummary & { turns: MockupTurn[] }

/** POST /mockups/:id/turns */
export type AddMockupTurnInput = {
  request: string
  baseVersion: number
  target: MockupTarget | null
}

/** 창끼리 나누는 "지금 고른 영역" (POST /mockups/:id/selection) */
export type MockupSelection = { version: number; target: MockupTarget | null }
