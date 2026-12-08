const ACCEPTED = ["image/png", "image/jpeg", "image/webp"]

/** 서버가 받는 이미지(png·jpg·webp) 중 첫 번째 파일 */
export function pickImageFile(files: ArrayLike<File>): File | null {
  return Array.from(files).find((f) => ACCEPTED.includes(f.type)) ?? null
}
