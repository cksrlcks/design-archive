import { existsSync, mkdirSync, readFileSync } from "node:fs"
import { serve } from "@hono/node-server"
import { serveStatic } from "@hono/node-server/serve-static"

import { runClaude } from "./analysis/claude-runner.ts"
import { createAnalysisRunner } from "./analysis/run-analysis.ts"
import { rebuildTaste } from "./analysis/taste.ts"
import { createApp } from "./app.ts"
import { capturePage } from "./capture.ts"
import { config } from "./config.ts"
import { openDb } from "./db.ts"
import { createMockupEvents } from "./mockup/mockup-events.ts"
import { resetStuckMockups } from "./mockup/mockup-repo.ts"
import { checkDesign } from "./mockup/design-check.ts"
import { createMockupRunner } from "./mockup/mockup-runner.ts"
import { resetStuck } from "./repo.ts"

mkdirSync(config.DATA_DIR, { recursive: true })
const db = openDb(`${config.DATA_DIR}/archive.db`)
const dataDir = config.DATA_DIR

// 분석 도중 앱이 꺼졌던 항목을 대기 상태로 되돌린다
resetStuck(db)
resetStuckMockups(db)

const analysis = createAnalysisRunner({
  db,
  dataDir,
  runClaude,
  rebuildTaste: () => rebuildTaste({ db, dataDir, runClaude }),
  intervalMs: config.INTERVAL_MS,
})
analysis.start()

const mockupEvents = createMockupEvents()
const mockups = createMockupRunner({
  db,
  dataDir,
  runClaude,
  events: mockupEvents,
  checkDesign,
})
const app = createApp({ db, dataDir, capture: capturePage, analysis, mockups, mockupEvents })

if (existsSync(config.WEB_DIST)) {
  app.use("/*", serveStatic({ root: config.WEB_DIST }))
  app.get("*", (c) => {
    const path = c.req.path
    if (path.startsWith("/api") || path.startsWith("/images")) return c.notFound()
    // 매번 읽는다: 서버를 띄운 채 다시 빌드해도 새 파일 이름을 가리키게
    return c.html(readFileSync(`${config.WEB_DIST}/index.html`, "utf8"))
  })
}

serve({ fetch: app.fetch, port: config.PORT, hostname: "127.0.0.1" }, (info) => {
  console.log(`Design Archive: http://127.0.0.1:${info.port}`)
})
