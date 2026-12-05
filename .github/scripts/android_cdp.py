# فحص التطبيق داخل المحاكي عبر Chrome DevTools.
#  A) فحوصات التطبيق (تحدد النشر ✅/❌): ينفتح، موثّق بملء الشاشة، يرفض الروابط الغريبة، يقبل روابط المنصة.
#  B) جولة بالموقع (معلومات فقط ℹ️): الموقع يتحدّث بشكل مستقل عن التطبيق، فما يوكف نشر التطبيق.
import json, subprocess, sys, time, requests, websocket
OUT = sys.argv[1]
LA = "com.mucom50.app/com.google.androidbrowserhelper.trusted.LauncherActivity"
def adb(*a, t=60):
    try: return subprocess.run(["adb", *a], capture_output=True, text=True, timeout=t).stdout
    except subprocess.TimeoutExpired: print(f"  ⚠️ adb timeout: {' '.join(a)[:80]}"); return ""
def shot(n):
    try: open(f"{OUT}/{n}.png", "wb").write(subprocess.run(["adb", "exec-out", "screencap", "-p"], capture_output=True, timeout=30).stdout)
    except Exception: pass
def pages():
    try: return [t for t in requests.get("http://localhost:9222/json/list", timeout=5).json() if t.get("type") == "page"]
    except Exception: return []
def page(wait=60):
    end = time.time() + wait
    while time.time() < end:
        ts = [t for t in pages() if "mucom50" in t.get("url", "")]
        if ts: return ts[0]
        time.sleep(2)
    return None
ERR = []; ID = [0]
class P:
    def __init__(s, t): s.ws = websocket.create_connection(t["webSocketDebuggerUrl"], timeout=30, suppress_origin=True); s.c("Runtime.enable")
    def c(s, m, **p):
        ID[0] += 1; i = ID[0]; s.ws.send(json.dumps({"id": i, "method": m, "params": p}))
        while True:
            r = json.loads(s.ws.recv())
            if r.get("method") == "Runtime.exceptionThrown": ERR.append(r["params"]["exceptionDetails"].get("exception", {}).get("description", "")[:200])
            if r.get("id") == i: return r.get("result", {})
    def ev(s, e):
        r = s.c("Runtime.evaluate", expression=e, awaitPromise=True, returnByValue=True)
        return r.get("result", {}).get("value", r.get("exceptionDetails", {}).get("text"))
def ok(name, cond, extra=""): print(("  ✅ " if cond else "  ❌ ") + name + (f" — {extra}" if extra else ""))
def note(name, cond, extra=""): print(("  ℹ️ ✓ " if cond else "  ℹ️ ✗ ") + name + (f" — {extra}" if extra else ""))

# ───────── A) فحوصات التطبيق ─────────
t = page(60)
if not t:  # محاولة ثانية: نفتح التطبيق من جديد
    adb("shell", "am", "force-stop", "com.mucom50.app"); adb("shell", "am", "start", "-n", LA); time.sleep(15); t = page(60)
print("== page:", t and t["url"])
ok("التطبيق فتح صفحة المنصة", bool(t))
if not t: sys.exit(0)
p = P(t)
info = p.ev("""({title:document.title, standalone:matchMedia('(display-mode: standalone)').matches, apk:localStorage.getItem('mucom50.apk'), url:location.href,
  sw:!!navigator.serviceWorker && !!navigator.serviceWorker.controller, ua:navigator.userAgent.slice(0,120)})""") or {}
print("== live page:", json.dumps(info, ensure_ascii=False))
ok("الصفحة الحقيقية (mucom50.github.io)", "mucom50.github.io" in str(info.get("url")))
ok("بملء الشاشة بدون شريط رابط (Chrome وثّق التطبيق الأصلي)", bool(info.get("standalone")))
ok("التطبيق عرّف نفسه للمنصة (?src=apk)", bool(info.get("apk")), f"النسخة {info.get('apk')}")
shot("10-app-open")
# هجوم: تطبيق ثاني يحاول يفتح موقع غريب (صفحة دخول مزيفة مثلاً) داخل تطبيقنا
def settle(want, wait=40):
    end = time.time() + wait; u = []
    while time.time() < end:
        u = [x.get("url", "") for x in pages()]
        if any(want in x for x in u): time.sleep(2); return [x.get("url", "") for x in pages()]
        time.sleep(2)
    return u
adb("shell", "am", "start", "-a", "android.intent.action.VIEW", "-d", "https://example.com/fake-login?evil=1", "-n", LA); time.sleep(6)
u = settle("mucom50.github.io"); shot("11-foreign-url")
ok("رابط موقع غريب من تطبيق ثاني ينرفض", not any("example.com" in x for x in u) and any("mucom50.github.io" in x for x in u), " | ".join(u)[:200])
# رابط شرعي لصفحة داخلية (Hx50) لازم ينفتح بالتطبيق
adb("shell", "am", "start", "-a", "android.intent.action.VIEW", "-d", "https://mucom50.github.io/hx/", "-n", LA); time.sleep(4)
u = settle("mucom50.github.io/hx"); shot("12-hx-deeplink")
ok("رابط داخلي شرعي (/hx/) ينفتح بالتطبيق", any("mucom50.github.io/hx" in x for x in u), " | ".join(u)[:200])

