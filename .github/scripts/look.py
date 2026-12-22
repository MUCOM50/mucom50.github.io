#!/usr/bin/env python3
# 👁️ فحص الوضوح واللمس لكل شاشات المنصة (23/12 — بعد «تصرف انت»): يركب على رحلات trial.py، فكل لقطة p.shot بأي رحلة تنفحص وحدها —
#   ميزة جديدة برحلتها ولقطتها = تنفحص بلا كود زايد. يقيس من الصورة نفسها: تباين الكلام (4.5:1، والجبير 3:1)، الأيقونات (3:1)،
#   الخط الأصغر من 10.5px، الأزرار الأصعب من 24px، الكلام المقصوص، والصفحة اللي تطلع برّا العرض، والأزرار بلا اسم.
#   مو جزء من النشر (sitecheck.py 3د يحسب الألوان الأساس بثانية) — أداة قبل الـ push للشاشة اللي تغيّرت:
#   python3 .github/scripts/look.py --only pxth,pxmq [--skin gold|norvixo|babylon] [--dark] [--w 360]     (بلا --only = كل الشاشات، ~8 دقايق لكل شكل)
#   --w 360 = أصغر تلفون منتشر (أغلب الأندرويد 360px) — زر برّا الشاشة ما يبين بـ390
#   بالأشكال غير الذهبي بعض الرحلات تفشل لأن الشكل مفروض من برّا (bank بـ NORVIXO، xmas، babylon…) — المهم القياس.
import argparse, base64, io, os, re, sys
ap = argparse.ArgumentParser(); ap.add_argument("--only", default=""); ap.add_argument("--skin", default="gold"); ap.add_argument("--dark", action="store_true"); ap.add_argument("--w", type=int, default=0); a = ap.parse_args()
sys.argv = ["trial.py"] + (["--only", a.only] if a.only else [])
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import trial as T
if a.w: T.W = a.w
try:
    import numpy as np
    from PIL import Image
