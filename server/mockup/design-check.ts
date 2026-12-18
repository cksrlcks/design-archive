import { chromium, type Page } from "playwright"

import type { DesignIssue } from "../../common/design-check.ts"

export type { DesignIssue }

export type CheckDesign = (html: string) => Promise<DesignIssue[]>

const PAGE_URL = "https://mockup.check/"
const ALLOWED_HOSTS = new Set(["cdn.jsdelivr.net"]) // Pretendard CDN
const DESKTOP = 1440
const WIDTHS = [DESKTOP, 390]
const MAX_ISSUES = 12

type Found = Omit<DesignIssue, "width">

/** 브라우저 안에서 돈다: 바깥 변수 · import 를 쓰지 않는다 */
function inspect(mobile: boolean): Found[] {
  const out: Found[] = []
  const vw = document.documentElement.clientWidth
  const label = (el: Element) => {
    const cls =
      typeof el.className === "string" && el.className.trim()
        ? "." + el.className.trim().split(/\s+/)[0]
        : ""
    const text = (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 24)
    return `${el.tagName.toLowerCase()}${cls}${text ? ` "${text}"` : ""}`
  }
  const visible = (el: Element) => {
    const r = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    return r.width > 0 && r.height > 0 && cs.visibility !== "hidden"
  }
  const all = [...document.body.querySelectorAll("*")].filter(
    (el) => !["SCRIPT", "STYLE", "SVG"].includes(el.tagName.toUpperCase()) &&
      !el.closest("svg")
  )

  // 1. 가로 넘침: 문서가 화면보다 넓으면, 넘친 요소 중 가장 바깥 것을 짚는다
  if (document.documentElement.scrollWidth > vw + 1) {
    const over = all.filter((el) => {
      if (!visible(el) || getComputedStyle(el).position === "fixed") return false
      const r = el.getBoundingClientRect()
      return r.right > vw + 1 || r.left < -1
    })
    const outer = over.filter((el) => !over.includes(el.parentElement!))
    for (const el of outer.slice(0, 3))
      out.push({
        code: "overflow",
        message: `화면 밖으로 ${Math.round(el.getBoundingClientRect().right - vw)}px 넘쳐 가로 스크롤이 생겨요`,
        where: label(el),
      })
  }

  // 2. 버튼 · 뱃지 · 칩: 배경이나 테두리가 있는 작은 한 줄 박스의 글자 위아래 여백 차
  for (const el of all) {
    const r = el.getBoundingClientRect()
    if (!visible(el) || r.height > 72 || r.width > 480) continue
    const cs = getComputedStyle(el)
    const boxed =
      !/,\s*0\)$/.test(cs.backgroundColor) || cs.backgroundImage !== "none"
    const bordered = parseFloat(cs.borderTopWidth) > 0 && parseFloat(cs.borderBottomWidth) > 0
    if (!boxed && !bordered) continue
    // 박스 안의 글 전체 (자식 요소 글 포함: "월<b>21</b>" 같은 두 줄 칸은 아래에서 건너뛴다)
    const texts: Node[] = []
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    while (walker.nextNode())
      if (walker.currentNode.textContent!.trim()) texts.push(walker.currentNode)
    if (texts.length === 0) continue
    const range = document.createRange()
    let top = Infinity
    let bottom = -Infinity
    for (const t of texts) {
      range.selectNodeContents(t)
      const tr = range.getBoundingClientRect()
      top = Math.min(top, tr.top)
      bottom = Math.max(bottom, tr.bottom)
    }
    const fontSize = parseFloat(cs.fontSize)
    if (bottom - top > fontSize * 1.8) continue // 여러 줄
    const gapTop = top - (r.top + parseFloat(cs.borderTopWidth))
    const gapBottom = r.bottom - parseFloat(cs.borderBottomWidth) - bottom
    const diff = Math.round(Math.abs(gapTop - gapBottom))
    if (diff > 2)
      out.push({
        code: "text-center",
        message: `글자가 세로 정중앙이 아니에요 (위 ${Math.round(gapTop)}px · 아래 ${Math.round(gapBottom)}px)`,
        where: label(el),
      })
  }

  // 3. 깨진 이미지
  for (const img of document.images)
    if (img.getAttribute("src") && img.complete && img.naturalWidth === 0)
      out.push({ code: "image", message: "이미지를 불러오지 못했어요", where: label(img) })

  // 4. 모바일: 긴 글이 좁은 칸에 끼어 있으면 1열로 정리되지 않은 것
  if (mobile)
    for (const el of document.body.querySelectorAll("p,h1,h2,h3,h4,h5,h6,li,dd,td")) {
      const text = (el.textContent ?? "").trim()
      if (!visible(el) || text.length < 16) continue
      const w = el.getBoundingClientRect().width
      if (w < 100)
        out.push({
          code: "squeezed",
          message: `긴 글이 ${Math.round(w)}px 폭에 끼어 있어요. 모바일에서 1열로 풀어 주세요`,
          where: label(el),
        })
    }
  return out
}

/** Pretendard 가 본문 글꼴이고 실제로 불러와졌는지 */
function fontState(): "ok" | "missing" | "fallback" {
  if (!/pretendard/i.test(getComputedStyle(document.body).fontFamily)) return "missing"
  for (const f of document.fonts)
    if (/pretendard/i.test(f.family) && f.status === "loaded") return "ok"
  return "fallback"
}

async function measure(page: Page): Promise<DesignIssue[]> {
  const issues: DesignIssue[] = []
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 })
    await page.waitForTimeout(150)
    const found = await page.evaluate(inspect, width < 768)
    issues.push(...found.map((f) => ({ ...f, width })))
  }
  const font = await page.evaluate(fontState)
  if (font !== "ok")
    issues.push({
      code: "font",
      width: DESKTOP,
      message:
        font === "missing"
          ? "본문 글꼴(body font-family)에 Pretendard 가 없어요"
          : "Pretendard 를 불러오지 못해 시스템 글꼴로 보여요",
    })
  // 같은 요소 · 같은 문제가 두 너비에서 겹치면 하나만
  const seen = new Set<string>()
  return issues
    .filter((i) => {
      const key = `${i.code}|${i.where}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .slice(0, MAX_ISSUES)
}

// ponytail: 점검마다 브라우저 실행 (1초 남짓) — 시안 생성이 분 단위라 재사용할 이유가 없다
export const checkDesign: CheckDesign = async (html) => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    // 생성 HTML 은 믿을 수 없다: 앱 미리보기와 같은 sandbox 로 띄우고, 글꼴 CDN 말고는 막는다
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url())
      if (url.href === PAGE_URL)
        return route.fulfill({
          contentType: "text/html; charset=utf-8",
          headers: { "Content-Security-Policy": "sandbox allow-scripts" },
          body: html,
        })
      return ALLOWED_HOSTS.has(url.hostname) ? route.continue() : route.abort()
    })
    await page.setViewportSize({ width: DESKTOP, height: 900 })
    await page.goto(PAGE_URL, { waitUntil: "load", timeout: 20_000 })
    await page.evaluate(() => document.fonts.ready.then(() => undefined))
    return await measure(page)
  } finally {
    await browser.close()
  }
}
