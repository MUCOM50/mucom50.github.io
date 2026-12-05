# يسوق المنصة داخل التطبيق عبر Chrome DevTools: دخول تجريبي، تنقل، وضع الدراسة، الموسيقى، الرجوع، الإعدادات
import json, subprocess, sys, time, requests, websocket
OUT = sys.argv[1]
def adb(*a, t=60):
    # كل أمر adb إله حد أقصى للوقت — حتى ما يعلّك الفحص إذا أندرويد ما رجّع جواب (صار بأندرويد 16 ويا am start -W)
    try: return subprocess.run(["adb", *a], capture_output=True, text=True, timeout=t).stdout
    except subprocess.TimeoutExpired: print(f"  ⚠️ adb timeout: {' '.join(a)[:80]}"); return ""
def shot(n):
    try: open(f"{OUT}/{n}.png", "wb").write(subprocess.run(["adb", "exec-out", "screencap", "-p"], capture_output=True, timeout=30).stdout)
    except subprocess.TimeoutExpired: pass
def page():
    for _ in range(20):
        try:
            ts = [t for t in requests.get("http://localhost:9222/json/list", timeout=5).json() if t.get("type") == "page" and "mucom50" in t.get("url", "")]
            if ts: return ts[0]
        except Exception: pass
        time.sleep(2)
    return None
ERR = []; ID = [0]
class P:
    def __init__(s, t): s.ws = websocket.create_connection(t["webSocketDebuggerUrl"], timeout=30, suppress_origin=True); s.c("Runtime.enable"); s.c("Page.enable")
    def c(s, m, **p):
        ID[0] += 1; i = ID[0]; s.ws.send(json.dumps({"id": i, "method": m, "params": p}))
        while True:
            r = json.loads(s.ws.recv())
            if r.get("method") == "Runtime.exceptionThrown": ERR.append(r["params"]["exceptionDetails"].get("exception", {}).get("description", "")[:200])
            if r.get("method") == "Runtime.consoleAPICalled" and r["params"]["type"] == "error": ERR.append(" ".join(str(a.get("value", a.get("description", ""))) for a in r["params"]["args"])[:200])
            if r.get("id") == i: return r.get("result", {})
    def ev(s, e):
        r = s.c("Runtime.evaluate", expression=e, awaitPromise=True, returnByValue=True)
        return r.get("result", {}).get("value", r.get("exceptionDetails", {}).get("text"))
def ok(name, cond, extra=""): print(("  ✅ " if cond else "  ❌ ") + name + (f" — {extra}" if extra else ""))
t = page(); print("== page:", t and t["url"])
if not t: print("  ❌ ما لكيت صفحة المنصة داخل التطبيق"); sys.exit(0)
p = P(t)
info = p.ev("""({title:document.title, standalone:matchMedia('(display-mode: standalone)').matches, apk:localStorage.getItem('mucom50.apk'), url:location.href,
  sw:!!navigator.serviceWorker && !!navigator.serviceWorker.controller, notif:('Notification' in window)?Notification.permission:'none', w:innerWidth, h:innerHeight, ua:navigator.userAgent.slice(0,120)})""")
print("== live page:", json.dumps(info, ensure_ascii=False))
ok("الصفحة الحقيقية انفتحت داخل التطبيق", bool(info and "mucom50.github.io" in info["url"]))
ok("بملء الشاشة بدون شريط رابط (Chrome اعتبره التطبيق الأصلي)", bool(info and info.get("standalone")))
ok("التطبيق عرّف نفسه للمنصة (?src=apk)", bool(info and info.get("apk")), f"النسخة {info and info.get('apk')}")
def tap(sel, text=None):
    """لمسة حقيقية (Touch) على عنصر — مثل إصبع الطالب، مو أمر برمجي"""
    js = f"""(()=>{{const els=[...document.querySelectorAll({json.dumps(sel)})].filter(e=>e.offsetParent!==null||e.getClientRects().length); const e={'els.find(x=>x.textContent.includes('+json.dumps(text)+'))' if text else 'els[0]'}; if(!e) return null;
      e.scrollIntoView({{block:'center'}}); const r=e.getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]}})()"""
    xy = p.ev(js)
    if not xy: return False
    time.sleep(0.4); xy = p.ev(js)
    for t in ("touchStart", "touchEnd"):
        p.c("Input.dispatchTouchEvent", type=t, touchPoints=[{"x": xy[0], "y": xy[1]}] if t == "touchStart" else [])
        time.sleep(0.08)
    return True
def state():
    return p.ev("({study:!!document.querySelector('#study') && document.body.classList.contains('study-on'), title:document.querySelector('#st-h')?.textContent||'', tab:document.querySelector('.tabs button.on span')?.textContent||'', logged:!!document.querySelector('#t-me'), url:location.pathname+location.search})")
def nohelp(): p.ev("document.querySelectorAll('.hlp-pop').forEach(x=>x.remove())")
def urls_now():
    try: return [t.get("url", "") for t in requests.get("http://localhost:9222/json/list", timeout=5).json() if t.get("type") == "page"]
    except Exception: return []
def reconnect():
    global p
    t = page(); p = P(t) if t else p
