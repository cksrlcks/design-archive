import { useParams, useSearchParams } from "react-router"

import { NotFound } from "@/shared/ui/not-found/not-found"
import { MockupWorkspace } from "@/widgets/mockup-workspace"

/** 새 창으로 크게 보기: 사이드바 없이 미리보기 + 수정 입력 */
export function MockupWindowRoute() {
  const { mockupId } = useParams()
  // ?v= 는 처음 보여 줄 버전만 정한다 (그 뒤로는 창 안 상태). nuqs 어댑터가 없는 단독 라우트라 직접 읽는다
  const [params] = useSearchParams()
  const id = Number(mockupId)
  if (!Number.isInteger(id) || id <= 0) return <NotFound />
  const v = Number(params.get("v"))
  return <MockupWorkspace key={id} mockupId={id} variant="window" initialVersion={Number.isInteger(v) && v > 0 ? v : undefined} />
}
