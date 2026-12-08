import { chromium } from "playwright"

export type CaptureFn = (
  url: URL
) => Promise<{ png: Uint8Array; pageTitle: string }>

const VIEWPORT = { width: 1440, height: 900 }
const MAX_HEIGHT = 12000

export function validateCaptureUrl(input: string): URL | null {
  try {
    const url = new URL(input.trim())
    return url.protocol === "http:" || url.protocol === "https:" ? url : null
  } catch {
    return null
  }
}

// ponytail: 요청마다 브라우저 실행 — 느리면 브라우저 재사용
export const capturePage: CaptureFn = async (url) => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: VIEWPORT })
    await page.goto(url.href, { waitUntil: "load", timeout: 30_000 })
    await page.waitForTimeout(1000)
    const height = await page.evaluate(() => document.documentElement.scrollHeight)
    const png = await page.screenshot({
      fullPage: true,
      ...(height > MAX_HEIGHT && {
        clip: { x: 0, y: 0, width: VIEWPORT.width, height: MAX_HEIGHT },
      }),
    })
    return { png, pageTitle: (await page.title()).slice(0, 200) }
  } finally {
    await browser.close()
  }
}