# دخول تجريبي (بدون حساب حقيقي)
p.c("Page.navigate", url="https://mucom50.github.io/?demo"); time.sleep(8)
p = P(page()); shot("03-login")
ok("زر الدخول التجريبي (لمسة)", tap("button", "دخول تجريبي كممثل")); time.sleep(5)
p.ev("(async()=>{const S=(await import('./js/state.js')).S; await S.api.demoSetRole('student')})()"); time.sleep(3); nohelp()
shot("04-home")
for i, tab in enumerate(["lectures", "qbank", "info", "study"]):
    tap(f'.tabs [data-tab="{tab}"]'); time.sleep(3); nohelp()
    on = p.ev("document.querySelector('.tabs button.on span')?.textContent"); ok(f"لمس تبويب {tab}", bool(on), on); shot(f"1{i}-tab-{tab}")
# وضع الدراسة: لمس مادة ← يفتح شاشة المادة + الأصوات
time.sleep(2); ok("لمس مادة بوضع الدراسة", tap("[data-subj]")); time.sleep(3); shot("20-studio-subject")
s1 = state(); ok("وضع الدراسة انفتح على المادة", s1["study"], s1["title"])
tap("#st-snd"); time.sleep(1.5); shot("21-sound-picker")
ok("لوحة الأصوات (9)", p.ev("document.querySelectorAll('.snd-g [data-snd]').length") == 9)
tap('.snd-g [data-snd="lofi"]'); time.sleep(3)
st = p.ev("import('./js/soundscape.js').then(m=>m.playing())"); ok("الموسيقى تشتغل بعد اللمس (lofi)", st == "lofi", str(st))
p.ev("document.querySelector('.snd-pop')?.remove()")
tap("#st-x"); time.sleep(2)
ok("الموسيقى وكفت بعد سد وضع الدراسة", p.ev("import('./js/soundscape.js').then(m=>m.playing())") in ("", None))
# الإعدادات + سطر التطبيق
tap("#t-me"); time.sleep(2.5)
row = p.ev("[...document.querySelectorAll('.me-row')].map(r=>r.innerText).find(t=>t.includes('الأندرويد'))")
p.ev("[...document.querySelectorAll('.me-row')].find(r=>r.innerText.includes('الأندرويد'))?.scrollIntoView({block:'center'})"); time.sleep(1); shot("23-settings")
ok("سطر التطبيق بالإعدادات", bool(row and "شغّال من التطبيق" in row), (row or "").replace("\n", " | "))
tap('.tabs [data-tab="feed"]'); time.sleep(2.5)
y0 = p.ev("scrollY"); adb("shell", "input", "swipe", "540", "1800", "540", "700", "300"); time.sleep(1.5); y1 = p.ev("scrollY")
ok("السحب باللمس يمرّر الصفحة", (y1 or 0) > (y0 or 0), f"{y0} → {y1}"); shot("24-scrolled")
print("== JS errors:", len(ERR)); [print("   ·", e) for e in ERR[:15]]

# 🛡️ هجوم: تطبيق ثاني يحاول يفتح موقع غريب (صفحة دخول مزيفة مثلاً) داخل تطبيقنا
adb("shell", "am", "start", "-a", "android.intent.action.VIEW", "-d", "https://example.com/fake-login?evil=1",
    "-n", "com.mucom50.app/com.google.androidbrowserhelper.trusted.LauncherActivity"); time.sleep(12)
u = urls_now(); shot("25-foreign-url")
ok("رابط موقع غريب من تطبيق ثاني ينرفض", not any("example.com" in x for x in u) and any("mucom50.github.io" in x for x in u), " | ".join(u)[:220])
# رابط شرعي لصفحة داخلية (Hx50) لازم ينفتح بالتطبيق
adb("shell", "am", "start", "-a", "android.intent.action.VIEW", "-d", "https://mucom50.github.io/hx/",
    "-n", "com.mucom50.app/com.google.androidbrowserhelper.trusted.LauncherActivity"); time.sleep(10)
u = urls_now(); shot("26-hx-deeplink")
ok("رابط داخلي شرعي (/hx/) ينفتح بالتطبيق", any("mucom50.github.io/hx" in x for x in u), " | ".join(u)[:220])

# ↩️ زر الرجوع مال التلفون (سلوك الموقع، مو التطبيق) — معلومات فقط، ما يوكف النشر
try:
    reconnect(); p.c("Page.navigate", url="https://mucom50.github.io/?demo"); time.sleep(6); reconnect()
    tap("button", "دخول تجريبي كممثل"); time.sleep(4); nohelp()
    tap('.tabs [data-tab="info"]'); time.sleep(2); tap('.tabs [data-tab="study"]'); time.sleep(3)
    tap("[data-subj]"); time.sleep(3)
    for k in range(1, 4):
        adb("shell", "input", "keyevent", "4"); time.sleep(2.5); shot(f"27-back-{k}")
        try: s2 = state()
        except Exception: reconnect(); s2 = state()
        print(f"  ℹ️ رجوع {k}: وضع الدراسة={'مفتوح' if s2['study'] else 'مسدود'} · {s2['title'] or s2['tab']} · مسجل={s2['logged']} · {s2['url']}")
except Exception as e:
    print("  ℹ️ فحص الرجوع ما كمل:", str(e)[:120])
fg = adb("shell", "dumpsys", "activity", "activities")
top = fg.split("topResumedActivity")[1][:200] if "topResumedActivity" in fg else ""
ok("بعد الرجوع بعده داخل التطبيق", "chrome" in top or "mucom50" in top, top.split()[2] if len(top.split()) > 2 else top)
