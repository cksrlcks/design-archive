import { existsSync, mkdirSync, readFileSync } from "node:fs"
import { serve } from "@hono/node-server"
import { serveStatic } from "@hono/node-server/serve-static"

import { createApp } from "./app.ts"
import { capturePage } from "./capture.ts"
import { config } from "./config.ts"
import { openDb } from "./db.ts"

mkdirSync(config.DATA_DIR, { recursive: true })
const app = createApp({ db: openDb(`${config.DATA_DIR}/archive.db`), dataDir: config.DATA_DIR, capture: capturePage })

if (existsSync(config.WEB_DIST)) {
  const indexHtml = readFileSync(`${config.WEB_DIST}/index.html`, "utf8")
  app.use("/*", serveStatic({ root: config.WEB_DIST }))
  app.get("*", (c) => {
    const path = c.req.path
    if (path.startsWith("/api") || path.startsWith("/images")) return c.notFound()
    return c.html(indexHtml)
  })
}

serve({ fetch: app.fetch, port: config.PORT, hostname: "127.0.0.1" }, (info) => {
  console.log(`Design Archive: http://127.0.0.1:${info.port}`)
})
