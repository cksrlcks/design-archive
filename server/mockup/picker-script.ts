/**
 * 미리보기 iframe 안에 넣는 영역 고르기 스크립트.
 * 부모가 {type:"da-pick", on} 을 보내면 켜지고, 클릭한 요소를 {type:"da-picked", ...} 로 알린다.
 * {type:"da-clear"} 는 고른 표시를 지우고, {type:"da-show", selector} 는 다른 창에서 고른 요소를 표시한다. iframe 은 sandbox(별도 출처)라 메시지로만 오간다.
 */
export const PICKER_SCRIPT = `(() => {
  let on = false
  const mk = (color, fill) => {
    const b = document.createElement("div")
    b.setAttribute("data-da-picker", "")
    b.style.cssText = "position:absolute;pointer-events:none;z-index:2147483647;display:none;border-radius:3px;box-sizing:border-box;outline:2px solid " + color + ";background:" + fill
    document.documentElement.appendChild(b)
    return b
  }
  const hover = mk("#d97757", "rgba(217,119,87,.10)")
  const picked = mk("#c15f3c", "rgba(193,95,60,.16)")
  let pickedEl = null
  const place = (box, el) => {
    if (!el) return (box.style.display = "none")
    const r = el.getBoundingClientRect()
    Object.assign(box.style, { display: "block", left: r.left + scrollX + "px", top: r.top + scrollY + "px", width: r.width + "px", height: r.height + "px" })
  }
  const selectorOf = (el) => {
    const parts = []
    while (el && el.nodeType === 1 && el !== document.documentElement) {
      let s = el.tagName.toLowerCase()
      if (el.id) { parts.unshift(s + "#" + CSS.escape(el.id)); break }
      s += [...el.classList].slice(0, 2).map((c) => "." + CSS.escape(c)).join("")
      const p = el.parentElement
      if (p) {
        const same = [...p.children].filter((c) => c.tagName === el.tagName)
        if (same.length > 1) s += ":nth-of-type(" + (same.indexOf(el) + 1) + ")"
      }
      parts.unshift(s)
      el = p
    }
    return parts.join(" > ")
  }
  addEventListener("message", (e) => {
    if (e.source !== parent || !e.data) return
    if (e.data.type === "da-pick") {
      on = !!e.data.on
      document.documentElement.style.cursor = on ? "crosshair" : ""
      if (!on) place(hover, null)
    }
    if (e.data.type === "da-clear") { pickedEl = null; place(picked, null) }
    if (e.data.type === "da-show" && typeof e.data.selector === "string") {
      try { pickedEl = document.querySelector(e.data.selector) } catch { pickedEl = null }
      place(picked, pickedEl)
      if (pickedEl) pickedEl.scrollIntoView({ block: "nearest", behavior: "smooth" })
    }
  })
  addEventListener("mouseover", (e) => { if (on && e.target instanceof Element) place(hover, e.target) }, true)
  addEventListener("click", (e) => {
    if (!on || !(e.target instanceof Element)) return
    e.preventDefault()
    e.stopPropagation()
    const el = e.target
    pickedEl = el
    place(picked, el)
    place(hover, null)
    const text = (el.textContent || "").trim().replace(/\\s+/g, " ")
    parent.postMessage({ type: "da-picked", selector: selectorOf(el), html: el.outerHTML.slice(0, 2000), label: el.tagName.toLowerCase() + (text ? " · " + text.slice(0, 40) : "") }, "*")
  }, true)
  addEventListener("resize", () => place(picked, pickedEl))
})()`
