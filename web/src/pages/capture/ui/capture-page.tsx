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
      <div className="flex flex-col gap-6">
        <h1 className="font-serif text-title-1-regular text-text-primary">
          마음에 드는 부분을 골라 주세요
        </h1>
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
    <div className="mx-auto flex max-w-2xl flex-col gap-8 pt-[8vh] lg:pt-[14vh]">
      <h1 className="text-center font-serif text-title-1-regular text-balance text-text-primary sm:text-display-4-regular">
        오늘은 어떤 화면이 마음에 들었나요?
      </h1>
      <SourceInput onCreated={setSource} />
      <p className="text-center text-body-regular text-text-tertiary">
        {savedOnce ? (
          <>
            저장했어요.{" "}
            <Link to={routes.archive} className="text-accent-600 underline underline-offset-4">
              둘러보기
            </Link>
            에서 모아 둔 것을 볼 수 있어요.
          </>
        ) : (
          "고른 부분은 30분마다, 또는 [지금 분석]을 누르면 Claude가 분석해 취향으로 정리해요."
        )}
      </p>
    </div>
  )
}