except ImportError: sys.exit("يحتاج: pip install numpy pillow")
COL = r"""(() => {
  const L = /[\p{L}\p{N}]/u, out = [], seen = new Set(), W = innerWidth, H = innerHeight;
  const sig = (e) => { const c = (x) => x.tagName.toLowerCase() + (x.id ? '#' + x.id : '') + (typeof x.className === 'string' && x.className.trim() ? '.' + x.className.trim().split(/\s+/).filter((k) => !/^(on|ok|sel|open|rv)$/.test(k)).slice(0, 3).join('.') : '');
    let s = c(e), p = e.parentElement; for (let i = 0; p && i < 6 && !/[.#]/.test(s.split(' > ')[0]); i++, p = p.parentElement) s = c(p) + ' > ' + s; 
    p = e.parentElement; let up = ''; for (; p; p = p.parentElement) if (p.id && p.id !== 'view') { up = '#' + p.id + ' '; break; } return (up + s).slice(0, 170); };
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (tw.nextNode()) { const n = tw.currentNode, t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (!t || !L.test(t)) continue;
    const e = n.parentElement; if (!e || /^(SCRIPT|STYLE|NOSCRIPT|OPTION|TITLE|TEXTAREA)$/.test(e.tagName) || e.closest('svg')) continue;
    const g = document.createRange(); g.selectNodeContents(n); let q = null;
    for (const r of g.getClientRects()) if (r.width > 3 && r.height > 3 && r.top >= 0 && r.bottom <= H && r.left >= -1 && r.right <= W + 1) { q = r; break; }
    if (!q) continue;
    const hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); if (!hit || !(hit === e || e.contains(hit) || hit.contains(e))) continue;
    let op = 1, vis = true; for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.visibility === 'hidden' || s.display === 'none') { vis = false; break; } op *= +s.opacity; }
    if (!vis || op < .05) continue;
    const s = getComputedStyle(e), fill = s.webkitTextFillColor;
    out.push({ s: sig(e), t: t.slice(0, 60), c: fill && fill !== s.color ? fill : s.color, op, fs: parseFloat(s.fontSize), fw: +s.fontWeight || 400, r: [q.left, q.top, q.width, q.height], dis: !!e.closest('[disabled], [aria-disabled="true"]'), ah: !!e.closest('[aria-hidden="true"]'), clip: s.webkitBackgroundClip === 'text' || s.backgroundClip === 'text' }); }
  const tap = [], nm = [];
  for (const e of document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=tab], summary, [data-go]')) {
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.top < 0 || r.bottom > H || r.left < -1 || r.right > W + 1 || e.disabled) continue;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2, h = document.elementFromPoint(cx, cy); if (!h || !(h === e || e.contains(h) || h.contains(e))) continue;
    if (getComputedStyle(e).display === 'inline' && e.tagName === 'A' && e.parentElement && e.parentElement.textContent.trim().length > e.textContent.trim().length + 12) continue;
    const own = (x, y) => { const k = document.elementFromPoint(x, y); return k && (k === e || e.contains(k)); };
    const reach = (dx, dy) => { let d = 0; for (let i = 1; i <= 24; i++) { if (own(cx + dx * i, cy + dy * i)) d = i; else break; } return d; };
    const w = reach(1, 0) + reach(-1, 0), hh = reach(0, 1) + reach(0, -1);
    if (Math.min(w, hh) < 38) tap.push({ s: sig(e), t: (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 40), w: Math.round(Math.max(w, 0)), h: Math.round(hh), rw: Math.round(r.width), rh: Math.round(r.height) });
    if (!L.test(e.innerText || '') && !e.getAttribute('aria-label') && !e.getAttribute('title') && !e.getAttribute('aria-labelledby') && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName) && !e.querySelector('img[alt]:not([alt=""]), svg title')) nm.push({ s: sig(e), t: (e.innerText || '').trim().slice(0, 20) });
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName) && !e.getAttribute('aria-label') && !e.getAttribute('title') && !e.getAttribute('placeholder') && !(e.labels && e.labels.length)) nm.push({ s: sig(e), t: e.type || e.tagName }); }
  const cut = [];
  for (const e of document.querySelectorAll('body *')) { const s = getComputedStyle(e); if (!/hidden|clip/.test(s.overflowX + s.overflowY) || !e.childNodes.length) continue; const r = e.getBoundingClientRect();
    if (r.width < 8 || r.height < 8 || r.top < 0 || r.bottom > H) continue; if (![...e.childNodes].some((n) => n.nodeType === 3 && L.test(n.nodeValue))) continue;
    const dx = e.scrollWidth - e.clientWidth, dy = e.scrollHeight - e.clientHeight; if ((dx > 1 && s.textOverflow !== 'ellipsis') || (dy > 3 && s.webkitLineClamp === 'none')) cut.push({ s: sig(e), t: e.innerText.trim().slice(0, 50), dx, dy }); }
  const ico = [];
  for (const v of document.querySelectorAll('button svg, a svg, button img, a img, [role=button] svg, [role=button] img')) { const r = v.getBoundingClientRect(); if (r.width < 9 || r.height < 9 || r.top < 0 || r.bottom > H || r.left < -1 || r.right > W + 1) continue;
    const e = v.closest('button, a, [role=button]'), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!h || !(e === h || e.contains(h)) || e.disabled) continue;
    let op = 1; for (let x = v; x; x = x.parentElement) op *= +getComputedStyle(x).opacity; if (op < .05) continue; const er = e.getBoundingClientRect();
    ico.push({ s: sig(e), t: (e.getAttribute('aria-label') || e.innerText || '').trim().slice(0, 40), lbl: L.test(e.innerText || ''), r: [r.left, r.top, r.width, r.height], k: v.tagName.toLowerCase() }); }
  const off = [];   // زر طالع برّا الشاشة (مو داخل شريط يتمرّر بالعرض)
  for (const e of document.querySelectorAll('button, a[href], input, select, [role=button]')) { const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > H || (r.left > -3 && r.right < W + 3)) continue;
    let sc = false, vis = true; for (let x = e; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) { vis = false; break; } if (x !== e && /auto|scroll/.test(s.overflowX) && x.scrollWidth > x.clientWidth + 4) sc = true; if (/matrix/.test(s.transform) && x !== e) sc = true; }
    if (vis && !sc) off.push({ s: sig(e), t: (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 30), l: Math.round(r.left), rr: Math.round(r.right), W }); }
  return { out, tap, nm, cut, ico, off };
})()"""
HIDE = "(() => { const s = document.createElement('style'); s.id = '__auh'; s.textContent = '*,*::before,*::after{transition:none!important;animation-play-state:paused!important} *{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important} *::placeholder{color:transparent!important}'; document.head.append(s); return 1; })()"
SHOW = "(() => { const s = document.getElementById('__auh'); if (s) s.remove(); return 1; })()"
# الرسائل العايمة فوق الشاشة ما تنقاس
QT = "(() => { const s = document.createElement('style'); s.id = '__qt'; s.textContent = '#toast,.hlp-pop,#fs-pill{display:none!important}'; document.head.append(s); return 1; })()"
UQ = "(() => { const s = document.getElementById('__qt'); if (s) s.remove(); return 1; })()"
def rgba(c):
    v = [float(x) for x in re.findall(r"[\d.]+", c or "")]
    if (c or "").startswith("color(srgb"): v = [x * 255 for x in v[:3]] + v[3:]
    return (*v[:3], v[3] if len(v) > 3 else 1.0) if len(v) >= 3 else (0, 0, 0, 1)
def lum(c):
    x = np.asarray(c, dtype=np.float64) / 255.0; x = np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
    return x[..., 0] * .2126 + x[..., 1] * .7152 + x[..., 2] * .0722
R, SHOTS = {}, [0]
def add(kind, key, val, line, at):   # نفس العنصر بكم شاشة = سطر واحد بأسوأ قيمة
    x = R.setdefault((kind, key), [val, line, []])
    if val < x[0]: x[0], x[1] = val, line
    if at not in x[2] and len(x[2]) < 4: x[2].append(at)
