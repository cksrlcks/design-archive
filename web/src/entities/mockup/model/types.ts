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
