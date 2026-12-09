import { ItemGallery } from "@/widgets/item-gallery"

export function ArchivePage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-title-1-semibold text-text-primary">둘러보기</h1>
      <ItemGallery />
    </div>
  )
}
