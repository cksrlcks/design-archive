import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("..", import.meta.url))

export const config = {
  ROOT: root,
  DATA_DIR: process.env.DESIGN_ARCHIVE_DATA ?? `${root}data`,
  WEB_DIST: `${root}web/dist`,
  PORT: 4100,
  INTERVAL_MS: Number(process.env.ANALYSIS_INTERVAL_MIN ?? 30) * 60_000,
  MAX_UPLOAD_BYTES: 20 * 1024 * 1024,
}
