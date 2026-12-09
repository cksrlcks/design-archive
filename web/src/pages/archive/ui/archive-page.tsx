import { ItemGallery } from "@/widgets/item-gallery"

export function ArchivePage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-serif text-title-1-regular text-text-primary">둘러보기</h1>
      <ItemGallery />
    </div>
  )
}
