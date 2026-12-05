# يسوق المنصة داخل التطبيق عبر Chrome DevTools: دخول تجريبي، تنقل، وضع الدراسة، الموسيقى، الرجوع، الإعدادات
import json, subprocess, sys, time, requests, websocket
OUT = sys.argv[1]
def adb(*a): return subprocess.run(["adb", *a], capture_output=True, text=True).stdout
def shot(n): open(f"{OUT}/{n}.png", "wb").write(subprocess.run(["adb", "exec-out", "screencap", "-p"], capture_output=True).stdout)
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
ok("التطبيق عرّف نفسه للمنصة (?src=apk)", bool(info and info.get("apk")), f"النسخة {info and info.get('apk')}")
# دخول تجريبي (بدون حساب حقيقي)
p.c("Page.navigate", url="https://mucom50.github.io/?demo"); time.sleep(8)
p = P(page()); shot("03-login")
r = p.ev("(()=>{const b=[...document.querySelectorAll('button,a')].find(x=>x.textContent.includes('دخول تجريبي كممثل')); if(b){b.click(); return true} return false})()")
ok("زر الدخول التجريبي", r); time.sleep(5)
p.ev("(async()=>{const S=(await import('./js/state.js')).S; await S.api.demoSetRole('student')})()"); time.sleep(3)
p.ev("document.querySelectorAll('.hlp-pop').forEach(x=>x.remove())")
shot("04-home")
for i, tab in enumerate(["lectures", "qbank", "study", "info"]):
    p.ev(f"window.__goTab('{tab}')"); time.sleep(3); p.ev("document.querySelectorAll('.hlp-pop').forEach(x=>x.remove())")
    on = p.ev("document.querySelector('.tabs button.on span')?.textContent"); ok(f"تبويب {tab}", bool(on), on); shot(f"1{i}-tab-{tab}")
# وضع الدراسة + الموسيقى
p.ev("window.__goTab('study')"); time.sleep(2)
p.ev("import('./js/studio.js').then(m=>m.openStudio({}))"); time.sleep(3); shot("20-studio")
ok("وضع الدراسة انفتح", p.ev("!!document.querySelector('#study')"))
p.ev("document.querySelector('#st-snd').click()"); time.sleep(1.5); shot("21-sound-picker")
ok("لوحة الأصوات", p.ev("document.querySelectorAll('.snd-g [data-snd]').length") == 9)
p.ev("document.querySelector('.snd-g [data-snd=\"lofi\"]').click()"); time.sleep(3)
st = p.ev("import('./js/soundscape.js').then(m=>m.playing())")
ok("الموسيقى تشتغل (lofi)", st == "lofi", str(st))
p.ev("document.querySelector('.snd-pop')?.remove()"); time.sleep(0.5)
# زر الرجوع مال التلفون داخل وضع الدراسة
adb("shell", "input", "keyevent", "4"); time.sleep(2); shot("22-after-back")
fg = adb("shell", "dumpsys", "activity", "activities")
still = "com.android.chrome" in fg.split("topResumedActivity")[1][:300] if "topResumedActivity" in fg else None
ok("زر الرجوع ما يطلّع من التطبيق", bool(still), "ضل بالتطبيق" if still else "طلع")
ok("الموسيقى وكفت بعد الخروج من وضع الدراسة", p.ev("import('./js/soundscape.js').then(m=>m.playing())") in ("", None) or not p.ev("!!document.querySelector('#study.on, body.study-on')"))
# الإعدادات + سطر التطبيق
p.ev("document.querySelector('#t-me')?.click()"); time.sleep(2)
row = p.ev("[...document.querySelectorAll('.me-row')].map(r=>r.innerText).find(t=>t.includes('الأندرويد'))")
p.ev("[...document.querySelectorAll('.me-row')].find(r=>r.innerText.includes('الأندرويد'))?.scrollIntoView({block:'center'})"); time.sleep(1); shot("23-settings")
ok("سطر التطبيق بالإعدادات", bool(row and "شغّال من التطبيق" in row), (row or "").replace("\n", " | "))
# تمرير + لمس حقيقي (swipe) بالرئيسية
p.ev("window.__goTab('feed')"); time.sleep(2)
y0 = p.ev("scrollY"); adb("shell", "input", "swipe", "540", "1800", "540", "700", "300"); time.sleep(1.5); y1 = p.ev("scrollY")
ok("السحب باللمس يمرّر الصفحة", (y1 or 0) > (y0 or 0), f"{y0} → {y1}"); shot("24-scrolled")
print("== JS errors:", len(ERR)); [print("   ·", e) for e in ERR[:15]]
