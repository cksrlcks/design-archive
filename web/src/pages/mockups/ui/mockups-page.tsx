import { useNavigate } from "react-router"

import { MockupCreateForm } from "@/features/mockup-create"
import { routes } from "@/shared/config/routes"
import { MockupList } from "@/widgets/mockup-list"

export function MockupsPage() {
  const navigate = useNavigate()
  return (
    <div className="flex flex-col gap-14">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 pt-[6vh] lg:pt-[10vh]">
        <h2 className="text-title-1-regular text-text-primary text-center font-serif text-balance">
          내 취향으로 어떤 화면을 만들까요?
        </h2>
        <MockupCreateForm
          onCreated={(id) => void navigate(routes.mockup(id))}
        />
      </div>
      <MockupList />
    </div>
  )
}
