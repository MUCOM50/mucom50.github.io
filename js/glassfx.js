// 🫧 «زجاج» — العدسة: الضو ينكسر عند حواف الأشياء العايمة (الشريط السفلي، الرسائل) مثل زجاج سميك.
// خريطة إزاحة ترسم بحجم العنصر ← فلتر SVG بـ backdrop-filter. كروم/أندرويد بس (سفاري ما يدعم url() هنا ← يبقى الضباب والحواف من glass.css).
// صفر قراءات. تلفون ضعيف = data-gl="lite" (بلا ضباب ولا عدسة) — ينقاس بأول تمريرة، وينحفظ بالتلفون.
const D = document, H = D.documentElement, LITE = "mucom50.glass.lite";
const on = () => H.getAttribute("data-skin") === "glass";
const CR = !!(navigator.userAgentData && navigator.userAgentData.brands || []).some?.((b) => /Chromium/.test(b.brand));
const SEL = ".tabs, .pa-tabs, .hlp-pop, #toast";
let svg = null, ro = null, mo = null, n = 0;
const DONE = new WeakMap();

// خريطة الإزاحة: بالنص رمادي (ماكو إزاحة)، وعند الحافة تدفع لجوّا بقوّة تزيد كل ما قربنا من الحافة (سطح محدّب)
function map(w, h, r, b) {
  const c = D.createElement("canvas"), s = .5; c.width = Math.max(1, w * s | 0); c.height = Math.max(1, h * s | 0);
  const x = c.getContext("2d"), I = x.createImageData(c.width, c.height), A = I.data; r = Math.min(r, w / 2, h / 2);
  for (let j = 0, k = 0; j < c.height; j++) for (let i = 0; i < c.width; i++, k += 4) {
    const px = (i + .5) / s - w / 2, py = (j + .5) / s - h / 2, qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r);
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0), l = Math.hypot(ox, oy), d = r - (l + Math.min(Math.max(qx, qy), 0));   // بعد النقطة عن الحافة
    let nx = 0, ny = 0; if (l > 0) { nx = ox / l * Math.sign(px); ny = oy / l * Math.sign(py); } else if (qx > qy) nx = Math.sign(px); else ny = Math.sign(py);
    const t = Math.min(1, Math.max(0, 1 - d / b)), f = 1 - Math.sqrt(1 - t * t);
    A[k] = 128 - nx * f * 127; A[k + 1] = 128 - ny * f * 127; A[k + 2] = 128; A[k + 3] = 255;
  }
  x.putImageData(I, 0, 0); return c.toDataURL();
}
function lens(el) {
  const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight); if (w < 20 || h < 20 || w > 900 || h > 420) return;
  const k = `${w}x${h}`; if (DONE.get(el)?.k === k) return;
  DONE.get(el)?.f.remove();
  const id = `gl${++n}`, r = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, b = Math.min(26, h * .42);
  const f = D.createElementNS("http://www.w3.org/2000/svg", "filter");
  for (const [a, v] of Object.entries({ id, filterUnits: "userSpaceOnUse", primitiveUnits: "userSpaceOnUse", x: 0, y: 0, width: w, height: h, "color-interpolation-filters": "sRGB" })) f.setAttribute(a, v);
  f.innerHTML = `<feImage href="${map(w, h, r, b)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/><feGaussianBlur in="SourceGraphic" stdDeviation="${el.matches(".tabs, .pa-tabs") ? 5 : 9}" result="s"/><feDisplacementMap in="s" in2="m" scale="${Math.round(b * 2.6)}" xChannelSelector="R" yChannelSelector="G"/>`;
  svg.appendChild(f); DONE.set(el, { k, f });
  el.style.backdropFilter = `url(#${id}) saturate(1.7) brightness(1.04)`;
}
function scan() { if (on() && H.dataset.gl !== "lite" && !D.body.classList.contains("side")) D.querySelectorAll(SEL).forEach((el) => { lens(el); ro?.observe(el); }); }
function clear() { ro?.disconnect(); mo?.disconnect(); ro = mo = null; D.querySelectorAll(SEL).forEach((el) => { el.style.backdropFilter = ""; DONE.delete(el); }); svg?.remove(); svg = null; }

// تلفون ثقيل: أول تمريرة حقيقية — إذا نص الإطارات أبطأ من 30 بالثانية نخفف وحدنا
function watch() {
  let v = null; try { v = localStorage.getItem(LITE); } catch {}
  if (v !== null) { if (v === "1") H.dataset.gl = "lite"; return; }
  const go = () => {
    const T = []; let last = 0, end = performance.now() + 1500;
    const tick = (t) => { if (last) T.push(t - last); last = t; if (t < end && !D.hidden) return requestAnimationFrame(tick);
      if (T.length < 12 || D.hidden) return addEventListener("scroll", go, { once: true, passive: true });
      const slow = T.sort((a, b) => a - b)[T.length >> 1] > 33; try { localStorage.setItem(LITE, slow ? "1" : "0"); } catch {} if (slow) { H.dataset.gl = "lite"; clear(); } };
    requestAnimationFrame(tick);
  };
  addEventListener("scroll", go, { once: true, passive: true });
}
export function start() {
  if (!on()) return; watch(); if (!CR || H.dataset.gl === "lite" || svg) return;
  svg = D.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("aria-hidden", "true"); svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden"; D.body.appendChild(svg);
  ro = new ResizeObserver((L) => L.forEach((e) => lens(e.target)));
  let q = 0; mo = new MutationObserver(() => { if (!q) q = requestAnimationFrame(() => { q = 0; scan(); }); }); mo.observe(D.body, { childList: true });
  scan();
}
export function stop() { clear(); delete H.dataset.gl; }
