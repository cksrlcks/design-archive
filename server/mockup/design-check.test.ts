import { expect, test } from "vitest"

import { checkDesign } from "./design-check.ts"

const page = (css: string, body: string) => `<!doctype html><html lang="ko"><head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css">
<style>*{box-sizing:border-box;margin:0}body{font-family:Pretendard,sans-serif}${css}</style>
</head><body>${body}</body></html>`

// 글꼴은 CDN 에 닿아야 해서 오프라인이면 걸린다: 나머지 항목만 본다
const withoutFont = (issues: { code: string }[]) =>
  issues.filter((i) => i.code !== "font").map((i) => i.code)

test("flex 로 가운데 맞춘 버튼 · 두 줄 날짜 칸 · 1열로 접히는 그리드는 통과한다", async () => {
  const html = page(
    `.btn{display:inline-flex;align-items:center;justify-content:center;height:48px;padding:0 20px;background:#111;color:#fff;line-height:1}
     .day{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;width:56px;height:64px;background:#eee;font-size:13px;line-height:1}
     .day b{font-size:20px}
     .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;padding:0 20px}
     @media (max-width:640px){.grid{grid-template-columns:1fr}}`,
    `<a class="btn" href="#">예약하기</a>
     <div class="day">월<b>21</b></div>
     <div class="grid"><p>망원동 골목 끝 이층 창가 자리에서 커피를 내려요</p><p>매주 볶은 원두로 내리는 핸드드립 커피</p><p>여섯 테이블 작은 카페</p></div>`
  )
  expect(withoutFont(await checkDesign(html))).toEqual([])
}, 60_000)

test("넘침 · 위로 붙은 버튼 글자 · 깨진 이미지 · 모바일 끼임을 찾는다", async () => {
  const html = page(
    `.btn{display:inline-block;height:48px;padding:4px 20px 0;background:#111;color:#fff}
     .wide{width:1600px;height:10px}
     .grid{display:grid;grid-template-columns:repeat(4,1fr)}`,
    `<a class="btn" href="#">예약하기</a><div class="wide"></div>
     <img src="https://example.com/x.jpg" alt="">
     <div class="grid"><p>망원동 골목 끝 이층 창가 자리에서 커피를 내려요</p><p>a</p><p>b</p><p>c</p></div>`
  )
  const codes = withoutFont(await checkDesign(html))
  expect(codes).toEqual(
    expect.arrayContaining(["overflow", "text-center", "image", "squeezed"])
  )
}, 60_000)

test("바깥 규칙에 밀려 버튼 안 글자가 내려간 것을 찾는다", async () => {
  const html = page(
    `.btn{display:flex;align-items:center;gap:6px;height:48px;padding:0 20px;border:1px solid #ddd;background:#fff}
     .contact span{display:block;margin-top:8px}`,
    `<div class="contact"><span>02-334-1523</span><button class="btn"><svg width="18" height="18"></svg><span>복사하기</span></button></div>`
  )
  expect(withoutFont(await checkDesign(html))).toEqual(["text-center"])
}, 60_000)

test("본문 글꼴에 Pretendard 가 없으면 알린다", async () => {
  const html = `<!doctype html><html><body style="font-family:serif"><p>안녕</p></body></html>`
  const issues = await checkDesign(html)
  expect(issues.map((i) => i.code)).toEqual(["font"])
  expect(issues[0]!.message).toContain("Pretendard 가 없어요")
}, 60_000)
