import { useState } from "react"
import { Link } from "react-router"

import { CropSelect } from "@/features/crop-select"
import { SourceInput, type CreatedSource } from "@/features/source-create"
import { routes } from "@/shared/config/routes"

export function CapturePage() {
  const [source, setSource] = useState<CreatedSource | null>(null)
  const [savedOnce, setSavedOnce] = useState(false)

  if (source)
    return (
      <div className="flex flex-col gap-5">
        <h2 className="text-headline-regular text-text-primary">마음에 드는 부분을 드래그해서 골라 주세요</h2>
        <CropSelect
          key={source.sourceId}
          source={source}
          onSaved={() => {
            setSource(null)
            setSavedOnce(true)
          }}
          onCancel={() => setSource(null)}
        />
      </div>
    )

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 pt-[10vh] lg:pt-[18vh]">
      <h2 className="text-center font-serif text-title-1-regular text-balance text-text-primary">
        오늘은 어떤 화면이 마음에 들었나요?
      </h2>
      <SourceInput onCreated={setSource} />
      {savedOnce && (
        <p className="text-center text-body-regular text-text-secondary">
          저장했어요.{" "}
          <Link to={routes.archive} className="text-text-primary underline underline-offset-4">
            둘러보기
          </Link>
          에서 볼 수 있어요. 다음 분석 때 Claude가 정리해요.
        </p>
      )}
    </div>
  )
}
