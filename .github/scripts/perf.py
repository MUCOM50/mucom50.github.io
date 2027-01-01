#!/usr/bin/env python3
# ⚡ قياس سرعة المنصة (طلب حسن 17/12: «اريدك تسرع اداء المنصة ×10 ما اريد اي تأخير بأي زر من الازرار»)
#   Chrome حقيقي بحجم التلفون (من trial.py) + إبطاء CPU ×4 (تلفون متوسط) + تأخير لكل قراءة من السيرفر (البيانات التجريبية فورية، النت الحقيقي لا).
#   لكل زر: «يبين» = أول إطار بعد أول تغيير بالشاشة · «جاهز» = المحتوى طلع. الضغطة الأولى (تبويب جديد بالتلفون نفسه) والثانية،
#   وأول فتحة للمنصة. مو جزء من النشر (الأرقام تتغيّر حسب الجهاز) — أداة قياس:
#   python3 .github/scripts/perf.py [--cpu 4] [--net 400] [--only tabs,head,cards,open] [--json out.json]
import argparse, functools, http.server, json, os, socket, sys, threading, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import trial as T

# يسجّل لكل ضغطة: «يبين» (أول إطار بعد تغيير مو من الزينة المتحركة) و«جاهز» (شرط المحتوى)
PM = r"""(() => { if (window.__pm) return 1;
  const noisy = (n) => { for (let e = n && (n.nodeType === 1 ? n : n.parentElement); e; e = e.parentElement)
    if (e.matches && e.matches('canvas, .xm-lights, .xml, .snow, .xm-snow, .tk-clock, [aria-live], .lights, .xmas-lights')) return true; return false; };
  window.__pm = (sel, done, ms) => new Promise((res) => {
    const el = document.querySelector(sel); if (!el) return res({ err: 'ماكو ' + sel });
    let vis = 0, rdy = 0, hit = false; const ok = new Function('return (' + done + ')');
    const mo = new MutationObserver((L) => { if (!hit && L.some((m) => !noisy(m.target))) hit = true; });
    mo.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
    const t0 = performance.now();
    const tick = () => { const t = performance.now() - t0; if (hit && !vis) vis = t;
      let d = false; try { d = !!ok(); } catch {} if (d && !rdy) rdy = t;
      if ((vis && rdy) || t > ms) { mo.disconnect(); return res({ vis: Math.round(vis || -1), rdy: Math.round(rdy || -1) }); }
      requestAnimationFrame(tick); };
    el.scrollIntoView({ block: 'center' }); el.click(); requestAnimationFrame(tick);
  });
  return 1; })()"""
# قراءة السيرفر تاخذ وقت مثل النت الحقيقي (get/query/count/sum) — الـ watch بيه 80ms من الأصل
NET = """(async () => { const st = await import('/js/state.js'); const A = st.S.api; if (A.__slow) return 1; A.__slow = %d;
  for (const k of ['get', 'query', 'count', 'sum']) { const f = A[k].bind(A); A[k] = async (...a) => { await new Promise((r) => setTimeout(r, A.__slow)); return f(...a); }; }
  return 1; })()"""
# بنك تجريبي (مثل رحلة bank) حتى البنك يمشي بنفس طريق الحقيقي (فهرس + نسخة محفوظة)
SEED = """(async () => { const st = await import('/js/state.js'); const sub = (await st.getSubjects())[0];
  await st.S.api.set('qbank/_index', { subjects: { [sub.id]: { b: { 'trial__theory__T1': { kind: 'theory', section: 'Trial', n: 3 } } } } }); return 1; })()"""
# النسخ المحفوظة بالتلفون تصير «قديمة ساعتين» (فاتت مدتها) — مثل طالب يفتح بعد فترة
AGE = """(() => { let n = 0; for (const k of Object.keys(localStorage)) { if (!k.startsWith('mucom50.')) continue;
  try { const x = JSON.parse(localStorage.getItem(k)); if (x && typeof x.t === 'number') { x.t -= 72e5; localStorage.setItem(k, JSON.stringify(x)); n++; } } catch {} } return n; })()"""
VIEW = "(() => { const v = document.getElementById('view'); return v && !v.querySelector('.skel') && !document.querySelector('.zp') && v.innerText.trim().length > 15; })()"
TABS = [("lectures", "المحاضرات"), ("qbank", "بنك الأسئلة"), ("info", "دراستي"), ("study", "الزون"), ("feed", "الرئيسية")]
SHEET = "(() => { const s = document.querySelector('#sheet-root.open .sheet-body'); return s && s.innerText.trim().length > 10 && !s.querySelector('.skel'); })()"
HEAD = [("#t-search", "🔍 البحث", SHEET), ("#t-ai", "✨ اسأل المنصة", SHEET), ("#t-ink", "✍️ دفتري", "(() => { const l = document.querySelector('.rdl:not([hidden]) .lib-top'); return !!l; })()"),
        ("#t-help", "؟ المساعدة", SHEET), ("#t-me", "👤 حسابي", SHEET)]
