/** Claude 답에서 HTML 문서만 꺼낸다 (코드펜스 · 앞뒤 설명 제거). 문서가 없으면 null */
export function extractHtml(text: string): string | null {
  const start = text.search(/<!doctype html|<html[\s>]/i)
  const end = text.toLowerCase().lastIndexOf("</html>")
  if (start === -1 || end < start) return null
  return text.slice(start, end + "</html>".length) + "\n"
}

/** 영역 고르기 스크립트를 </body> 앞(없으면 끝)에 넣는다 */
export function injectScript(html: string, script: string): string {
  const tag = `<script>${script}</script>`
  const i = html.toLowerCase().lastIndexOf("</body>")
  return i === -1 ? html + tag : html.slice(0, i) + tag + html.slice(i)
}
