import { expect, test } from "vitest"

import { extractHtml, injectScript } from "./extract-html.ts"

const doc = "<!DOCTYPE html>\n<html><body><p>안녕</p></body></html>"

test("코드펜스와 앞뒤 설명을 걷어낸다", () => {
  expect(extractHtml(`시안이에요.\n\`\`\`html\n${doc}\n\`\`\`\n끝.`)).toBe(
    doc + "\n"
  )
})

test("doctype 없이 <html> 로 시작해도 꺼낸다", () => {
  expect(extractHtml('<html lang="ko"><body></body></html>')).toBe(
    '<html lang="ko"><body></body></html>\n'
  )
})

test("HTML 문서가 없으면 null", () => {
  expect(extractHtml("죄송해요, 만들 수 없어요")).toBeNull()
  expect(extractHtml("<!doctype html><html><body>")).toBeNull()
})

test("스크립트는 마지막 </body> 앞에, 없으면 끝에 넣는다", () => {
  expect(injectScript(doc, "x()")).toBe(
    "<!DOCTYPE html>\n<html><body><p>안녕</p><script>x()</script></body></html>"
  )
  expect(injectScript("<p>a</p>", "x()")).toBe("<p>a</p><script>x()</script>")
})
