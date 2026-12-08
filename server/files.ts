import { mkdirSync, rmSync, writeFileSync } from "node:fs"
import { join, resolve, sep } from "node:path"

/** 이미지를 저장하고 dataDir 기준 상대경로(`images/<sourceId>/<name>`)를 돌려준다 */
export function saveImage(
  dataDir: string,
  sourceId: number,
  name: string,
  data: Uint8Array
): string {
  const dir = join(dataDir, "images", String(sourceId))
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, name), data)
  return `images/${sourceId}/${name}`
}

export function removeFile(dataDir: string, relPath: string): void {
  rmSync(join(dataDir, relPath), { force: true })
}

export function removeSourceDir(dataDir: string, sourceId: number): void {
  rmSync(join(dataDir, "images", String(sourceId)), {
    recursive: true,
    force: true,
  })
}

/** `images/` 밖으로 나가는 경로면 null */
export function resolveImagePath(dataDir: string, urlPath: string): string | null {
  const imagesDir = resolve(dataDir, "images")
  let decoded: string
  try {
    decoded = decodeURIComponent(urlPath)
  } catch {
    return null
  }
  const full = resolve(imagesDir, "." + sep + decoded)
  return full.startsWith(imagesDir + sep) ? full : null
}