CARDS = [("#pxcard .px-c-act button", "🔬 خانة الامتحان", "(() => { const a = document.querySelector('#pxapp'); return a && a.innerText.trim().length > 30; })()"),
         ("#season button, #season [data-go], #season a", "🎄 الأعياد", "(() => { const h = document.querySelector('#xmhub'); return h && h.innerText.trim().length > 30; })()"),
         ("[data-gotk]", "📨 طلباتي", VIEW)]

def server():
    with socket.socket() as so: so.bind(("127.0.0.1", 0)); port = so.getsockname()[1]
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    s = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Q, directory=T.ROOT))
    threading.Thread(target=s.serve_forever, daemon=True).start(); return f"http://127.0.0.1:{port}"

class M:
    def __init__(self, cpu, net):
        self.cpu, self.net = cpu, net
        self.B = T.Browser(); self.B.base = server(); self.B.server = lambda on: None
        self.ctx = self.B.cdp.call("Target.createBrowserContext", {"disposeOnDetach": True})["browserContextId"]   # تلفون واحد (الكاش يبقى بين التبويبات)
    def page(self, login=True):
        p = T.Page(self.B, self.ctx, fonts=False)
        self.B.cdp.call("Emulation.setCPUThrottlingRate", {"rate": self.cpu}, p.sid)
        if login:
            for k in range(3):   # صفحة ثانية بنفس «التلفون»: الدور المحفوظ يطلع أول وبعده دور التجربة (ممثل) ← نعيد
                try: T.login(p, "student"); break
                except T.TrialError:
                    if k == 2: raise
            p.js(PM); p.js(NET % self.net); p.pump(1.2)
            try: p.js("(async () => { const ui = await import('/js/ui.js'); ui.closeSheet(); return 1; })()")
            except T.TrialError: pass
            p.pump(4)   # الطالب يشوف الرئيسية كم ثانية قبل ما يدوس (وقت الفراغ اللي تتجهّز بيه الملفات)
        return p
    def px_page(self):   # 🔬 بطاقة خانة الامتحان بالرئيسية (نفس تجهيز رحلة px: امتحان بعد 3 أيام + محتوى tr1)
        from datetime import datetime, timedelta
        d3 = (datetime.now(T.BG) + timedelta(days=3)).strftime("%Y-%m-%d")
        X = {"title": "Trial exams", "note": "", "exams": [{"week": 1, "title": "Trial Path Practical", "start": d3, "end": d3, "all": True, "s": 9, "e": 14, "t": "Trial: 9:00", "ts": "Trial 9:00"}]}
        p = T.Page(self.B, self.ctx, fonts=False); self.B.cdp.call("Emulation.setCPUThrottlingRate", {"rate": self.cpu}, p.sid)
        self.B.cdp.call("Page.addScriptToEvaluateOnNewDocument", {"source": T.FETCH_EXAMS_JS % json.dumps(X, ensure_ascii=False)}, p.sid)
        try: T.login(p, "student")
        except T.TrialError: T.login(p, "student")   # تبديل الدور بالتجربة أحياناً يتعثر مرة
        T.seed(p, "qbank/_px_tr1", T.PX_TRIAL)
        sc = {"scopes": {f"{d3}|Trial Path Practical": {"secs": [], "note": "Trial note", "fmt": [{"i": "✍️", "t": "Trial format line"}], "px": "tr1"}}}
        T.seed(p, "site/examScope", sc); p.js(f"(async () => {{ (await import('/js/state.js')).cSet('doc.site_examScope', {json.dumps(sc)}); return 1; }})()")
        p.click('[data-tab="info"]'); T.view_ready(p, "دراستي"); p.click('[data-tab="feed"]'); T.view_ready(p, "الرئيسية")
        p.wait("document.querySelector('#pxcard .pk-card')", 15); p.js(PM); p.js(NET % self.net); p.pump(1); return p
    def press(self, p, sel, done, ms=9000):
        r = p.js(f"window.__pm({json.dumps(sel)}, {json.dumps(done)}, {ms})", 60)
        p.pump(0.3); return r
    def close(self, p):   # يسد اللي انفتح بأزرار المنصة نفسها (مو history.back — يطلع برّا الصفحة)
        p.js("""(async () => { try { (await import('/js/ui.js')).closeSheet(); } catch {}
          const x = document.querySelector('.rdl:not([hidden]) [data-a="x"]'); if (x) x.click();
          if (document.querySelector('#pxapp')) try { (await import('/js/pathx.js')).close(); } catch {}
          const xh = document.querySelector('#xmh-x'); if (xh) xh.click();
          return 1; })()""", 30); p.pump(0.8)
        try: p.click('[data-tab="feed"]'); p.wait(VIEW, 12)
        except T.TrialError: pass
        p.js(PM)

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--cpu", type=float, default=4); ap.add_argument("--net", type=int, default=400)
    ap.add_argument("--only", default="open,tabs,head,cards"); ap.add_argument("--json")
    a = ap.parse_args(); want = set(a.only.split(","))
    m = M(a.cpu, a.net); rows = []
    def row(kind, name, first, second=None):
        rows.append({"k": kind, "n": name, "v1": first.get("vis"), "r1": first.get("rdy"), "v2": (second or {}).get("vis"), "r2": (second or {}).get("rdy"), "err": first.get("err")})
        f = lambda x: "—" if x in (None, -1) else f"{x}"
        print(f"{kind:6} {name:22} 1st يبين {f(first.get('vis')):>5} جاهز {f(first.get('rdy')):>5}   2nd يبين {f((second or {}).get('vis')):>5} جاهز {f((second or {}).get('rdy')):>5}  {first.get('err') or ''}", flush=True)
    if "open" in want:   # أول فتحة: صفحة الدخول ← الرئيسية (تلفون جديد = بلا كاش)، وفتحة ثانية (الكاش موجود)
        for label in ("أول فتحة", "فتحة ثانية"):
            p = m.page(login=False)
            t0 = time.time(); p.goto("/?demo"); p.wait("document.querySelector('#g')", 40)
            g = p.js("(() => { const e = performance.getEntriesByType('paint').find((x) => x.name === 'first-contentful-paint'); return { fcp: Math.round(e ? e.startTime : -1), now: Math.round(performance.now()), js: performance.getEntriesByType('resource').filter((r) => /\\.m?js(\\?|$)/.test(r.name)).length }; })()")
            p.js(PM); r = m.press(p, "#g", "document.querySelector('[data-tab=feed]') && " + VIEW, 20000)
            row("open", f"{label}: الدخول", {"vis": g["fcp"], "rdy": g["now"]}); row("open", f"{label}: ← الرئيسية", r)
            print(f"       (ملفات JS بالبداية: {g['js']} · بعد الدخول: {p.js('performance.getEntriesByType(\"resource\").filter((r) => /\\\\.m?js(\\\\?|$)/.test(r.name)).length')})")
            p.B.cdp.call("Target.closeTarget", {"targetId": p.tid})
    if "tabs" in want:   # طالب راجع بعد ساعتين: التلفون بيه نسخ محفوظة (من زيارة سابقة) بس قديمة
        w = m.page(); w.js(SEED)
        for k, n in TABS: m.press(w, f'[data-tab="{k}"]', VIEW)
        w.B.cdp.call("Target.closeTarget", {"targetId": w.tid})
        p = m.page(); p.js(SEED); p.js(AGE); first = {}
        for k, n in TABS: first[k] = m.press(p, f'[data-tab="{k}"]', f"document.querySelector('[data-tab=\"{k}\"].on') && {VIEW}")
        for k, n in TABS: row("tab", n, first[k], m.press(p, f'[data-tab="{k}"]', f"document.querySelector('[data-tab=\"{k}\"].on') && {VIEW}"))
        p.B.cdp.call("Target.closeTarget", {"targetId": p.tid})
    for grp, L in (("head", HEAD), ("cards", CARDS)):
        if grp not in want: continue
        for sel, n, done in L:
            p = m.px_page() if sel.startswith("#pxcard") else m.page()
            if not p.js(f"!!document.querySelector({json.dumps(sel)})"): row(grp, n, {"err": "ماكو بالرئيسية"}); p.B.cdp.call("Target.closeTarget", {"targetId": p.tid}); continue
            r1 = m.press(p, sel, done); m.close(p); r2 = m.press(p, sel, done); row(grp, n, r1, r2)
            p.B.cdp.call("Target.closeTarget", {"targetId": p.tid})
    if a.json: json.dump({"cpu": a.cpu, "net": a.net, "at": time.strftime("%Y-%m-%d %H:%M"), "rows": rows}, open(a.json, "w"), ensure_ascii=False, indent=1)
    m.B.close() if hasattr(m.B, "close") else None

if __name__ == "__main__": main()