# ───────── B) جولة بالموقع داخل التطبيق (معلومات فقط) ─────────
def tap(sel, text=None):
    js = f"""(()=>{{const els=[...document.querySelectorAll({json.dumps(sel)})].filter(e=>e.offsetParent!==null||e.getClientRects().length); const e={'els.find(x=>x.textContent.includes('+json.dumps(text)+'))' if text else 'els[0]'}; if(!e) return null;
      e.scrollIntoView({{block:'center'}}); const r=e.getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]}})()"""
    xy = p.ev(js)
    if not xy: return False
    time.sleep(0.4); xy = p.ev(js) or xy
    p.c("Input.dispatchTouchEvent", type="touchStart", touchPoints=[{"x": xy[0], "y": xy[1]}]); time.sleep(0.08)
    p.c("Input.dispatchTouchEvent", type="touchEnd", touchPoints=[]); return True
def nohelp(): p.ev("document.querySelectorAll('.hlp-pop,.zp').forEach(x=>x.remove())")
def step(name, fn):
    global p
    try: fn()
    except Exception as e:
        note(name, False, f"انقطع: {str(e)[:80]}")
        t2 = page(20)
        if t2:
            try: p = P(t2)
            except Exception: pass
def walk():
    global p
    p.c("Page.navigate", url="https://mucom50.github.io/?demo"); time.sleep(8); p = P(page(30))
    note("دخول تجريبي", tap("button", "دخول تجريبي كممثل")); time.sleep(5)
    p.ev("(async()=>{const S=(await import('./js/state.js')).S; await S.api.demoSetRole('student')})()"); time.sleep(3); nohelp(); shot("20-home")
    for i, tab in enumerate(["lectures", "qbank", "info", "study"]):
        tap(f'.tabs [data-tab="{tab}"]'); time.sleep(3); nohelp()
        on = p.ev("document.querySelector('.tabs button.on span')?.textContent"); note(f"تبويب {tab}", bool(on), on); shot(f"2{i+1}-tab-{tab}")
    tap("#t-me"); time.sleep(2.5)
    row = p.ev("[...document.querySelectorAll('.me-row')].map(r=>r.innerText).find(t=>t.includes('الأندرويد'))")
    p.ev("[...document.querySelectorAll('.me-row')].find(r=>r.innerText.includes('الأندرويد'))?.scrollIntoView({block:'center'})"); time.sleep(1); shot("25-settings")
    note("سطر التطبيق بالإعدادات", bool(row and "شغّال من التطبيق" in row), (row or "").replace("\n", " | "))
    tap('.tabs [data-tab="feed"]'); time.sleep(2.5)
    y0 = p.ev("scrollY"); adb("shell", "input", "swipe", "540", "1800", "540", "700", "300"); time.sleep(1.5); y1 = p.ev("scrollY")
    note("السحب باللمس يمرّر الصفحة", (y1 or 0) > (y0 or 0), f"{y0} → {y1}"); shot("26-scrolled")
step("جولة الموقع", walk)
def studio():
    tap('.tabs [data-tab="study"]'); time.sleep(3); nohelp()
    opened = p.ev("import('./js/studio.js').then(m=>m.openStudio({}).then(()=>!!document.querySelector('#study')))")
    note("وضع الدراسة ينفتح", bool(opened)); time.sleep(2)
    tap("#st-snd"); time.sleep(1.5); shot("27-sound-picker")
    note("لوحة الأصوات (9)", p.ev("document.querySelectorAll('.snd-g [data-snd]').length") == 9)
    tap('.snd-g [data-snd="lofi"]'); time.sleep(3)
    note("الموسيقى تشتغل (lofi)", p.ev("import('./js/soundscape.js').then(m=>m.playing())") == "lofi")
    p.ev("document.querySelector('.snd-pop')?.remove()"); tap("#st-x"); time.sleep(2)
    note("الموسيقى توكف بعد الخروج", p.ev("import('./js/soundscape.js').then(m=>m.playing())") in ("", None))
step("وضع الدراسة", studio)
def back():
    for k in range(1, 3):
        adb("shell", "input", "keyevent", "4"); time.sleep(2.5); shot(f"28-back-{k}")
    fg = adb("shell", "dumpsys", "activity", "activities")
    top = fg.split("topResumedActivity")[1][:200] if "topResumedActivity" in fg else ""
    note("زر الرجوع ما يطفّي التطبيق فجأة", "chrome" in top or "mucom50" in top, top.split()[2] if len(top.split()) > 2 else top)
step("زر الرجوع", back)
print("== JS errors:", len(ERR)); [print("   ·", e) for e in ERR[:10]]