def snap(p): return np.asarray(Image.open(io.BytesIO(base64.b64decode(p.B.cdp.call("Page.captureScreenshot", {"format": "png"}, p.sid)["data"]))).convert("RGB"))
def look(p, name):
    try:
        p.pump(0.45); o = p.overflow(); SHOTS[0] += 1
        if o and o > 1: add("برّا العرض", name, -o, f"{o}px — {p.culprits()}", name)
        p.js(QT); g = p.js(COL); im0 = snap(p) if g["ico"] else None; p.js(HIDE); p.pump(0.06); im = snap(p); p.js(SHOW); g2 = p.js(COL); p.js(UQ); k = im.shape[1] / p.js("innerWidth")
        key = lambda x: (x["s"], x.get("t"), tuple(round(v) for v in x["r"]), round(x.get("op", 1), 2)); same = {key(x) for x in g2["out"] + g2["ico"]}   # اللي يتحرّك أو جاي يتلاشى ما ينقاس
        cut = lambda i, r: i[int(r[1] * k):int((r[1] + r[3]) * k), int(max(r[0], 0) * k):int((r[0] + r[2]) * k)].reshape(-1, 3)
        for x in g["ico"]:
            px = cut(im0, x["r"])
            if key(x) not in same or not len(px): continue
            L = np.sort(lum(px)); n = len(L); c = (L[min(n - 1, int(n * .98))] + .05) / (L[int(n * .02)] + .05)
            if c < 3 and not x["lbl"]: add("أيقونة", x["s"], c, f"{c:.2f} {x['s'][-80:]} «{x['t'][:24]}»", name)
        for x in g["out"]:
            px = cut(im, x["r"])[::3]
            if key(x) not in same or x["clip"] or x["dis"] or not len(px): continue
            c = rgba(x["c"]); al = c[3] * x["op"]; bg = np.median(px.astype(np.float64), axis=0); lf, lb = lum(bg * (1 - al) + np.array(c[:3]) * al), lum(bg)
            v = (max(lf, lb) + .05) / (min(lf, lb) + .05); need = 3.0 if x["fs"] >= 24 or (x["fs"] >= 18.66 and x["fw"] >= 700) else 4.5
            if v < need: add("كلام", x["s"] + x["c"], v, f"{v:.2f} {x['s'][-80:]} «{x['t'][:24]}» {x['c'][:40]} على #{int(bg[0]):02x}{int(bg[1]):02x}{int(bg[2]):02x} · {x['fs']:.0f}px", name)
            if x["fs"] < 10.5 and not x["ah"]: add("خط صغير", x["s"], x["fs"], f"{x['fs']:.1f}px {x['s'][-80:]} «{x['t'][:24]}»", name)
        for x in g["tap"]:
            if min(x["w"], x["h"]) < 24: add("زر صعب", x["s"], min(x["w"], x["h"]), f"{x['w']}×{x['h']} {x['s'][-80:]} «{x['t'][:24]}»", name)
        for x in g["off"]: add("زر برّا الشاشة", x["s"], 0, f"{x['s'][-80:]} «{x['t'][:24]}» من {x['l']} لـ {x['rr']} (العرض {x['W']})", name)
        for x in g["nm"]: add("زر بلا اسم", x["s"], 0, f"{x['s'][-80:]} {x['t']}", name)
        for x in g["cut"]: add("كلام مقصوص", x["s"], -max(x["dx"], x["dy"]), f"{x['s'][-80:]} «{x['t'][:30]}» +{x['dx']}×{x['dy']}", name)
    except Exception as e: print(f"   (ما انقاست {name}: {type(e).__name__} {str(e)[:80]})")
init0 = T.Page.__init__
def init(self, B, ctx, dark=False, fonts=True):
    init0(self, B, ctx, dark=dark or a.dark, fonts=fonts)
    if a.skin != "gold": B.cdp.call("Page.addScriptToEvaluateOnNewDocument", {"source": "try{const k=localStorage;if(!k.getItem('mucom50.skin')){k.setItem('mucom50.skin','%s');k.setItem('mucom50.skin.seen','1');k.setItem('mucom50.skin.seenN','1');k.setItem('mucom50.bab.gate',String(Date.now()));k.setItem('mucom50.nvx.intro',String(Date.now()))}}catch{}" % a.skin}, self.sid)
T.Page.__init__, T.Page.shot = init, look
T.main()
print(f"\n👁️ {a.skin}{' ليلي' if a.dark else ''}{f' {a.w}px' if a.w else ''} — {SHOTS[0]} لقطة")
for kind in ("كلام", "أيقونة", "كلام مقصوص", "زر برّا الشاشة", "برّا العرض", "زر بلا اسم", "زر صعب", "خط صغير"):
    L = sorted((v for (k, _), v in R.items() if k == kind), key=lambda v: v[0])
    print(f"\n{'✅' if not L else '⚠️'} {kind}: {len(L)}")
    for v in L[:25]: print("  ", v[1], "@", ", ".join(v[2]))
