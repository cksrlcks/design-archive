import { useState } from "react"
import { Link } from "react-router"

import { CropSelect } from "@/features/crop-select"
import { SourceInput, type CreatedSource } from "@/features/source-create"
import { routes } from "@/shared/config/routes"

export function CapturePage() {
  const [source, setSource] = useState<CreatedSource | null>(null)
  const [savedOnce, setSavedOnce] = useState(false)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-title-1-semibold text-text-primary">수집</h1>
          <p className="text-body-regular text-text-secondary">
            {source
              ? "마음에 드는 부분을 드래그해서 고르고 저장하세요."
              : "웹서핑하다 마음에 든 화면을 넣어 주세요."}
          </p>
        </div>
        {savedOnce && !source && (
          <Link to={routes.archive} className="text-body-medium text-accent-600 underline">
            둘러보기로 가기
          </Link>
        )}
      </div>
      {source ? (
        <CropSelect
          key={source.sourceId}
          source={source}
          onSaved={() => {
            setSource(null)
            setSavedOnce(true)
          }}
          onCancel={() => setSource(null)}
        />
      ) : (
        <SourceInput onCreated={setSource} />
      )}
    </div>
  )
}
