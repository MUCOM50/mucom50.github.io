#!/usr/bin/env python3
# 🧪 التجربة (م21 بالدستور): كل تحديث يتجرب بمتصفح Chrome حقيقي بحجم التلفون (390×844) قبل ما ينشر.
#    رحلات الطالب والممثل الحقيقية بالوضع التجريبي (?demo): الدخول وكل الخانات (فاتح وليلي)، كل ملف JS ينفتح،
#    بنك الأسئلة و«🔎 ليش؟» ودفتر أغلاطي، 🧒، خانة العملي و«🤖 صحّحلي»، بدون نت، «دفتري»، Hx50، الإدارة والدستور.
#    أي خطأ JS، أو تمرير عرضي، أو خطوة ما اشتغلت = ❌ والتحديث ما ينشر (sitecheck.py ← pages.yml).
#    بدون أي مكتبة خارجية: Chrome DevTools Protocol على WebSocket مكتوب هنا.
#    الذكاء الاصطناعي بالتجربة وهمي (لا مفتاح ولا حصة)، وكل طلب لبرّا الجهاز ينسد (النتيجة ما تتأثر بالنت).
#    محتوى التجربة مخترع («Trial …») — لا أسئلة حقيقية ولا أسماء.
#
#    محلياً:  python3 .github/scripts/trial.py            (كلها)
#             python3 .github/scripts/trial.py --only bank,ospe --shots /tmp/trial
#
#    ميزة جديدة؟ ضيف رحلتها هنا (J[...]) بنفس الـ commit، وكل ملف JS جديد لازم ينذكر بـ COVER (م21 يفحصها).
import base64, functools, glob, hashlib, http.server, json, os, re, shutil, socket, struct, subprocess, sys, tempfile, threading, time, urllib.request
from datetime import datetime, timedelta, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
ARG = lambda k, d=None: next((sys.argv[i + 1] for i, a in enumerate(sys.argv[:-1]) if a == k), d)
POS = [a for i, a in enumerate(sys.argv[1:], 1) if not a.startswith("-") and not sys.argv[i - 1].startswith("--")]   # بدون قيم الخيارات (--shots DIR)
ROOT = os.path.abspath(next((a for a in POS if os.path.isdir(a)), os.path.join(HERE, "..", "..")))
ONLY = set(filter(None, (ARG("--only") or "").split(",")))
SHOTS = ARG("--shots")
W, H = 390, 844

# ملف ← الرحلة اللي تمرّ بيه (أو «load» = ينفتح بس برحلة «كل ملف ينفتح»). م21 يفشل إذا ملف JS ما مذكور هنا.
COVER = {
    "js/app.js": "tabs", "js/state.js": "tabs", "js/data.js": "tabs", "js/ui.js": "tabs", "js/net.js": "offline", "js/config.js": "tabs",
    "js/session.js": "load", "js/site.js": "tabs", "js/skin.js": "tabs", "js/glassfx.js": "glass", "js/skinart.js": "load", "js/nvx.js": "norvixo", "js/nvxfx.js": "norvixo", "js/nvxdata.js": "norvixo", "js/nvxarch.js": "norvixo", "js/nvxfile.js": "norvixo", "js/evidence.js": "bank", "js/babylon.js": "babylon", "js/babtex.js": "babylon", "js/babdata.js": "babylon", "js/babcal.js": "babylon", "js/babcity.js": "babylon", "js/babshell.js": "babylon", "js/babplan.js": "babylon", "js/bablife.js": "babylon", "js/babfx.js": "babylon", "js/babsky.js": "babylon", "js/babui.js": "babylon", "js/help.js": "tabs", "js/static.js": "tabs",
    "js/lectures.js": "lectures", "js/lecture.js": "load", "js/mysubjects.js": "tabs", "js/info.js": "tabs", "js/tickets.js": "tickets",
    "js/qbank.js": "bank", "js/qsnap.js": "snap", "js/mistakes.js": "bank", "js/trap.js": "trap", "js/speak.js": "speak", "js/trl.js": "trl", "js/eli3.js": "e3", "js/trcheck.js": "trl", "js/zbda.js": "zbda", "js/notepad.js": "npad", "js/pointx.js": "ptx", "js/inkdraw.js": "reader", "js/papers.js": "bank", "js/eli.js": "bank", "js/contrib.js": "load", "js/aiq.js": "load",
    "js/spot.js": "ospe", "js/bench.js": "load", "js/examhub.js": "load", "js/examscope.js": "load", "js/hub-para2.js": "load", "js/hub-para2-q18.js": "load",
    "js/ai.js": "ospe", "js/aibrain.js": "load", "js/aiproviders.js": "ospe", "js/opsai.js": "ctl", "js/ctl.js": "ctl", "js/pathx.js": "px", "js/fullscreen.js": "fs", "js/pxhall.js": "px", "js/lecai.js": "load",
    "js/offline.js": "offline", "js/vault.js": "load", "js/admin.js": "admin", "js/health.js": "admin", "js/compose.js": "announce", "js/whatsnew.js": "whatsnew", "js/upload.js": "load",
    "js/grades.js": "load", "js/pdfgrades.js": "load", "js/absence.js": "load", "js/timetable.js": "load", "js/seminars.js": "load", "js/tgimport.js": "load",
    "js/studio.js": "tabs", "js/study.js": "load", "js/studylab.js": "load", "js/studymode.js": "load", "js/zgame.js": "load", "js/zonecore.js": "load",
    "js/zcoach.js": "load", "js/zeve.js": "load", "js/zicons.js": "load", "js/zisland.js": "load", "js/zlab.js": "load", "js/focus.js": "load",
    "js/scope3d.js": "load", "js/scopeui.js": "load", "js/slides.js": "load", "js/youtube.js": "load", "js/mine.js": "load", "js/myfiles.js": "load",
    "js/reader.js": "reader", "js/write.js": "write", "js/inklib.js": "write", "js/inkdb.js": "write", "js/inkgeo.js": "load", "js/inkpdf.js": "reader",
    "js/soundhq.js": "load", "js/soundscape.js": "load", "js/ambient.js": "load", "js/games.js": "load", "js/fun.js": "load", "js/react.js": "load",
    "js/rt.js": "load", "js/diag.js": "load", "js/overlay.js": "load", "js/annimg.js": "load", "js/santa.js": "xmas", "js/xmas.js": "xmas",
    "js/xmas3d.js": "load", "js/xmasfun.js": "xmas", "js/xmasgames.js": "load", "js/fireworks.js": "nye", "js/fwscene.js": "nye",
    "js/frame.js": "tabs", "js/boot-guard.js": "tabs", "hx/gate.js": "hx", "hx/app.js": "load",
    "js/decode.js": "decode",
    "brain/brain.js": "brain",
    "js/move.js": "move", "move/move.js": "move",   # 🚚 النقل للعنوان الجديد (صفحة /move/ مستقلة)   # 🧠 مجسم العقل (صفحة مستقلة /brain/ — مو بـ SHELL)
}
CLASSIC = {"js/frame.js", "js/boot-guard.js"}

class TrialError(Exception): pass

# ---------------- WebSocket (RFC 6455، عميل بسيط) ----------------
class WS:
    def __init__(self, url):
        u = urllib.request.urlparse(url)
        self.s = socket.create_connection((u.hostname, u.port), timeout=30)
        key = base64.b64encode(os.urandom(16)).decode()
        self.s.sendall((f"GET {u.path} HTTP/1.1\r\nHost: {u.hostname}:{u.port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                        f"Sec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n").encode())
        buf = b""
        while b"\r\n\r\n" not in buf:
            c = self.s.recv(4096)
            if not c: raise ConnectionError("ws handshake")
            buf += c
        head, rest = buf.split(b"\r\n\r\n", 1)
        if b" 101 " not in head.split(b"\r\n")[0]: raise ConnectionError("ws handshake: " + head[:80].decode(errors="replace"))
        self.buf, self.parts = bytearray(rest), []
    def send(self, text):
        d = text.encode("utf-8"); n = len(d); h = bytearray([0x81])
        if n < 126: h.append(0x80 | n)
        elif n < 65536: h.append(0x80 | 126); h += struct.pack(">H", n)
        else: h.append(0x80 | 127); h += struct.pack(">Q", n)
        mk = os.urandom(4); h += mk
        m = (mk * (n // 4 + 1))[:n]
        self.s.sendall(bytes(h) + (int.from_bytes(d, "big") ^ int.from_bytes(m, "big")).to_bytes(n, "big") if n else bytes(h))
    def _frame(self):   # إطار كامل من الذاكرة، أو None (ما ناكل شي ناقص)
        b = self.buf
        if len(b) < 2: return None
        n, i = b[1] & 0x7F, 2
        if n == 126:
            if len(b) < 4: return None
            n, i = struct.unpack(">H", b[2:4])[0], 4
        elif n == 127:
            if len(b) < 10: return None
            n, i = struct.unpack(">Q", b[2:10])[0], 10
        if b[1] & 0x80: i += 4
        if len(b) < i + n: return None
        fin, op, data = b[0] & 0x80, b[0] & 0x0F, bytes(b[i:i + n]); del b[:i + n]
        return fin, op, data
    def recv(self, timeout):   # رسالة JSON وحدة أو None إذا خلص الوقت
        end = time.time() + timeout
        while True:
            f = self._frame()
            if f:
                fin, op, data = f
                if op == 8: raise ConnectionError("ws closed")
                if op == 9: continue
                if op in (0, 1, 2): self.parts.append(data)
                if fin and op != 9:
                    msg = b"".join(self.parts); self.parts = []
                    return json.loads(msg.decode("utf-8", "replace"))
                continue
            left = end - time.time()
            if left <= 0: return None
            self.s.settimeout(left)
            try: c = self.s.recv(1 << 20)
            except socket.timeout: return None
            if not c: raise ConnectionError("ws closed")
            self.buf += c

# ---------------- Chrome DevTools Protocol ----------------
class CDP:
    def __init__(self, url): self.ws, self.n, self.on = WS(url), 0, {}
    def send(self, method, params=None, sid=None):
        self.n += 1; m = {"id": self.n, "method": method, "params": params or {}}
        if sid: m["sessionId"] = sid
        self.ws.send(json.dumps(m)); return self.n
    def call(self, method, params=None, sid=None, timeout=45):
        i, end = self.send(method, params, sid), time.time() + timeout
        while True:
            left = end - time.time()
            if left <= 0: raise TrialError(f"المتصفح ما رد ({method})")
            m = self.ws.recv(min(left, 1.0))
            if m is None: continue
            if m.get("id") == i:
                if "error" in m: raise TrialError(f"{method}: {m['error'].get('message')}")
                return m.get("result", {})
            self._ev(m)
    def pump(self, t):
        end = time.time() + t
        while True:
            left = end - time.time()
            if left <= 0: return
            m = self.ws.recv(left)
            if m is not None: self._ev(m)
    def _ev(self, m):
        h = self.on.get(m.get("method"))
        if h: h(m.get("params") or {}, m.get("sessionId"))

NOISE = re.compile(r"Failed to load resource|net::ERR_|ERR_BLOCKED_BY_CLIENT|ERR_INTERNET_DISCONNECTED|ERR_CONNECTION_REFUSED|"
                   r"googleapis|gstatic|firebase|Failed to fetch|NetworkError|Load failed|favicon")

class Browser:
    def __init__(self):
        self.chrome = next((c for c in ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"] if shutil.which(c)), None)
        if not self.chrome: raise TrialError("ماكو Chrome بالجهاز")
        self.tmp = tempfile.mkdtemp(prefix="trial-")
        with socket.socket() as so: so.bind(("127.0.0.1", 0)); port = so.getsockname()[1]
        self.proc = subprocess.Popen([self.chrome, "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-extensions", "--no-first-run",
                                      "--no-default-browser-check", "--disable-background-networking", "--disable-component-update",
                                      "--disable-features=Translate,MediaRouter,OptimizationHints", "--mute-audio", "--lang=ar",
                                      f"--remote-debugging-port={port}", f"--user-data-dir={self.tmp}", "about:blank"],
                                     stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        url, end = None, time.time() + 30
        while not url:
            try: url = json.load(urllib.request.urlopen(f"http://127.0.0.1:{port}/json/version", timeout=2))["webSocketDebuggerUrl"]
            except Exception:
                if time.time() > end: raise TrialError("Chrome ما اشتغل")
                time.sleep(0.2)
        self.cdp, self.pages = CDP(url), {}
        self.cdp.on["Runtime.exceptionThrown"] = lambda p, s: self._err(s, (p.get("exceptionDetails") or {}).get("exception", {}).get("description") or (p.get("exceptionDetails") or {}).get("text", "exception"))
        self.cdp.on["Runtime.consoleAPICalled"] = lambda p, s: p.get("type") == "error" and self._err(s, " ".join(str(a.get("value", a.get("description", ""))) for a in p.get("args", [])))
        self.cdp.on["Fetch.requestPaused"] = self._paused
    def _err(self, sid, text):
        pg = self.pages.get(sid)
        if pg is not None and not NOISE.search(text or ""): pg.errs.append(str(text)[:300])
    def _paused(self, p, sid):
        pg, rq = self.pages.get(sid), p.get("request") or {}
        if pg is not None and "generativelanguage.googleapis.com" in rq.get("url", "") and rq.get("method") == "OPTIONS":   # CORS preflight
            self.cdp.send("Fetch.fulfillRequest", {"requestId": p["requestId"], "responseCode": 204, "responseHeaders": [
                {"name": "access-control-allow-origin", "value": "*"}, {"name": "access-control-allow-methods", "value": "GET, POST, OPTIONS"},
                {"name": "access-control-allow-headers", "value": "*"}, {"name": "access-control-max-age", "value": "600"}]}, sid)
        elif pg is not None and pg.fonts and re.match(r"https://fonts\.(googleapis|gstatic)\.com/", rq.get("url", "")):   # خط المنصة الحقيقي يعبر
            self.cdp.send("Fetch.continueRequest", {"requestId": p["requestId"]}, sid)
        elif pg is not None and "generativelanguage.googleapis.com" in rq.get("url", ""):
            st, ctype, body = pg.ai(rq)
            self.cdp.send("Fetch.fulfillRequest", {"requestId": p["requestId"], "responseCode": st,
                                                    "responseHeaders": [{"name": "content-type", "value": ctype}, {"name": "access-control-allow-origin", "value": "*"}],
                                                    "body": base64.b64encode(body.encode("utf-8")).decode()}, sid)
        elif pg is not None and rq.get("url", "").split("?")[0] in pg.raw:   # 🧠 ملف حالة العقل المشفّر (بدل فرع brain بـ GitHub)
            self.cdp.send("Fetch.fulfillRequest", {"requestId": p["requestId"], "responseCode": 200, "responseHeaders": [
                {"name": "content-type", "value": "text/plain; charset=utf-8"}, {"name": "access-control-allow-origin", "value": "*"}],
                "body": base64.b64encode(pg.raw[rq["url"].split("?")[0]].encode()).decode()}, sid)
        else: self.cdp.send("Fetch.failRequest", {"requestId": p["requestId"], "errorReason": "BlockedByClient"}, sid)   # برّا الجهاز = مسدود
    def close(self):
        try: self.proc.terminate(); self.proc.wait(10)
        except Exception: self.proc.kill()
        shutil.rmtree(self.tmp, ignore_errors=True)

# ---------------- الذكاء الاصطناعي الوهمي ----------------
ELI_TXT = "💡 الفكرة: هذا شرح تجربة بالفصحى عن Trial item لنتأكد أن الشرح يصل ويظهر.\n🔎 بالتفصيل: تفصيل التجربة يظهر بزر «اشرح لي أكثر».\n🍎 مثال: مثل كوب الشاي."
def sse(t): return "data: " + json.dumps({"candidates": [{"content": {"parts": [{"text": t}]}, "finishReason": "STOP"}]}, ensure_ascii=False) + "\r\n\r\n"
def jres(t): return json.dumps({"candidates": [{"content": {"parts": [{"text": t}]}, "finishReason": "STOP"}]}, ensure_ascii=False)
def _strs(o):   # كل النصوص داخل JSON (حتى نفحص طلب الذكاء الاصطناعي كنص عادي)
    if isinstance(o, str): yield o
    elif isinstance(o, dict):
        for v in o.values(): yield from _strs(v)
    elif isinstance(o, list):
        for v in o: yield from _strs(v)

def fake_ai(rq):
    url, body = rq.get("url", ""), rq.get("postData") or ""
    if rq.get("method") == "GET": return 200, "application/json", json.dumps({"models": [{"name": "models/gemini-flash-latest"}]})
    try: txt = "".join(p.get("text", "") for c in json.loads(body).get("contents", []) for p in c.get("parts", []))
    except Exception: txt = body
    if "question from a photo" in body:   # 📸 صوّر سؤال وحلّه
        t = json.dumps({"q": "Trial photo question: which trial option is right?", "o": ["Trial photo A", "Trial photo B", "Trial photo C", "Trial photo D"], "a": 2, "conf": 0.9,
                        "opts": ["Trial: غلط.", "Trial: غلط.", "Trial: هذا الصح.", "Trial: غلط."], "trap": "Trial: لا تخلط B ويا C.", "x": "Trial: الفكرة."}, ensure_ascii=False)
        return (200, "text/event-stream", sse(t)) if "streamGenerateContent" in url else (200, "application/json", jres(t))
    if "flashcards" in body and "Extracted text" in txt:   # 🃏 بطاقات من الملزمة
        t = json.dumps([{"q": f"Trial card question {i}?", "a": f"Trial card answer {i}."} for i in (1, 2, 3)])
        return (200, "text/event-stream", sse(t)) if "streamGenerateContent" in url else (200, "application/json", jres(t))
    if "This is a translation, not an explanation" in body:   # 🌐 ترجملي
        t = fake_trl(txt); return (200, "text/event-stream", sse(t)) if "streamGenerateContent" in url else (200, "application/json", jres(t))
    if "CTL-v1" in body:   # 🎛️ المتحكم: أوامر مخترعة — الأسماء توصل @P بس، والـ id والـ k من لقطة الحالة
        try: plain = "\n".join(_strs(json.loads(body)))
        except Exception: plain = body
        ps = re.findall(r"@P\d+", txt); ann = re.search(r'"announcements":\[\{"id":"([^"]+)"', plain); ek = re.search(r'"k":"([^"]+~\d{4}-\d{2}-\d{2})"', plain)
        d = lambda n: (datetime.now(BG) + timedelta(days=n)).strftime("%Y-%m-%d")
        acts = ([{"type": "perm", "p": ps[-1], "on": True}, {"type": "role", "p": ps[-1], "role": "leader", "group": "A1"}] if ps else []) + [
            {"type": "switch", "k": "league", "on": True}, {"type": "note", "text": "Trial: تنبيه من المتحكم", "until": d(1)},
            {"type": "job", "at": d(2) + "T08:00", "k": "reg", "on": False}, {"type": "auto", "k": "sum", "on": True, "h": 21},
            *([{"type": "pin", "id": ann.group(1), "on": True}] if ann else []), *([{"type": "exam", "op": "move", "k": ek.group(1), "start": d(4)}] if ek else []),
            {"type": "role", "p": "@P99", "role": "admin"}]
        t = json.dumps({"reply": f"Trial: تمام — {ps[-1] if ps else 'ماكو اسم'} جاهز، دوس على كل كارت.", "actions": acts}, ensure_ascii=False)
    elif "grade these items" in txt:   # 🤖 صحّحلي: كل جواب ← درجة وسطر
        out = {}
        for i in re.findall(r'"id":\s*"(\d+:\d+)"', txt):
            out[i] = {"m": 1, "why": "صح — Trial answer بالضبط."} if i.endswith(":0") else {"m": 0.5, "why": "ناقص: ذكرت نص الـ Trial use بس."}
        t = json.dumps(out, ensure_ascii=False)
    else: t = ELI_TXT
    return (200, "text/event-stream", sse(t)) if "streamGenerateContent" in url else (200, "application/json", jres(t))

# ⏰ Date وهمي: الوقت الحقيقي + globalThis.__trialOff (ملّي ثانية). التوقيت نفسه بغداد (Emulation.setTimezoneOverride)
CLOCK_JS = """(() => { if (globalThis.__trialClk) return; globalThis.__trialClk = 1; const RD = Date; globalThis.__trialOff = %d; const now = () => RD.now() + (globalThis.__trialOff || 0);
  function FD(...a) { if (!new.target) return new RD(now()).toString(); return a.length ? new RD(...a) : new RD(now()); }
  FD.prototype = RD.prototype; FD.now = now; FD.parse = RD.parse; FD.UTC = RD.UTC; globalThis.Date = FD; })();"""
BG = timezone(timedelta(hours=3))   # بغداد: +3 طول السنة (ما بيها توقيت صيفي)
def bg_at(h, m, s=0):   # ساعة بغداد من اليوم ← ملّي ثانية
    d = datetime.now(BG).date(); return int(datetime(d.year, d.month, d.day, h, m, s, tzinfo=BG).timestamp() * 1000)

class Page:
    def __init__(self, B, ctx, dark=False, fonts=True):
        self.B, self.errs, self.ai_calls, self.ai_posts, self.fonts, self.raw = B, [], [], [], fonts, {}
        self.tid = B.cdp.call("Target.createTarget", {"url": "about:blank", "browserContextId": ctx})["targetId"]
        self.sid = B.cdp.call("Target.attachToTarget", {"targetId": self.tid, "flatten": True})["sessionId"]
        B.pages[self.sid] = self
        for m, p in [("Page.enable", None), ("Runtime.enable", None), ("Network.enable", None),
                     ("Emulation.setDeviceMetricsOverride", {"width": W, "height": H, "deviceScaleFactor": 2, "mobile": True}),
                     ("Emulation.setTimezoneOverride", {"timezoneId": "Asia/Baghdad"}),
                     ("Emulation.setEmulatedMedia", {"features": [{"name": "prefers-color-scheme", "value": "dark" if dark else "light"}]}),
                     ("Fetch.enable", {"patterns": [{"urlPattern": "https://*", "requestStage": "Request"}]})]:
            B.cdp.call(m, p, self.sid)
    def ai(self, rq): self.ai_calls.append(rq.get("url", "")); self.ai_posts.append(rq.get("postData") or ""); return fake_ai(rq)
    def clock(self, at_ms):   # ⏰ ساعة وهمية للصفحة (Date.now و new Date) — تتحرك بدون إعادة تحميل، والصفحة تبقى بنفس بياناتها
        off = int(at_ms - time.time() * 1000)
        if not getattr(self, "_clk", False):
            self.B.cdp.call("Page.addScriptToEvaluateOnNewDocument", {"source": CLOCK_JS % off}, self.sid); self._clk = True
        try: self.js(CLOCK_JS % off + f"; globalThis.__trialOff = {off}; 1")   # الصفحة المفتوحة هسه هم (مو بس اللي تنفتح بعدين)
        except TrialError: pass
    def js(self, expr, timeout=45):
        r = self.B.cdp.call("Runtime.evaluate", {"expression": expr, "awaitPromise": True, "returnByValue": True, "userGesture": True}, self.sid, timeout)
        if r.get("exceptionDetails"):
            d = r["exceptionDetails"]; raise TrialError(f"JS: {(d.get('exception') or {}).get('description') or d.get('text')}"[:300])
        return (r.get("result") or {}).get("value")
    def pump(self, t): self.B.cdp.pump(t)
    def goto(self, path):
        self.B.cdp.call("Page.navigate", {"url": self.B.base + path}, self.sid)
        self.wait("document.readyState === 'complete'", 30, f"الصفحة {path} ما انفتحت")
    def wait(self, cond, t=15, what=""):
        end = time.time() + t
        while True:
            try: ok = self.js(f"(() => {{ try {{ return !!({cond}); }} catch (e) {{ return false; }} }})()", 15)
            except TrialError: ok = False
            if ok: return
            if time.time() > end:
                try: st = self.js("location.pathname + location.search + ' | ' + (document.body ? document.body.innerText.replace(/\\s+/g, ' ').trim().slice(0, 140) : '(no body)')", 5)
                except Exception as e: st = f"(?) {e}"
                raise TrialError(f"{what or 'ما صار: ' + cond[:90]} [{st}]" + (f" — أخطاء: {' | '.join(self.errs)[:200]}" if self.errs else ""))
            self.pump(0.15)
    def click(self, sel, what=""):
        ok = self.js(f"(() => {{ const e = document.querySelector({json.dumps(sel)}); if (!e) return false; e.scrollIntoView({{ block: 'center' }}); e.click(); return true; }})()")
        if not ok: raise TrialError(f"ماكو: {what or sel}")
        self.pump(0.25)
    def text(self, sel): return self.js(f"(() => {{ const e = document.querySelector({json.dumps(sel)}); return e ? e.innerText.replace(/\\s+/g, ' ').trim() : null; }})()")
    def count(self, sel): return self.js(f"document.querySelectorAll({json.dumps(sel)}).length")
    def overflow(self): return self.js("Math.max(document.documentElement.scrollWidth, document.body ? document.body.scrollWidth : 0) - innerWidth")
    def shot(self, name):
        if not SHOTS: return
        os.makedirs(SHOTS, exist_ok=True)
        try: self.js("new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(() => r(1))); setTimeout(() => r(0), 400); })", 5)   # إطار جديد مرسوم (مو قديم)
        except TrialError: pass
        d = self.B.cdp.call("Page.captureScreenshot", {"format": "jpeg", "quality": 72}, self.sid)["data"]
        open(os.path.join(SHOTS, name + ".jpg"), "wb").write(base64.b64decode(d))
    def offline(self, on):
        self.B.cdp.call("Network.emulateNetworkConditions", {"offline": on, "latency": 0, "downloadThroughput": -1, "uploadThroughput": -1}, self.sid)
    def errors(self, where):
        if self.errs: raise TrialError(f"خطأ JS ({where}): " + " | ".join(dict.fromkeys(self.errs))[:400])
    def culprits(self):   # العناصر اللي طالعة برّا عرض الشاشة (مو جوّه شريط يتمرر)، الأعلى بس
        return self.js("""(() => { const W = innerWidth, out = [];
          const clip = (e) => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o !== 'visible') return true; } return false; };
          const bad = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > W + 1 || r.left < -1) && getComputedStyle(e).position !== 'fixed' && !clip(e); };
          for (const e of document.querySelectorAll('body *')) { if (!bad(e) || (e.parentElement && e.parentElement !== document.body && bad(e.parentElement))) continue;
            const r = e.getBoundingClientRect(); out.push(e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\\s+/).slice(0, 3).join('.') : '') + ` [${Math.round(r.left)}→${Math.round(r.right)}] «${(e.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 40)}»`);
            if (out.length >= 5) break; }
          return out; })()""")
    def no_scroll(self, where):
        self.js("document.fonts ? document.fonts.ready.then(() => 1) : 1", 20)   # الخط الحقيقي يتحمّل أول (مثل تلفون الطالب)
        o = self.overflow()
        if o is not None and o > 1: raise TrialError(f"تمرير عرضي {o}px بحجم التلفون ({where}): " + " | ".join(self.culprits() or [])[:400])

# ---------------- مساعدات الرحلات ----------------
def login(p, role="student"):
    p.goto("/?demo"); p.wait("document.querySelector('#g')", 25, "واجهة الدخول ما طلعت")
    p.click("#g", "زر الدخول التجريبي"); p.wait("document.querySelector('[data-tab=feed]')", 25, "المنصة ما انفتحت بعد الدخول")
    want = {"student": "طالب", "rep": "ممثل"}[role]
    for _ in range(8):
        if want in (p.text("#demo-role") or ""): break
        p.click("#demo-role", "زر تبديل الدور"); p.pump(0.35)
    if want not in (p.text("#demo-role") or ""): raise TrialError(f"ما كدرت أبدّل الدور لـ {want}")
    # 🤖 الذكاء الاصطناعي الوهمي: مفتاح تجربة بالتلفون (الطالب) وبالإعدادات (الكادر)
    p.js("""(async () => { const st = await import('/js/state.js');
        localStorage.setItem('mucom50.aicfg', JSON.stringify({ t: Date.now(), d: { key: 'TRIAL', model: 'gemini-flash-latest' } }));
        await st.S.api.set('config/ai', { key: 'TRIAL', model: 'gemini-flash-latest' }); (await import('/js/ai.js')).resetAI(); return 1; })()""")
def seed(p, path, data):
    p.js(f"(async () => {{ const st = await import('/js/state.js'); await st.S.api.set({json.dumps(path)}, {json.dumps(data, ensure_ascii=False)}); return 1; }})()")
def pub(p, data): p.js(f"(async () => {{ const st = await import('/js/state.js'); Object.assign(st.S.pub, {json.dumps(data, ensure_ascii=False)}); return 1; }})()")
def close_sheet(p): p.js("(async () => { const ui = await import('/js/ui.js'); ui.closeSheet(); return 1; })()"); p.pump(0.4)
def view_ready(p, what):
    p.wait("(() => { const v = document.getElementById('view'); return v && !v.querySelector('.skel') && !document.querySelector('.zp') && v.innerText.trim().length > 15; })()", 20, f"{what}: الصفحة ما انرسمت")

# ---------------- محتوى التجربة (مخترع) ----------------
BID = "trial__theory__T1"
QS = [{"id": f"tq{i}", "q": f"Trial question {i}: pick the right trial option.", "o": [f"Trial option {L}{i}" for L in "ABCD"], "a": 1, "x": "Trial explanation.",
       "lv": 1, "src": "", "lecId": "", "lecTitle": "Trial lecture", "by": "trial"} for i in (1, 2, 3)]
QS[2]["a"] = 2
ELIQ = {
    "tq1": {"t": ELI_TXT, "o": ["Trial: هذا غلط لأن A1 للشي الثاني.", "Trial: هذا الصح لأن B1 هو المطلوب.", "Trial: C1 مو هنا.", "Trial: D1 مو هنا."],
            "k": "Trial: لا تخلط A1 ويا B1.", "a": 1, "h": "x", "m": "trial", "r": 1},
    "tq2": {"t": ELI_TXT, "o": ["Trial A2.", "Trial B2.", "Trial C2.", "Trial D2."], "a": 1, "bad": 1, "fix": "Trial: الأرجح الصح Trial option C2.", "h": "x", "m": "trial", "r": 1},
    "tq3": {"t": "💡 الفكرة: شرح قديم ما لازم يطلع (الجواب تغيّر).\n🍎 تخيّل: قديم.\n🧠 حتى تنطبع: قديم.", "o": ["x", "y", "z", "w"], "a": 0, "h": "x", "m": "trial", "r": 1},
}
ALTQ = {   # 🔁 «جرّبها بسؤال ثاني» (aiprep.py ← qbank/_eli_alt.<حزمة>)؛ tq3 قديم (الجواب تغيّر بعده) ← ما يطلع
    "tq1": {"t": "Trial alternative stem 1: which trial choice fits?", "o": ["Trial alt W", "Trial alt R", "Trial alt X", "Trial alt Y"], "a": 1,
            "x": "Trial: هذا الصح لأن الفكرة نفسها.", "a0": 1, "h": "x", "m": "trial", "r": 1},
    "tq3": {"t": "Old trial alternative.", "o": ["a1", "b1", "c1", "d1"], "a": 0, "x": "قديم", "a0": 0, "h": "x", "m": "trial", "r": 1},
}
HUB = {"id": "tr1", "title": "Trial practical", "labs": {"1": "Trial lab"},
       "spot": [{"k": "t1", "lab": 1, "q": ["Name trial item T1.", "Trial use of T1?"], "a": ["Trial answer T1", "Trial use T1: the full use"], "imp": "1"},
                {"k": "t2", "lab": 1, "q": ["Name trial item T2."], "a": ["Trial answer T2"]},
                {"k": "t3", "lab": 1, "q": ["Name trial item T3."], "a": ["Trial answer T3"]}],
       "oral": [{"k": "o1", "br": "bac", "lab": 1, "q": "Trial oral question?", "a": "Trial oral answer: point one · point two."}],
       "steps": [], "hint": "", "hints": {}, "focus": [], "vids": [], "bench": None}
# 📜 أسئلة السنوات السابقة (مخترعة): صورة من «الملف» بنص الملف + Oral من الملف + Oral من الخانة إجا قبل (pq بس) + نص الملزمة (fix)
HUB_PQ = {"id": "tr2", "title": "Trial practical 2", "labs": {"1": "Trial lab"},
          "spot": [{"k": "ty1", "lab": 1, "q": ["Trial past question as written?"], "a": ["Trial past answer as written"], "pq": 1, "y49": 1,
                    "fix": "Trial file says X. Trial handout: «Trial handout sentence»."},
                   {"k": "tz1", "lab": 1, "q": ["Name trial item Z."], "a": ["Trial answer Z"]}],
          "oral": [{"k": "tyo1", "br": "bac", "lab": 1, "q": "Trial past oral as written?", "a": "Trial past oral answer as written", "pq": 1, "y49": 1},
                   {"k": "tpo1", "br": "bac", "lab": 1, "q": "Trial hub oral on the same topic?", "a": "Trial hub oral answer", "pq": 1}],
          "steps": [], "hint": "", "hints": {}, "focus": [], "vids": [], "bench": None}

# ---------------- الرحلات ----------------
J = {}
def journey(name, title):
    def deco(f): J[name] = (title, f); return f
    return deco

TABS = ["lectures", "qbank", "feed", "info", "study"]
def tabs_round(p, tag, admin=False):
    for t in TABS + (["admin"] if admin else []):
        p.click(f'[data-tab="{t}"]', f"خانة {t}")
        view_ready(p, f"خانة {t}"); p.pump(0.3)
        p.no_scroll(f"خانة {t}{tag}"); p.shot(f"tabs_{t}{tag}")
    p.click("#t-me", "حسابي"); view_ready(p, "حسابي"); p.no_scroll(f"حسابي{tag}"); p.shot(f"tabs_me{tag}")

@journey("tabs", "الدخول وكل الخانات (طالب وممثل، فاتح وليلي)")
def j_tabs(B, ctx):
    p = Page(B, ctx); login(p, "student"); tabs_round(p, ""); p.errors("خانات الطالب")
    # 🧾 ورقة تنسد وثانية تنفتح بسرعة والإطارات ثقيلة (تلفون بطيء / مدينة بابل 3D): الثانية لازم تبقى (مو «مفتوحة» فارغة والصفحة مقفولة)
    p.js("""(async () => { const ui = await import('/js/ui.js'); ui.openSheet('<p>Trial sheet one</p>'); await new Promise((r) => setTimeout(r, 300));
      let heavy = true; const loop = () => { if (!heavy) return; const t = performance.now(); while (performance.now() - t < 260) {} requestAnimationFrame(loop); }; requestAnimationFrame(loop);
      ui.closeSheet(); await new Promise((r) => setTimeout(r, 60)); ui.openSheet('<p id="tr-sh2">Trial sheet two</p>'); setTimeout(() => { heavy = false; }, 1200); return 1; })()""")
    p.pump(1.6); p.wait("document.querySelector('#sheet-root.open #tr-sh2')", 4, "ورقة انفتحت بعد ما انسدّت وحدة: انمسحت وبقت «مفتوحة» فارغة (سباق التنظيف)")
    close_sheet(p)
    # تنبيه (ما يوكّف النشر): إذا خطوط Google ما تحمّلت (أول فتحة بدون نت، نت ضعيف) — الخانات بالخط الاحتياطي بدون تمرير عرضي؟
    p3 = Page(B, B.new_ctx(), fonts=False); login(p3, "student")
    for t in TABS:
        p3.click(f'[data-tab="{t}"]'); view_ready(p3, f"خانة {t}"); p3.pump(0.3)
        o = p3.overflow()
        if o and o > 1: B.warns.append(f"بدون خطوط Google: تمرير عرضي {o}px بخانة {t}: " + " | ".join(p3.culprits() or [])[:300])
    p2 = Page(B, B.new_ctx(), dark=True); login(p2, "rep"); tabs_round(p2, " ليلي", admin=True); p2.errors("خانات الممثل بالليلي")
    # «؟» التعليمات تنفتح بكل خانة
    p2.click('[data-tab="qbank"]'); view_ready(p2, "البنك")

@journey("load", "كل ملف JS ينفتح بدون خطأ")
def j_load(B, ctx):
    p = Page(B, ctx); login(p, "rep")
    mods = sorted(os.path.relpath(f, ROOT) for f in glob.glob(os.path.join(ROOT, "js", "*.js")))
    mods = [m for m in mods if m not in CLASSIC and m != "js/write.js"]   # write.js يشتغل بصفحة /write/ (رحلة «دفتري»)
    bad = p.js(f"""(async () => {{ const bad = [];
        for (const m of {json.dumps(mods)}) {{ try {{ await import('/' + m); }} catch (e) {{ bad.push(m + ': ' + String(e && e.message || e).slice(0, 120)); }} }}
        return bad; }})()""", 120)
    if bad: raise TrialError("ملفات ما انفتحت: " + " | ".join(bad)[:500])
    p.pump(1.0); p.errors("فتح الملفات")

@journey("bank", "بنك الأسئلة: «🔎 ليش؟» و«🔁 سؤال ثاني» و🧒 الجاهز وأخطائي ودفتر أغلاطي و🤔 للكادر")
def j_bank(B, ctx):
    p = Page(B, ctx); login(p, "student")
    seed(p, "qbank/" + BID, {"subject": "trial", "kind": "theory", "section": "Trial", "qs": QS})
    seed(p, "qbank/_eli_qb." + BID, {"v": 7, "items": ELIQ}); seed(p, "qbank/_eli_alt." + BID, {"v": 7, "items": ALTQ}); pub(p, {"eliv": 7})
    p.js(f"(async () => {{ (await import('/js/qbank.js')).quiz({json.dumps(QS)}, {{ title: 'Trial', bid: '{BID}', practice: true }}); return 1; }})()")
    p.wait("document.querySelector('#sheet-root .qz [data-o]')", 15, "التمرين ما انفتح")
    p.click('#sheet-root .qz [data-o="0"]', "خيار")
    p.wait("document.querySelector('#sheet-root .qz-ox .qz-ol.ok')", 10, "«🔎 ليش؟» ما طلع بعد الجواب")
    t = p.text("#sheet-root .qz-ox")
    if "Trial option A1" not in t or "Trial option B1" not in t or "فخ" not in t: raise TrialError("«ليش؟» ناقص: " + t[:160])
    p.no_scroll("ليش؟"); p.shot("bank_why")
    # 🔁 نفس الفكرة بسؤال ثاني
    p.wait("document.querySelector('#sheet-root .qz-ox .qz-altb')", 8, "زر «🔁 جرّبها بسؤال ثاني» ما طلع")
    p.click("#sheet-root .qz-ox .qz-altb"); p.wait("document.querySelectorAll('#sheet-root .qz-alto [data-i]').length === 4", 8, "السؤال الثاني ما انفتح")
    p.click('#sheet-root .qz-alto [data-i="1"]', "جواب السؤال الثاني")
    p.wait("document.querySelector('#sheet-root .qz-altv.ok')", 8, "السؤال الثاني ما صحّح الجواب الصح")
    p.no_scroll("السؤال الثاني"); p.shot("bank_alt")
    p.click("#sheet-root .qz .eli-go", "زر 🧒"); p.wait("document.querySelector('#sheet-root .qz .eli-card .eli-i')", 10, "🧒 الجاهز ما طلع")
    p.wait("document.querySelector('#sheet-root .qz .eli-card .eli-ft:not([hidden]) .eli-flag') && document.querySelector('#sheet-root .qz-alt .qz-oft .eli-flag')", 8, "«👎 غلط؟» ما طلع ب🧒 الجاهز أو بالسؤال الثاني")
    # 👎 «غلط؟» تحت «ليش؟»: الطالب يكتب ليش ويرسل ← يوصل لـ«المراجعة» بالبنك
    p.click("#sheet-root .qz-ox > .qz-oft .eli-flag", "«👎 غلط؟» تحت «ليش؟»"); p.wait("document.querySelector('#sheet-root .eli-fbox textarea')", 6, "خانة البلاغ ما انفتحت")
    p.js("(() => { document.querySelector('#sheet-root .eli-fbox textarea').value = 'Trial: the handout says otherwise'; return 1; })()")
    p.no_scroll("بلاغ «غلط؟»"); p.shot("bank_flag")
    p.click("#sheet-root .eli-fbox .eli-fgo", "«إرسال للكادر»"); p.wait("document.querySelector('#sheet-root .eli-fok')", 8, "البلاغ ما وصل")
    flag = p.js("""(async () => { const st = await import('/js/state.js'); const L = await st.S.api.query('questions', { where: [['status', '==', 'pending']], limit: 10 });
        const r = L.find((x) => x.kind === 'report' && x.src === 'ox'); return r ? { bid: r.bid, qid: r.qid, report: r.report, q: r.q, uid: r.uid === st.S.user.uid } : null; })()""")
    if not flag or flag["bid"] != "qb." + BID or flag["qid"] != "tq1" or "Trial: the handout" not in flag["report"] or not flag["q"].startswith("Trial") or not flag["uid"]:
        raise TrialError(f"بلاغ «غلط؟» انحفظ ناقص: {flag}")
    p.click("#sheet-root #qz-next", "التالي"); p.click('#sheet-root .qz [data-o="1"]')
    p.wait("document.querySelector('#sheet-root .qz-ox .qz-obad')", 10, "تنبيه «يشك بالجواب المأشّر» ما طلع")
    p.click("#sheet-root #qz-next", "التالي"); p.click('#sheet-root .qz [data-o="2"]'); p.pump(0.8)
    if p.js("(() => { const d = document.querySelector('#sheet-root .qz-ox'); return d && d.innerHTML.length > 0; })()"): raise TrialError("شرح قديم (الجواب تغيّر بعده) طلع")
    p.pump(0.4)
    if p.count("#sheet-root .qz-altb"): raise TrialError("سؤال ثاني قديم (الجواب تغيّر بعده) طلع")
    p.click("#sheet-root #qz-fin", "إنهاء")
    first = p.js(f"(async () => (await import('/js/qbank.js')).weakFirst({json.dumps(QS)}.concat([{{ id: 'tqN', q: 'n', o: ['a', 'b'], a: 0 }}])).map((q) => q.id).slice(0, 2).join(','))()")
    if not first.startswith("tq1,tqN"): raise TrialError(f"«الأضعف أول» ما رتّب صح: {first} (المفروض اللي غلطت بيه، وبعدين اللي ما حليته)")
    p.click("#sheet-root #qz-rev", "المراجعة")
    p.wait("document.querySelectorAll('#sheet-root .qr .qz-ox .qz-ol').length >= 2", 10, "«ليش؟» ما طلع بالمراجعة")
    close_sheet(p)
    bid = p.js("(() => { const k = Object.keys(localStorage).find((k) => k.startsWith('mucom50.mist.')); const m = k && JSON.parse(localStorage.getItem(k)); const x = m && m.items['qb:tq1']; return x ? x.bid : null; })()")
    if bid != BID: raise TrialError(f"الغلطة انحفظت بدفتر أغلاطي بدون حزمتها ({bid})")
    p.js("(async () => { (await import('/js/mistakes.js')).open(); return 1; })()"); p.wait("document.querySelector('#sheet-root #mbk-go')", 10, "دفتر أغلاطي")
    p.click("#sheet-root #mbk-go"); p.click('#sheet-root .mbk-o [data-o="0"]')
    p.wait("document.querySelector('#sheet-root .qz-ox .qz-ol.ok')", 10, "«ليش؟» ما طلع بدفتر أغلاطي")
    close_sheet(p)
    # 🎯 أخطائي ← «🔁 نفس الأفكار بأسئلة جديدة»
    p.js("(async () => { (await import('/js/qbank.js')).reviewWrong(); return 1; })()")
    p.wait("document.querySelector('#sheet-root #wm-alt')", 10, "«أخطائي» ما عرض «نفس الأفكار بأسئلة جديدة»"); p.click("#sheet-root #wm-alt")
    p.wait("document.querySelector('#sheet-root .qz .lv-tag.alt') && !document.querySelector('#sheet-root #qz-rep')", 10, "أخطائي بالصياغة الثانية ما انفتح صح")
    p.click('#sheet-root .qz [data-o="1"]'); p.wait("document.querySelector('#sheet-root .qz-x')", 8, "جواب أخطائي بالصياغة الثانية ما انكشف")
    p.no_scroll("أخطائي بصياغة ثانية"); close_sheet(p)
    # 🧵 لوحة الأدلة (evidence.js — بكل الأشكال): الغلطة مربوطة بمحاضرتها بخيط، و«راجع هالملف» اختبار عليها بس
    p.js("(async () => { (await import('/js/evidence.js')).open(); return 1; })()")
    p.wait("document.querySelector('#sheet-root.open .evb .evb-file') && document.querySelector('#sheet-root.open .evb-str path')", 10, "«🧵 لوحة الأدلة» ما ربطت الغلطة بمحاضرتها (أو الخيط ما انرسم)")
    p.click("#sheet-root.open .evb-file", "ملف بلوحة الأدلة"); p.wait("document.querySelector('#sheet-root.open .evb-open:not([hidden]) [data-rv]')", 6, "ملف اللوحة ما انفتح أو ما بيه «راجع هالملف»")
    p.no_scroll("لوحة الأدلة"); p.shot("bank_evidence")
    p.click("#sheet-root.open [data-rv]", "«راجع هالملف»"); p.wait("document.querySelector('#sheet-root.open .qz [data-o]')", 8, "«راجع هالملف» ما فتح اختبار على الغلطة")
    close_sheet(p)
    # ⌨️ لوحة المفاتيح (لابتوب): «B» يختار الخيار الثاني، و Enter يمشي للتالي
    p.js(f"(async () => {{ (await import('/js/qbank.js')).quiz({json.dumps(QS)}, {{ title: 'Trial keys', bid: '{BID}', practice: true, track: false }}); return 1; }})()")
    p.wait("document.querySelector('#sheet-root.open .qz [data-o]')", 10, "اختبار المفاتيح ما انفتح"); p.pump(0.3)
    key = lambda k: p.js(f"(() => {{ document.body.dispatchEvent(new KeyboardEvent('keydown', {{ key: {json.dumps(k)}, bubbles: true }})); return 1; }})()")
    first = p.text("#sheet-root .qz .qz-q"); key("b"); p.pump(0.3)
    if not p.count("#sheet-root .qz-opts [data-o].ok, #sheet-root .qz-opts [data-o].bad"): raise TrialError("زر «B» بالكيبورد ما اختار جواب")
    key("Enter"); p.pump(0.3)
    if p.text("#sheet-root .qz .qz-q") == first: raise TrialError("Enter بالكيبورد ما مشى للسؤال الجاي")
    close_sheet(p)
    if p.ai_calls: raise TrialError(f"البنك صرف طلبات ذكاء اصطناعي ({len(p.ai_calls)}) — لازم كله من الجاهز")
    p.errors("البنك")
    # 🤔 للكادر: «✏️ صلّحه» (يتحدّث البنك) و«✓ الجواب صح» (يشيل التحذير)
    p2 = Page(B, B.new_ctx()); login(p2, "rep")
    seed(p2, "qbank/" + BID, {"subject": "trial", "kind": "theory", "section": "Trial", "qs": QS})
    seed(p2, "qbank/_eli_qb." + BID, {"v": 7, "items": {**ELIQ, "tq1": {**ELIQ["tq1"], "bad": 1, "fix": "Trial doubt"}}})
    seed(p2, "qbank/_eli_doubt", {"v": 7, "items": [{"b": BID, "id": "tq2", "q": QS[1]["q"], "o": QS[1]["o"], "a": 1, "fix": "Trial fix"},
                                                  {"b": BID, "id": "tq1", "q": QS[0]["q"], "o": QS[0]["o"], "a": 1, "fix": "Trial doubt"}]}); pub(p2, {"eliv": 7})
    p2.click('[data-tab="qbank"]'); p2.wait("document.querySelector('#q-dbt')", 10, "قائمة 🤔 ما طلعت للكادر")
    p2.click("#q-dbt"); p2.wait("document.querySelector('#sheet-root .qb-dl li.mk')", 8, "قائمة 🤔 ما انفتحت"); p2.no_scroll("قائمة 🤔"); p2.shot("bank_doubts")
    p2.click('#sheet-root article[data-n="0"] [data-fix]', "«✏️ صلّحه»")
    p2.click('#sheet-root article[data-n="0"] li[data-i="2"]'); p2.click('#sheet-root article[data-n="0"] li[data-i="2"]', "تأكيد الجواب الصح")
    p2.wait("document.querySelector('#sheet-root article[data-n=\"0\"] .qb-dlok')", 10, "«✏️ صلّحه» ما خلص")
    p2.click('#sheet-root article[data-n="1"] [data-ok]', "«✓ الجواب صح»"); p2.wait("document.querySelector('#sheet-root article[data-n=\"1\"] .qb-dlok')", 10, "«✓ الجواب صح» ما خلص")
    st = p2.js(f"""(async () => {{ const st = await import('/js/state.js'); const b = await st.S.api.get('qbank/{BID}'), e = await st.S.api.get('qbank/_eli_qb.{BID}'), d = await st.S.api.get('qbank/_eli_doubt');
        return [b.qs.find((q) => q.id === 'tq2').a, e.items.tq1.ok, e.items.tq1.bad, d.items.length]; }})()""")
    if st != [2, 1, 0, 0]: raise TrialError(f"التصليح ما انحفظ صح (الجواب، ✓، التحذير، القائمة) = {st}")
    close_sheet(p2); p2.pump(0.3)
    if p2.count("#q-dbt"): raise TrialError("زر 🤔 بقى بعد ما خلصت القائمة")
    p2.errors("قائمة 🤔")
    # 👎 البلاغ بـ«المراجعة»: «♻️ امسح الشرح» ← ينمسح من الجاهز (ويتجهّز من جديد بالليل) والبلاغ يختفي
    seed(p2, "questions/trialflag1", {"kind": "report", "src": "ox", "report": flag["report"], "qid": "tq1", "bid": "qb." + BID, "q": flag["q"], "uid": "trial-student",
                                      "authorName": "Trial Student", "status": "pending", "createdAt": int(time.time() * 1000) - 5400000})
    seed(p2, "questions/trialflag2", {"kind": "report", "src": "ox", "report": "Trial crafted", "qid": "0", "bid": "doubt", "q": "Trial", "uid": "trial-student",
                                      "authorName": "Trial Student", "status": "pending", "createdAt": int(time.time() * 1000) - 600000})
    p2.click("#q-review", "«المراجعة»"); p2.wait("document.querySelectorAll('#sheet-root [data-wipe]').length === 2", 10, "بلاغ «غلط؟» ما طلع بالمراجعة")
    p2.js("(() => { const d = document.querySelector('#sheet-root details.rv-ai'); d.open = true; d.dispatchEvent(new Event('toggle')); return 1; })()")
    p2.wait("(document.querySelector('#sheet-root details.rv-ai .rv-ai-b') || {}).innerText?.includes('A1 للشي الثاني')", 8, "«👀 شوف الشرح الحالي» ما عرض الشرح اللي انبلّغ عليه")
    p2.no_scroll("المراجعة"); p2.shot("bank_review_flag")
    if p2.count('#sheet-root [data-wipe="trialflag2"] ~ [data-fix]') or not p2.count('#sheet-root [data-wipe="trialflag1"] ~ [data-fix]'): raise TrialError("«فتح السؤال» لازم يطلع لبلاغ سؤال البنك بس")
    for _ in range(2): p2.click('#sheet-root [data-wipe="trialflag2"]', "بلاغ بمكان مو شرح"); p2.pump(0.3)
    p2.pump(0.4); p2.click('#sheet-root [data-wipe="trialflag1"]', "«♻️ امسح الشرح»")
    if p2.count('#sheet-root [data-wipe="trialflag1"]') and "متأكد" not in p2.text('#sheet-root [data-wipe="trialflag1"]'): raise TrialError("«♻️ امسح الشرح» لازم يطلب ضغطة ثانية للتأكيد")
    p2.click('#sheet-root [data-wipe="trialflag1"]', "تأكيد «♻️ امسح الشرح»"); p2.wait("!document.querySelector('#sheet-root [data-wipe=\"trialflag1\"]')", 10, "«♻️ امسح الشرح» ما خلص")
    st = p2.js(f"""(async () => {{ const st = await import('/js/state.js'); const e = await st.S.api.get('qbank/_eli_qb.{BID}'), d = await st.S.api.get('qbank/_eli_doubt'), r = await st.S.api.get('questions/trialflag1');
        return ['tq1' in e.items, 'tq2' in e.items, Array.isArray(d.items), !!r, !!document.querySelector('#sheet-root [data-wipe="trialflag2"]')]; }})()""")
    if st != [False, True, True, False, True]: raise TrialError(f"«♻️ امسح الشرح» ما اشتغل صح (tq1 انمسح، tq2 باقي، قائمة الشك سليمة، البلاغ انشال، البلاغ المزوّر ما سوّى شي) = {st}")
    p2.errors("مراجعة البلاغات")
    # 📊 تغطية البنك (للكادر): موضوع بيه أسئلة و«ليش؟» من أرقام الليل، والمواضيع اللي بيها محاضرات بلا أسئلة ← «➕ سؤال»
    close_sheet(p2)
    cv = p2.js("""(async () => { const st = await import('/js/state.js'), qb = await import('/js/qbank.js');
        const subs = (await st.getSubjects()).filter((x) => x.stage === st.currentStage());
        for (const sub of subs.slice(0, 1)) {
          for (const [k, sec] of [['trlecA', 'Trial topic A'], ['trlecB', 'Trial topic B']])
            await st.S.api.set('lectures/' + k, { subject: sub.id, number: k === 'trlecA' ? 91 : 92, title: 'Trial lecture ' + sec, lecturer: 'Trial', kind: 'theory', section: sec, date: Date.now() - 864e5, links: [], target: 'all', createdBy: 'trial', createdAt: Date.now() - 864e5 });
          const L = (await st.getLecturesOf(sub.id, true)).filter((l) => l.kind === 'theory');
          const secs = [...new Set(L.map((l) => (l.section || '').trim() || 'عام'))]; secs.sort((x, y) => (x === 'Trial topic A' ? -1 : y === 'Trial topic A' ? 1 : 0)); if (secs.length < 2) continue;
          const id = qb.bundleId(sub.id, 'theory', secs[0]);
          await st.S.api.set('qbank/_index', { subjects: { [sub.id]: { b: { [id]: { kind: 'theory', section: secs[0], n: 3 } } } }, papers: { pp__trialcov: { s: sub.id, t: 'mid', y: '2025', ti: '', k: 'theory', n: 4 } } });
          await st.S.api.set('qbank/_eli_stats', { at: Date.now() - 36e5, g: { ['qb~' + id]: { n: 3, t: 3, lite: 1, r: 2, skip: 0, bad: 0 }, ['alt~' + id]: { n: 3, t: 2 }, 'qb~pp__trialcov': { n: 4, t: 4, lite: 0, r: 4 } } });
          Object.keys(localStorage).filter((k) => k.startsWith('mucom50.qidx')).forEach((k) => localStorage.removeItem(k));
          return { sec: secs[0], gaps: secs.length - 1 }; }
        return null; })()""")
    if not cv: raise TrialError("بيانات التجربة: ماكو مادة بيها محاضرات نظري بمواضيع مختلفة")
    p2.click('[data-tab="feed"]'); view_ready(p2, "الرئيسية"); p2.click('[data-tab="qbank"]'); view_ready(p2, "البنك")
    p2.click("#q-cov", "«📊 التغطية»"); p2.wait("document.querySelector('#sheet-root .qcv-sum')", 10, "«📊 تغطية البنك» ما انفتحت")
    t = p2.text("#sheet-root .qcv") or ""
    if "🔎 3/3" not in t or "🔁 2" not in t or "1 خفيف" not in t: raise TrialError("التغطية: أرقام «ليش؟» للموضوع ناقصة: " + t[:200])
    if "📜 أوراق الامتحانات السابقة" not in t or "فصلي 2025" not in t or "🔎 4/4" not in t: raise TrialError("التغطية: ورقة الامتحان السابقة ما طلعت")
    z = p2.count("#sheet-root .qcv-t.zero [data-add]")
    if z < cv["gaps"] or f"{z} موضوع" not in (p2.text("#sheet-root .qcv-sum .warn") or "") or "Trial topic B" not in (p2.text("#sheet-root .qcv-t.zero") or "" ) and "Trial topic B" not in t:
        raise TrialError(f"التغطية: المواضيع اللي بلا أسئلة ما طلعت صح ({z})")
    p2.no_scroll("تغطية البنك"); p2.shot("bank_coverage")
    p2.click("#sheet-root .qcv-t.zero [data-add]", "«➕ سؤال»"); p2.wait("document.querySelector('#sheet-root #qf')", 8, "«➕ سؤال» من التغطية ما فتح نموذج السؤال")
    p2.errors("تغطية البنك")

def put_run(p, ans):
    p.js(f"""(async () => {{ const st = await import('/js/state.js'); const uid = st.S.user.uid;
        const run = {{ kind: 'ospe', c: {{ mode: 'ospe', write: true, snd: false, sec: 60 }}, p: 4, ph: 'over', left: 0,
          M: {{ start: 1, end: 4, path: [{{ no: 1, t: 'spot', k: 't1' }}, {{ no: 2, t: 'spot', k: 't2' }}, {{ no: 3, t: 'spot', k: 't3' }}, {{ no: 4, t: 'oral', k: 'o1' }}],
               ans: {json.dumps(ans)}, br: {{}}, mk: null, ai: null, t0: Date.now() - 6e5 }}, v: 1, at: Date.now() }};
        localStorage.setItem('mucom50.spot.run.tr1.' + uid, JSON.stringify(run)); return 1; }})()""")

@journey("ospe", "خانة العملي: التعلّم و🧒، تمرين الـ Oral والصور بـ«🤖 صحّحلي»، والامتحان التجريبي")
def j_ospe(B, ctx):
    p = Page(B, ctx); login(p, "student"); seed(p, "qbank/_spot_tr1", HUB)
    p.js("(async () => { (await import('/js/spot.js')).openSpot('tr1'); return 1; })()")
    p.wait("(() => { const r = document.querySelector('#stn'); return r && !r.querySelector('.skel') && r.innerText.trim().length > 30; })()", 15, "خانة العملي ما انفتحت")
    p.no_scroll("خانة العملي"); p.shot("ospe_home")
    p.js("(async () => { (await import('/js/spot.js')).openSpot('tr1', { to: 'learn:1' }); return 1; })()")
    p.wait("document.querySelectorAll('#sheet-root .eli-go').length >= 3", 15, "أزرار 🧒 ما طلعت بالتعلّم")
    p.click("#sheet-root .eli-go", "🧒"); p.wait("document.querySelector('#sheet-root .eli-card .eli-i')", 15, "🧒 ما شرح")
    if len(p.ai_calls) != 1: raise TrialError(f"🧒 صرف {len(p.ai_calls)} طلب (المفروض 1)")
    p.click("#sheet-root .eli-card .eli-x", "سد الشرح"); p.click("#sheet-root .eli-go"); p.pump(0.8)
    if len(p.ai_calls) != 1: raise TrialError("🧒 نفس الشرح مرة ثانية صرف طلب (المفروض من التلفون)")
    close_sheet(p)
    # 🗣️ تمرين الـ Oral: جواب ← «🤖 صحّحلي» ← الجواب النموذجي + اقتراح «عرفتها/ما عرفتها»
    for to, n_in in (("oral:1", 1), ("spot:1", None)):
        p.js(f"(async () => {{ (await import('/js/spot.js')).openSpot('tr1', {{ to: '{to}' }}); return 1; }})()")
        p.wait("document.querySelector('#sheet-root .stn-in') && document.querySelector('#sheet-root #stn-ai')", 12, f"خانة الجواب ما طلعت بالتمرين ({to})")
        k = p.js("(() => { const L = [...document.querySelectorAll('#sheet-root .stn-in')]; L.forEach((t, i) => { t.value = i ? 'trial use' : 'Trial answer'; t.dispatchEvent(new Event('input', { bubbles: true })); }); return L.length; })()")
        if n_in and k != n_in: raise TrialError(f"التمرين ({to}) بيه {k} خانة (المفروض {n_in})")
        c0 = len(p.ai_calls); p.click("#sheet-root #stn-ai", "«🤖 صحّحلي» بالتمرين")
        p.wait(f"document.querySelectorAll('#sheet-root .os-ain').length === {k} && document.querySelector('#sheet-root .stn-grade [data-g]') && document.querySelector('#sheet-root .stn-a:not([hidden])')", 15, f"«صحّحلي» بالتمرين ما صحّح ({to})")
        if len(p.ai_calls) - c0 != 1: raise TrialError(f"«صحّحلي» بالتمرين صرف {len(p.ai_calls) - c0} طلب (المفروض 1)")
        p.no_scroll(f"تمرين {to}"); p.shot("drill_" + to.split(":")[0])
        p.click('#sheet-root .stn-grade [data-g="1"]', "«✓ عرفتها»"); close_sheet(p)
    put_run(p, {"1": ["Trial answer T1", "trial use"], "2": ["Trial answer T2"], "4": ["Trial oral answer"]})
    p.js("(async () => { (await import('/js/spot.js')).openSpot('tr1', { to: 'resume:run' }); return 1; })()")
    p.wait("document.querySelector('#sheet-root #os-mark')", 15, "الامتحان التجريبي ما رجع من الحفظ"); p.click("#sheet-root #os-mark")
    p.wait("document.querySelector('#sheet-root #os-ai')", 10, "زر «🤖 صحّحلي» ما طلع"); p.no_scroll("ورقة التصحيح")
    n0 = len(p.ai_calls); p.click("#sheet-root #os-ai")
    p.wait("document.querySelectorAll('#sheet-root .os-ain').length === 4", 20, "«صحّحلي» ما حط ملاحظات على الأجوبة الأربعة")
    if len(p.ai_calls) - n0 != 1: raise TrialError(f"«صحّحلي» صرف {len(p.ai_calls) - n0} طلب (المفروض 1 للورقة كلها)")
    tot = p.text("#sheet-root .os-tot") or ""
    if "كلشي مصحح" not in tot: raise TrialError("بعد «صحّحلي» بعد أكو فروع بدون درجة: " + tot)
    p.no_scroll("ملاحظات صحّحلي"); p.shot("ospe_ai")
    close_sheet(p); p.js("(async () => { (await import('/js/spot.js')).openSpot('tr1', { to: 'resume:run' }); return 1; })()")
    p.wait("document.querySelectorAll('#sheet-root .os-ain').length === 4", 12, "ملاحظات «صحّحلي» ما رجعت ويا الورقة")
    close_sheet(p)
    # 📜 أسئلة السنوات السابقة (قاعدة حسن 12/16): الـ Oral = أسئلة الملف حرفياً بس (مو أسئلة الخانة)، والفرق ويا الملزمة يطلع 📖 بنصها — مو «⚠️ غلط»
    seed(p, "qbank/_spot_tr2", HUB_PQ)
    p.js("(async () => { (await import('/js/spot.js')).openSpot('tr2', { to: 'past' }); return 1; })()")
    p.wait("document.querySelector('#sheet-root [data-pq=\"o\"]')", 15, "«📜 أسئلة السنوات السابقة» ما انفتحت")
    t = p.text("#sheet-root") or ""
    if "Oral اللي إجا (1)" not in t: raise TrialError("أسئلة السنوات السابقة: الـ Oral لازم يكون أسئلة الملف بس (1)، طلع: " + t[:160])
    if "وين الملف يختلف عن الملزمة" not in t or "Trial handout sentence" not in t: raise TrialError("أسئلة السنوات السابقة: الفرق ويا الملزمة ما طلع بنصها")
    if "أغلاط بالملف" in t or "مصححة" in t: raise TrialError("أسئلة السنوات السابقة: بعدها تكول «غلط/مصححة» بدل نص الملزمة")
    p.no_scroll("أسئلة السنوات السابقة"); p.shot("ospe_past")
    p.click('#sheet-root [data-pq="o"]', "الـ Oral اللي إجا")
    p.wait("document.querySelector('#sheet-root') && /Trial past oral as written\\?/.test(document.querySelector('#sheet-root').innerText)", 12, "الـ Oral مال الملف ما طلع بنصه")
    if "Trial hub oral" in (p.text("#sheet-root") or ""): raise TrialError("أسئلة السنوات السابقة: طلع سؤال الخانة بدل سؤال الملف")
    close_sheet(p)
    p.errors("خانة العملي")

# 🕗 بيانات امتحان مخترعة بدل data/exams.json (تنحط قبل ما تنفتح الصفحة) — الرحلة ما تعتمد على جدول الفصل الحقيقي
FETCH_EXAMS_JS = r"""(() => { const X = %s, F = window.fetch; window.fetch = function (u) { const s = typeof u === 'string' ? u : (u && u.url) || '';
  if (/(^|\/)data\/exams\.json(\?|$)/.test(s)) return Promise.resolve(new Response(JSON.stringify(X), { headers: { 'content-type': 'application/json' } }));
  return F.apply(this, arguments); }; })();"""

@journey("slots", "🕗 موعد الكروب من تبليغ الفرع: الوجبة ووقتها ونص الكروب الخاص بدل «8:00–10:00» (الرئيسية، الخانة، التوزيع، الخطة، مدينة بابل، دراستي، المساعد) + تبليغ الفرع بالخانة")
def j_slots(B, ctx):
    d = (datetime.now(BG) + timedelta(days=1)).strftime("%Y-%m-%d")   # باچر: الامتحان جاي — الطالب التجريبي كروب A3
    X = {"title": "Trial exams", "note": "", "exams": [{"week": 1, "title": "Trial Practical", "start": d, "end": d, "dist": True,
         "ovr": {"B1": {"date": d, "s": 8, "e": 10, "room": "مختبر الأحياء المجهرية", "b": 1}, "B6": {"date": d, "s": 8, "e": 10, "room": "مختبر الطفيليات", "b": 1},
                 "A3": {"date": d, "s": 10, "e": 12, "room": "مختبر الأحياء المجهرية", "b": 2, "t": "Trial: بعد انتهاء مختبر ثاني", "ts": "Trial: بعد المختبر"},
                 "B5": {"date": d, "s": 9, "e": 12, "room": "مختبر الطفيليات", "b": 2}},
         "batch": {"1": {"n": "Trial الوجبة الأولى", "t": "8:00"}, "2": {"n": "Trial الوجبة الثانية", "t": "Trial: بعد انتهاء الأولى (9:00 تقريباً)", "ts": "9:00 تقريباً"}},
         "notice": {"date": d, "head": "Trial: تبليغ الفرع عن وقت الامتحان.", "items": ["Trial note one.", "Trial note two."]}}]}
    p = Page(B, ctx); B.cdp.call("Page.addScriptToEvaluateOnNewDocument", {"source": FETCH_EXAMS_JS % json.dumps(X, ensure_ascii=False)}, p.sid)
    login(p, "student"); seed(p, "qbank/_spot_tr1", HUB)
    sc = {"scopes": {f"{d}|Trial Practical": {"spot": "tr1", "secs": [], "note": ""}}}
    seed(p, "site/examScope", sc); p.js(f"(async () => {{ (await import('/js/state.js')).cSet('doc.site_examScope', {json.dumps(sc)}); return 1; }})()")
    old = lambda t: "10:00" in t or "12:00" in t   # الساعة القديمة/النهاية ما تنكتب للطالب
    mine, two = "Trial: بعد انتهاء مختبر ثاني", "Trial الوجبة الثانية"
    # 🏠 بطاقة «مهم هسة»
    p.click('[data-tab="info"]'); view_ready(p, "دراستي"); p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية")
    p.wait(f"((document.querySelector('#prcard') || {{}}).innerText || '').includes({json.dumps(mine)})", 15, "بطاقة الخانة بالرئيسية ما بيها وقت الكروب من التبليغ")
    t = p.text("#prcard") or ""
    if old(t) or two not in t: raise TrialError("بطاقة الرئيسية: " + t[:160])
    # 🧫 الخانة: موعدي + «📢 تبليغ الفرع» ← التفاصيل (التبليغ، التوزيع بالوجبات، نص الكروب الخاص)
    p.js("(async () => { (await import('/js/spot.js')).openSpot('tr1'); return 1; })()")
    p.wait("document.querySelector('#stn .px-me') && document.querySelector('#stn .px-upd-b')", 15, "الخانة: موعدي أو زر تبليغ الفرع ما طلع")
    # 📱 آيفون بنوتش (شريط الساعة ~50px): زر ✕ بالخانة (ورقة كاملة) لازم ينزل تحته حتى ينداس
    p.js("(() => { document.documentElement.style.setProperty('--safe-t', '50px'); return 1; })()"); p.pump(0.2)
    xt = p.js("(() => { const x = document.querySelector('#sheet-root .sheet.full > .sheet-x'); return x ? Math.round(x.getBoundingClientRect().top) : -1; })()")
    p.js("(() => { document.documentElement.style.removeProperty('--safe-t'); return 1; })()")
    if xt < 56: raise TrialError(f"زر ✕ بالخانة تحت شريط الساعة بالآيفون (top={xt}px ويّا نوتش 50px)")
    t = p.text("#stn .px-me") or ""
    if mine not in t or old(t): raise TrialError("موعدي بالخانة: " + t[:160])
    p.no_scroll("الخانة (وقت الوجبة)"); p.shot("slots_hub")
    p.click("#stn .px-upd-b", "زر «📢 تبليغ الفرع»")
    p.wait("document.querySelector('#stn #px-s-upd li') && document.querySelector('#stn .px-tb')", 10, "تبليغ الفرع أو عناوين الوجبات ما طلعت بالتفاصيل")
    if "Trial note two." not in (p.text("#stn #px-s-upd") or ""): raise TrialError("تبليغ الفرع ناقص: " + (p.text("#stn #px-s-upd") or "")[:160])
    t = p.text("#stn #px-s-dist") or ""
    for w in ("Trial الوجبة الأولى", two, mine, "9:00 تقريباً"):
        if w not in t: raise TrialError(f"التوزيع ما بيه «{w}»: " + t[:200])
    if old(t): raise TrialError("التوزيع بعده يكتب الساعة القديمة: " + t[:200])
    p.no_scroll("تفاصيل الامتحان (التبليغ والوجبات)"); p.shot("slots_info"); close_sheet(p)
    p.js("(async () => { (await import('/js/spot.js')).openSpot('tr1', { to: 'plan' }); return 1; })()")
    p.wait("document.querySelector('#stn .px-plh')", 10, "خطتي لحد الامتحان ما انفتحت")
    if mine not in (p.text("#stn .px-plh") or ""): raise TrialError("الخطة: " + (p.text("#stn .px-plh") or "")[:160])
    close_sheet(p)
    # 🏛️ «بابِلِم»: مدينة بابل (من زرها بالرئيسية) بيها شريط الامتحان يفتح الخانة، و«رجوع للمنصة» ثم الذهبي
    p.js("(async () => { localStorage.setItem('mucom50.bab.snd', '0'); (await import('/js/skin.js')).setSkin('babylon'); return 1; })()")
    p.wait("document.querySelector('.bab-gate .bg-skip')", 10, "«بابِلِم» ما انفتح (البوابة)")
    p.click(".bab-gate .bg-skip", "«تخطّي»"); p.wait("!document.querySelector('.bab-gate')", 8, "«تخطّي» ما سكّر البوابة")
    p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية بـ«بابِلِم»"); p.click(".hello-gate", "«🏛️ ادخل مدينة بابل»")
    p.wait("document.body.classList.contains('bab-city') && document.querySelector('#bab-city .bc-chip.bc-ex')", 20, "شريط الامتحان العملي ما طلع بمدينة بابل")
    t = p.text("#bab-city .bc-chip.bc-ex") or ""
    if "Trial: بعد المختبر" not in t: raise TrialError("شريط الامتحان بالمدينة ما بيه وقت الكروب: " + t[:160])
    p.click("#bab-city .bc-chip.bc-ex", "شريط الامتحان بالمدينة"); p.wait("document.querySelector('#stn .px-me')", 15, "شريط الامتحان بالمدينة ما فتح الخانة")
    close_sheet(p); p.click('#bab-city [data-bc="exit"]', "«رجوع للمنصة»"); p.wait("!document.body.classList.contains('bab-city')", 8, "«رجوع للمنصة» ما سدّ المدينة")
    p.click('.hello .sk-tog [data-skin="gold"]', "«ذهبي» من الرئيسية")
    p.wait("!document.getElementById('bab-city') && !document.body.classList.contains('bab-on')", 8, "زر «ذهبي» بالرئيسية ما رجّع المنصة")
    # 📚 دراستي ← الامتحانات
    p.click('[data-tab="info"]'); view_ready(p, "دراستي")
    p.js("(async () => { (await import('/js/info.js')).openSec('exams'); return 1; })()")
    p.wait("document.querySelector('#sheet-root #exams .ex')", 10, "قائمة الامتحانات ما انفتحت")
    t = p.text("#sheet-root #exams") or ""
    if f"{two} · {mine}" not in t or old(t): raise TrialError("قائمة الامتحانات: " + t[:200])
    p.no_scroll("قائمة الامتحانات"); close_sheet(p)
    # 🧠 المساعد: وقت الكروب وتبليغ الفرع بسياق الامتحانات
    t = p.js("(async () => (await import('/js/timetable.js')).examsContext())()") or ""
    if "Trial note two." not in t or mine not in t: raise TrialError("سياق المساعد: " + t[-200:])
    p.errors("وقت الوجبة")

@journey("offline", "بدون نت: المنصة تنفتح والدراسة تشتغل")
def j_offline(B, ctx):
    p = Page(B, ctx); login(p, "student")
    p.js("(async () => { await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }); return 1; })()")
    p.wait("navigator.serviceWorker.controller", 40, "الـ service worker ما مسك الصفحة")
    ok = p.js("(async () => { for (let i = 0; i < 60; i++) { for (const k of await caches.keys()) if (/^mucom50-v/.test(k) && await (await caches.open(k)).match('__man')) return 1; await new Promise((r) => setTimeout(r, 500)); } return 0; })()", 40)
    if not ok: raise TrialError("النسخة ما انحفظت كاملة ومفحوصة بالتلفون (__man) — الفتح الفوري ما يشتغل")
    for _ in range(80):
        n = p.js("(async () => { const k = (await caches.keys()).find((x) => /^mucom50-v\\d+$/.test(x)); return k ? (await (await caches.open(k)).keys()).length : 0; })()")
        if n and n >= 100: break
        p.pump(0.5)
    else: raise TrialError(f"الـ service worker خزن {n} ملف بس")
    for t in TABS: p.click(f'[data-tab="{t}"]'); view_ready(p, f"{t} بالنت")
    # حزمة بالبنك + «ليش؟» إلها حتى «📥 جهّز» ينزّلها — وبدون نت نجرّب البحث و«ليش؟» و«👎 غلط؟»
    p.js(f"""(async () => {{ const st = await import('/js/state.js'); const sub = (await st.getSubjects()).filter((x) => x.stage === st.currentStage())[0];
        await st.S.api.set('qbank/_index', {{ subjects: {{ [sub.id]: {{ b: {{ '{BID}': {{ kind: 'theory', section: 'Trial', n: {len(QS)} }} }} }} }} }});
        await st.S.api.set('qbank/{BID}', {{ subject: sub.id, kind: 'theory', section: 'Trial', qs: {json.dumps(QS)} }});
        await st.S.api.set('qbank/_eli_qb.{BID}', {{ v: 7, items: {json.dumps(ELIQ, ensure_ascii=False)} }}); Object.assign(st.S.pub, {{ eliv: 7 }});
        Object.keys(localStorage).filter((k) => k.startsWith('mucom50.qidx')).forEach((k) => localStorage.removeItem(k)); return 1; }})()""")
    # «📥 جهّز الدراسة بدون نت» من حسابي
    p.click("#t-me", "حسابي"); view_ready(p, "حسابي"); p.click("#off-go", "زر «📥 جهّز»")
    p.wait("document.querySelector('#offp-go')", 10, "لوحة «📥 جهّز» ما انفتحت"); p.click("#offp-go", "ابدي التجهيز")
    p.wait("(() => { const t = (document.querySelector('#offp-pt') || {}).textContent || ''; return t.startsWith('✅') || t.includes('انگطع'); })()", 60, "التجهيز ما خلص")
    if "انگطع" in (p.text("#offp-pt") or ""): raise TrialError("«📥 جهّز» انگطع: " + p.text("#offp-pt"))
    close_sheet(p)
    B.server(False); p.offline(True)
    try:
        p.goto("/?demo"); p.wait("document.querySelector('#g')", 25, "بدون نت: المنصة ما انفتحت (الـ service worker)")
        p.click("#g"); p.wait("document.querySelector('[data-tab=feed]')", 25, "بدون نت: الدخول ما اشتغل")
        if "تعذر تحميل التطبيق" in (p.js("document.body.innerText") or ""): raise TrialError("بدون نت: طلعت «تعذر تحميل التطبيق»")
        for t in ("lectures", "qbank", "info", "study"):
            p.click(f'[data-tab="{t}"]'); view_ready(p, f"{t} بدون نت"); p.no_scroll(f"{t} بدون نت")
        p.shot("offline_study")
        # ❓ البحث بأسئلة البنك بدون نت (من اللي نزّله «جهّز») ← السؤال و«🔎 ليش؟» ← «👎 غلط؟» يگول يحتاج نت
        p.click("#t-search", "🔎 البحث (بدون نت)"); p.wait("document.querySelector('#sheet-root #sq')", 8, "البحث ما انفتح بدون نت")
        p.js("(() => { const i = document.querySelector('#sheet-root #sq'); i.value = 'Trial question 1'; i.dispatchEvent(new Event('input')); return 1; })()")
        p.wait("document.querySelector('#sheet-root #sqq [data-qi]')", 10, "بدون نت: البحث ما لگى أسئلة البنك المحفوظة")
        p.click("#sheet-root #sqq [data-qi]", "سؤال من البحث (بدون نت)"); p.wait("document.querySelector('#sheet-root .qz [data-o]')", 10, "بدون نت: السؤال ما انفتح")
        p.click('#sheet-root .qz [data-o="0"]'); p.wait("document.querySelector('#sheet-root .qz-ox .qz-ol.ok')", 10, "بدون نت: «🔎 ليش؟» ما طلع (لازم ينزل ويا «جهّز»)")
        p.click("#sheet-root .qz-ox > .qz-oft .eli-flag", "«👎 غلط؟» (بدون نت)"); p.wait("document.querySelector('#sheet-root .eli-fbox')", 6, "بدون نت: خانة البلاغ ما انفتحت")
        p.click("#sheet-root .eli-fbox .eli-fgo", "«إرسال للكادر» (بدون نت)"); p.pump(0.4)
        if p.count("#sheet-root .eli-fok"): raise TrialError("بدون نت: البلاغ گال «وصل» وهو ما انرسل")
        close_sheet(p)
    finally: p.offline(False); B.server(True)
    p.errors("بدون نت")

def trial_pdf(lines=None):   # ملزمة تجربة صغيرة (صفحة وحدة، كلام مخترع) — PDF مكتوب باليد
    lines = lines or ["Trial handout - Lab 1", "Trial fact one: item T1 grows on the trial agar.", "Trial fact two: item T2 is the trial answer.", "Trial fact three: the trial stain is purple."]
    txt = "BT /F1 18 Tf 60 770 Td (" + lines[0] + ") Tj /F1 13 Tf" + "".join(f" 0 -34 Td ({l}) Tj" for l in lines[1:]) + " ET"
    objs = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
            "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
            f"<< /Length {len(txt)} >>\nstream\n{txt}\nendstream", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"]
    out, offs = "%PDF-1.4\n", []
    for i, o in enumerate(objs, 1): offs.append(len(out)); out += f"{i} 0 obj\n{o}\nendobj\n"
    x = len(out); out += f"xref\n0 {len(objs) + 1}\n0000000000 65535 f \n" + "".join(f"{o:010d} 00000 n \n" for o in offs)
    return (out + f"trailer\n<< /Size {len(objs) + 1} /Root 1 0 R >>\nstartxref\n{x}\n%%EOF\n").encode("latin-1")

@journey("reader", "«دفتري» داخل المنصة: ملزمة، 🧒 الصفحة كلها، و«🃏 سوّيها بطاقات» لدفتر أغلاطي")
def j_reader(B, ctx):
    p = Page(B, ctx); login(p, "student")
    b64 = base64.b64encode(trial_pdf()).decode()
    p.js(f"(async () => {{ const b = Uint8Array.from(atob('{b64}'), (c) => c.charCodeAt(0)); (await import('/js/reader.js')).openFile(new File([b], 'Trial handout.pdf', {{ type: 'application/pdf' }})); return 1; }})()")
    p.wait("document.querySelector('.rdr .rd-t[data-t=\"eli\"]') && document.querySelector('.rdr canvas')", 20, "الملزمة ما انفتحت بدفتري")
    p.click('.rdr .rd-t[data-t="eli"]', "أداة 🧒"); p.wait("document.querySelector('.rdr [data-a=\"eliPg\"]')", 8, "«📄 الصفحة كلها» ما طلع")
    p.click('.rdr [data-a="eliPg"]', "«📄 الصفحة كلها»")
    p.wait("document.querySelector('.rd-eli .eli-card .eli-i') && !document.querySelector('.rd-eli .eli-ft').hidden", 20, "🧒 ما شرح الصفحة")
    p.click(".rd-eli .eli-cards", "«🃏 سوّيها بطاقات»"); p.wait("document.querySelectorAll('.rd-eli .rd-card').length === 3", 15, "البطاقات ما طلعت")
    p.no_scroll("بطاقات الملزمة"); p.shot("reader_cards")
    p.click(".rd-eli [data-add]", "«➕ ضيفها»"); p.wait("document.querySelector('.rd-eli .rd-cmsg.ok')", 8, "البطاقات ما انضافت")
    n = p.js("(() => { const k = Object.keys(localStorage).find((k) => k.startsWith('mucom50.mist.')); const m = k && JSON.parse(localStorage.getItem(k)); return m ? Object.values(m.items).filter((x) => x.src === 'card' && x.id.startsWith('card:rd:')).length : 0; })()")
    if n != 3: raise TrialError(f"دفتر أغلاطي بيه {n} بطاقة من الملزمة (المفروض 3)")
    p.errors("دفتري داخل المنصة")

# 🪤 «اصطاد الفخ» + 🎯 «متأكد؟» (محادثة MACH 17/12) — ملزمة مخترعة بيها كلمات من قاموس الفخاخ
TRAP_LINES = ["Trial handout - Lab 7", "Trial drug T1 usually increases the trial level in the kidneys.", "Trial drug T2 is an agonist at the trial receptor R1.",
              "Trial agent T3 inhibits the trial enzyme within 2 weeks.", "Trial organism T4 is Gram-positive and aerobic in acute cases."]
MIST = "(() => { const k = Object.keys(localStorage).find((k) => k.startsWith('mucom50.mist.')); const m = k && JSON.parse(localStorage.getItem(k)); return m ? Object.values(m.items) : []; })()"
@journey("trap", "🪤 «اصطاد الفخ»: صف بـ«راجع» ← ملزمة من التلفون ← نص بيه فخاخ (بلا 🧒) ← تأشير ← كشف: نص الملزمة الحرفي ويا 🧒 ← الفايت لدفتر أغلاطي · 🎯 «متأكد؟» بالبنك ← 🚩")
def j_trap(B, ctx):
    p = Page(B, ctx); login(p, "student")
    b64 = base64.b64encode(trial_pdf(TRAP_LINES)).decode()
    p.js(f"""(async () => {{ const D = await import('/js/inkdb.js'), b = Uint8Array.from(atob('{b64}'), (c) => c.charCodeAt(0));
        await D.put('pdf', 'f:trialtrap', {{ b: new Blob([b], {{ type: 'application/pdf' }}), t: 'Trial trap handout', at: Date.now(), n: b.length }});
        await D.touch('f:trialtrap', {{ kind: 'file', title: 'Trial trap handout', sub: 'Trial', local: true, size: b.length }}); return 1; }})()""")
    p.click('[data-tab="study"]'); view_ready(p, "الزون")
    p.click('[data-zt="review"]', "قسم «راجع» بالزون"); p.wait("document.querySelector('#zx-rv [data-rv=\"trap\"]')", 10, "صف «اصطاد الفخ» ما طلع بـ«راجع»")
    p.click('#zx-rv [data-rv="trap"]', "«اصطاد الفخ»"); p.wait("document.querySelector('#sheet-root.open .tp-doc')", 10, "الملزمة المحفوظة ما طلعت بالاختيار")
    p.click("#sheet-root.open .tp-doc", "الملزمة")
    p.wait("document.querySelectorAll('#sheet-root.open .tp-txt .tp-w').length > 10", 25, "نص الفخ ما طلع من الملزمة")
    if p.js("!!document.querySelector('#sheet-root.open .tp-txt[data-noeli]') && !document.querySelector('#sheet-root.open .tp-txt .eli-go')") is not True:
        raise TrialError("نص الفخ لازم يكون بلا 🧒 (data-noeli) قبل الكشف")
    n = p.js("+document.querySelector('#sheet-root.open .tp-txt').dataset.n")
    if not (1 <= n <= 3): raise TrialError(f"عدد الفخاخ {n} (المفروض 1–3)")
    p.no_scroll("اصطاد الفخ"); p.shot("trap_hunt")
    p.click("#sheet-root.open .tp-txt .tp-w", "أول كلمة"); p.wait("document.querySelector('#sheet-root.open .tp-w.on')", 4, "التأشير ما اشتغل")
    p.click("#sheet-root.open #tp-go", "«اكشف»")
    p.wait("document.querySelector('#sheet-root.open .tp-res') && document.querySelector('#sheet-root.open .tp-orig[data-eli] .eli-go')", 10, "الكشف ما طلع (أو نص الملزمة الأصلي بلا 🧒)")
    k = p.js("document.querySelectorAll('#sheet-root.open .tp-w.ok, #sheet-root.open .tp-w.miss').length")
    if k != n: raise TrialError(f"الكشف بيه {k} فخ والمفروض {n}")
    bad = p.js(f"[...document.querySelectorAll('#sheet-root.open .tp-orig p')].map((e) => e.textContent.trim()).filter((t) => !{json.dumps(TRAP_LINES)}.includes(t))")
    if bad: raise TrialError(f"نص الملزمة الأصلي مو حرفي: {bad[:2]}")
    p.no_scroll("كشف الفخ"); p.shot("trap_reveal")
    miss = p.js("document.querySelectorAll('#sheet-root.open .tp-w.miss').length"); p.pump(0.6)
    got = p.js(f"{MIST}.filter((x) => x.src === 'trap' && x.o && x.o.length === 2).length")
    if got != miss: raise TrialError(f"دفتر أغلاطي بيه {got} فخ والفايت {miss}")
    close_sheet(p)
    # 🎯 «متأكد؟» ويا «استرجع قبل لا تشوف»: متأكد + غلط = 🚩 بالدفتر
    p.js("(async () => { localStorage.setItem('mucom50.recall', '1'); (await import('/js/qbank.js')).quiz([{ id: 'trial-cf1', q: 'Trial: confidence first?', o: ['Trial A', 'Trial B', 'Trial C', 'Trial D'], a: 1, x: 'Trial explanation' }], { title: 'Trial', bid: 'trial', practice: true }); return 1; })()")
    p.wait("document.querySelectorAll('#sheet-root.open .qz-cov [data-cf]').length === 3 && document.querySelector('#sheet-root.open #qz-rev1[data-cf=\"1\"]')", 6, "أزرار «متأكد؟» الثلاثة ما طلعت")
    p.no_scroll("متأكد؟"); p.shot("conf_cover")
    p.click('#sheet-root.open [data-cf="2"]', "«متأكد»"); p.wait("!document.querySelector('#sheet-root.open .qz-cov')", 4, "الخيارات ما انكشفت")
    p.click('#sheet-root.open .qz-o[data-o="0"]', "جواب غلط"); p.wait("document.querySelector('#sheet-root.open .qz-cfm.bad')", 4, "🚩 ما طلع على الغلط وانت متأكد")
    p.shot("conf_flag")
    p.click("#sheet-root.open #qz-fin", "«إنهاء»"); p.pump(0.6)
    fl = p.js(f"(({MIST}).find((x) => x.id === 'qb:trial-cf1') || {{}}).fl || ''")
    if fl != "🚩": raise TrialError(f"الغلطة وانت متأكد ما انحفظت بـ🚩 ({fl!r})")
    p.errors("اصطاد الفخ و«متأكد؟»")

# 📘 DECODE: مسودة مخترعة (tools/decode/trial-demo.json ← __/dcd/trial-demo.enc). المفتاح علني لأن المحتوى مخترع («Trial …»).
DC_KEY = "sO8js_VBOR9O28Uyv-Lt9YF2CQhgRBvRH4C5tgEpeWE"
DC_FID = "TRIALDECODEFID0000000000"
@journey("decode", "📘 DECODE: رابط المراجعة للكادر ← ملف المحاضرة (مصدر + صورة من الملزمة + شرح) ← «📄 الأصل» ← «✓ فهمتها» ← أسئلة الصفحة ← المراجعة والتدريب ← الطالب ما يفتح المسودة")
def j_decode(B, ctx):
    p = Page(B, ctx); login(p, "rep")
    b64 = base64.b64encode(trial_pdf()).decode()
    p.js(f"(async () => {{ const DB = await import('/js/inkdb.js'); const b = Uint8Array.from(atob('{b64}'), (c) => c.charCodeAt(0)); await DB.put('pdf', 'd:{DC_FID}', {{ b: new Blob([b], {{ type: 'application/pdf' }}), n: b.length, t: 'Trial', at: Date.now() }}); localStorage.removeItem('mucom50.dc.trial-demo'); return 1; }})()")
    p.js(f"location.hash = '#decode=trial-demo.{DC_KEY}'; 1")
    p.wait("document.querySelector('.dc .dc-pg .dc-ph b') && document.querySelector('.dc .dc-en li') && document.querySelector('.dc .dc-ar .dc-ext')", 20, "مسودة DECODE ما انفتحت للممثل")
    if "#decode" in (p.js("location.hash") or ""): raise TrialError("مفتاح المسودة بقى بشريط العنوان")
    if "Trial handout" not in (p.text(".dc .dc-ph b") or "") or "Trial fact one" not in (p.text(".dc .dc-en") or ""): raise TrialError("المصدر الإنگليزي ما انرسم")
    if not p.count(".dc .dc-en .dc-tbl") or not p.count(".dc .dc-ar .dc-mech") or not p.count(".dc .dc-ban.draft"): raise TrialError("أجزاء الصفحة ناقصة (جدول/آلية/شريط المسودة)")
    p.wait("document.querySelector('.dc .dc-fig.ok canvas') && document.querySelector('.dc .dc-fig.ok canvas').width > 50", 25, "صورة الملزمة ما انرسمت من الـ PDF")
    p.no_scroll("DECODE ملف المحاضرة"); p.shot("decode_lecture")
    p.js("document.querySelector('.dc .dc-ar').scrollIntoView({ block: 'start' }); 1"); p.pump(0.4); p.shot("decode_lecture_ar")
    p.click('.dc .dc-pg [data-a="got"]', "«✓ فهمتها»")
    st = p.js("JSON.parse(localStorage.getItem('mucom50.dc.trial-demo') || '{}')") or {}
    g = ((st.get("g") or {}).get("1") or {})
    if g.get("s") != "ok" or not g.get("due"): raise TrialError(f"«✓ فهمتها» ما انحفظت ويا موعد الاسترجاع: {g}")
    p.click('.dc .dc-pg [data-a="orig"]', "«📄 الأصل»")
    p.wait("document.querySelector('.dc-orig canvas') && !document.querySelector('.dc-orig canvas').hidden", 20, "الصفحة الأصلية ما انرسمت")
    # pdf.js يرسم حرف حرف: لوحة ترث RTL من الشاشة العربية ترسم كل حرف من يمينه فالحروف تتباعد وتتراكب (17/12)
    if p.js("[...document.querySelectorAll('.dc-orig canvas, .dc .dc-fig canvas')].some((c) => getComputedStyle(c).direction !== 'ltr')"):
        raise TrialError("صفحة الملزمة بـ DECODE ترث RTL — الحروف راح تتباعد (لازم direction:ltr على اللوحة)")
    p.click(".dc-orig [data-x]", "سد الأصل"); p.wait("!document.querySelector('.dc-orig')", 8, "الصفحة الأصلية ما انسدت")
    p.click('.dc .dc-pg [data-a="q"]', "«❓ أسئلة الصفحة»"); p.wait("document.querySelector('.dc .dc-pq .dc-q')", 8, "أسئلة الصفحة ما طلعت")
    p.click('.dc .dc-pq [data-o="0"]', "خيار غلط")
    if not p.count(".dc .dc-pq button.ok") or not p.count(".dc .dc-pq button.no") or p.js("document.querySelector('.dc .dc-pq .dc-qx').hidden"): raise TrialError("الجواب والشرح ما انكشفوا")
    p.js("(() => { const t = document.querySelector('.dc textarea[data-n=\"1\"]'); t.value = 'Trial note'; t.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()")
    if (((p.js("JSON.parse(localStorage.getItem('mucom50.dc.trial-demo') || '{}')") or {}).get("n") or {}).get("1")) != "Trial note": raise TrialError("ملاحظة المراجعة ما انحفظت")
    p.click('.dc [data-tab="rev"]', "تبويب «المراجعة والتدريب»")
    p.wait("!document.querySelector('.dc .dc-rv').hidden && document.querySelectorAll('.dc .dc-rv .dc-sec').length === 7", 8, "ملف المراجعة ما انرسم")
    p.click('.dc .dc-rv [data-o="1"]', "جواب صح"); p.wait("document.querySelector('.dc .dc-rv button.ok') && !document.querySelector('.dc .dc-rv .dc-qx').hidden", 5, "جواب المراجعة ما انكشف")
    p.no_scroll("DECODE المراجعة والتدريب"); p.shot("decode_review")
    p.click('.dc [data-a="idx"]', "الفهرس"); p.wait("document.querySelector('.dc-sheet [data-go]')", 5, "الفهرس ما طلع")
    p.click(".dc-sheet [data-go]", "صفحة من الفهرس"); p.wait("!document.querySelector('.dc-sheet') && !document.querySelector('.dc .dc-lec').hidden", 5, "الفهرس ما ودّى للصفحة")
    p.click('.dc [data-a="x"]', "سد DECODE"); p.wait("!document.querySelector('.dc')", 8, "DECODE ما انسد")
    as_role(p, "student")
    p.js(f"location.hash = '#decode=trial-demo.{DC_KEY}'; 1"); p.pump(1.2)
    if p.count(".dc"): raise TrialError("طالب فتح مسودة DECODE (لازم للكادر والمشرفين الأكاديميين بس)")
    if "للكادر" not in (p.text("#toast") or ""): raise TrialError("الطالب ما طلعتله رسالة إن الرابط للكادر")
    p.errors("DECODE")

# 📘 زر DECODE (قرار حسن 13/12): بكل محاضرة إلها ملزمة ← ✓ مراجَعة / ⚡ تلقائية / ⏳ بالطريق، وبـ«دفتري» يقلب نفس الصفحة، و«⚑ غلط؟» يوصل للممثلية
DC_AUTO = {"v": 1, "id": "trial-auto", "tier": "auto", "subj": "Trial subject", "title": "Trial auto lecture", "stage": "auto", "src": {"fid": DC_FID, "pages": 1},
           "lecture": [{"p": 1, "orig": True, "t": "Trial handout - Lab 1", "tx": "Trial handout - Lab 1. Trial fact one: item T1 grows on the trial agar.",
                        "ar": [{"key": "Trial: الفكرة المخترعة للصفحة."}, {"mech": ["Trial خطوة 1", "Trial خطوة 2"]}], "recall": {"q": "Trial: شنو T1؟", "a": "Trial: ينمو على الآگار."}}],
           "review": {"sections": [{"t": "mcq", "title": "Trial Question Bank", "items": [{"q": "Trial MCQ: where does T1 grow?", "o": ["Trial agar", "Trial broth", "Trial plate", "Trial tube"], "a": 0, "x": "Trial: على الآگار.", "p": 1}]}]}}
def dc_lec(fid, lid): return {"id": lid, "title": "Trial DECODE lecture " + lid, "kind": "lecture", "links": [{"label": "PDF", "url": f"https://drive.google.com/file/d/{fid}/view"}]}
def dc_trial(p, items, open_):
    p.js(f"(async () => {{ (await import('/js/decode.js'))._trial({json.dumps({'list': items, 'open': open_, 'vers': {'trial-auto': 'v1'}, 'pkgs': {'trial-auto': DC_AUTO}}, ensure_ascii=False)}); return 1; }})()")
def dc_lecture(p, l):
    p.js(f"(async () => {{ (await import('/js/lecture.js')).openLecturePage({json.dumps(l)}, {{ subjName: 'Trial subject' }}); return 1; }})()")
    p.wait("document.querySelector('#sheet-root .lpage')", 10, "صفحة المحاضرة ما انفتحت")
@journey("dcbtn", "📘 زر DECODE: ⏳ بالطريق ← ⚡ تلقائية (الصفحة الأصلية + 🧒 + شرح) ← «⚑ غلط؟» للممثلية ← زر «دفتري» يقلب نفس الصفحة ← الطالب ما يشوف اللي مو منشور")
def j_dcbtn(B, ctx):
    p = Page(B, ctx); login(p, "rep")
    b64 = base64.b64encode(trial_pdf()).decode()
    p.js(f"(async () => {{ const DB = await import('/js/inkdb.js'); const b = Uint8Array.from(atob('{b64}'), (c) => c.charCodeAt(0)); await DB.put('pdf', 'd:{DC_FID}', {{ b: new Blob([b], {{ type: 'application/pdf' }}), n: b.length, t: 'Trial', at: Date.now() }}); localStorage.removeItem('mucom50.dc.trial-auto'); return 1; }})()")
    auto = [{"id": "trial-auto", "fid": DC_FID, "lec": "", "subj": "Trial subject", "title": "Trial auto lecture", "pages": 1, "ver": "v1", "tier": "auto"}]
    dc_trial(p, auto, False)
    # ⏳ ملزمة بعدها ما جاهزة (الكادر يشوف الزر حتى قبل الإطلاق)
    dc_lecture(p, dc_lec("TRIALWAITFID000000000000", "w1"))
    p.wait("document.querySelector('#lp-dc:not([hidden]) .lp-dc.wait')", 10, "زر «⏳ بالطريق» ما طلع بصفحة المحاضرة")
    p.click("#lp-dc .lp-dc", "زر DECODE «بالطريق»"); p.wait("(document.querySelector('#toast') || {}).innerText && document.querySelector('#toast').innerText.includes('يتجهّز')", 6, "رسالة «يتجهّز» ما طلعت")
    p.no_scroll("صفحة المحاضرة ويّا زر DECODE"); close_sheet(p)
    # ⚡ تلقائية: الصفحة الأصلية نفسها + 🧒 على نصها + الشرح
    dc_lecture(p, dc_lec(DC_FID, "a1"))
    p.wait("document.querySelector('#lp-dc:not([hidden]) .lp-dc.auto')", 10, "زر «⚡ تلقائية» ما طلع")
    p.shot("dcbtn_lecture"); p.click("#lp-dc .lp-dc", "زر DECODE «تلقائية»")
    p.wait("document.querySelector('.dc .dc-ban.auto') && document.querySelector('.dc .dc-pg .dc-ar .dc-key')", 15, "DECODE التلقائي ما انفتح")
    if not p.count(".dc .dc-pg .dc-en[data-eli]"): raise TrialError("الصفحة الأصلية بالتلقائي بدون 🧒 (data-eli على نصها)")
    p.wait("document.querySelector('.dc .dc-fig.ok canvas')", 25, "الصفحة الأصلية ما انرسمت من الـ PDF")
    p.no_scroll("DECODE التلقائي"); p.shot("dcbtn_auto")
    # ⚑ غلط؟ ← طلب للممثلية (نفس شكل tickets.js)
    p.click('.dc .dc-pg [data-a="rep"]', "«⚑ غلط؟»"); p.wait("document.querySelector('.dc .dc-sheet textarea')", 6, "ورقة «⚑ غلط؟» ما انفتحت")
    p.js("(() => { const t = document.querySelector('.dc .dc-sheet textarea'); t.value = 'Trial: the explanation says X but the handout says Y'; return 1; })()")
    p.click(".dc .dc-sheet [data-send]", "«إرسال»"); p.wait("!document.querySelector('.dc .dc-sheet') && document.querySelector('#toast').innerText.includes('وصل')", 8, "البلاغ ما انرسل")
    n = p.js("(async () => { const st = await import('/js/state.js'); const L = await st.S.api.query('tickets', {}); return L.filter((t) => String(t.subject || '').includes('DECODE') && t.status === 'open' && t.type === 'other').length; })()")
    if not n: raise TrialError("البلاغ ما صار طلب بـ«📨 طلباتي»")
    p.click('.dc [data-a="x"]', "سد DECODE"); p.wait("!document.querySelector('.dc')", 8, "DECODE ما انسد"); close_sheet(p)
    # 📖 «دفتري»: زر DECODE بالشريط يقلب نفس الصفحة، والسد يرجّع للملزمة
    p.js(f"(async () => {{ (await import('/js/reader.js')).openHandout({json.dumps(dc_lec(DC_FID, 'a1'))}, 'https://drive.google.com/file/d/{DC_FID}/view', 'PDF', {{ subjName: 'Trial subject' }}); return 1; }})()")
    p.wait("document.querySelector('.rdr canvas') && document.querySelector('.rdr [data-a=\"dc\"]:not([hidden])')", 20, "زر DECODE ما طلع بشريط «دفتري»")
    p.click('.rdr [data-a="dc"]', "زر DECODE بـ«دفتري»"); p.wait("document.querySelector('.dc .dc-ban.auto')", 10, "DECODE ما انفتح من «دفتري»")
    p.click('.dc [data-a="x"]', "سد DECODE"); p.wait("!document.querySelector('.dc') && document.querySelector('.rdr')", 8, "السد ما رجّع لـ«دفتري»")
    p.click('.rdr [data-a="x"]', "سد «دفتري»"); p.wait("!document.querySelector('.rdr')", 8, "«دفتري» ما انسد")
    # 🎓 الطالب: التلقائية مو مفتوحة بعد ← لا زر ⚡ ولا ⏳
    as_role(p, "student"); dc_trial(p, auto, False)
    dc_lecture(p, dc_lec("TRIALWAITFID000000000000", "w2")); p.pump(1.0)
    if p.count("#lp-dc:not([hidden]) .lp-dc"): raise TrialError("الطالب شاف زر DECODE قبل الإطلاق")
    close_sheet(p); p.errors("زر DECODE")

@journey("snap", "📸 «صوّر سؤال وحلّه»: الجواب و«ليش؟» لكل خيار، ويدخل دفتر أغلاطي")
def j_snap(B, ctx):
    p = Page(B, ctx); login(p, "student")
    p.click('[data-tab="qbank"]'); view_ready(p, "البنك"); p.click("#q-snap", "«📸 صوّر سؤال وحلّه»")
    p.wait("document.querySelector('#sheet-root .qs-pick')", 8, "شاشة «📸» ما انفتحت")
    p.js("""(async () => { const c = document.createElement('canvas'); c.width = 640; c.height = 320; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 640, 320);
        g.fillStyle = '#111'; g.font = '22px sans-serif'; ['Trial photo question?', 'A) Trial photo A', 'B) Trial photo B', 'C) Trial photo C', 'D) Trial photo D'].forEach((t, i) => g.fillText(t, 30, 50 + i * 50));
        (await import('/js/qsnap.js')).run(document.querySelector('#sheet-root .qs').parentElement, c.toDataURL('image/jpeg', 0.9)); return 1; })()""")
    p.wait("document.querySelectorAll('#sheet-root .qs-o li').length === 4 && document.querySelector('#sheet-root .qs-o li.ok') && document.querySelectorAll('#sheet-root .qz-ox .qz-ol').length === 4", 15, "الحل ما طلع")
    if "Trial photo C" not in (p.text("#sheet-root .qs-o li.ok") or ""): raise TrialError("الجواب الصح ما تأشّر صح")
    p.no_scroll("📸 الحل"); p.shot("snap")
    p.click("#sheet-root .qs-act [data-add]", "«➕ ضيفه»")
    n = p.js("(() => { const k = Object.keys(localStorage).find((k) => k.startsWith('mucom50.mist.')); const m = k && JSON.parse(localStorage.getItem(k)); const x = m && Object.values(m.items).find((y) => y.src === 'photo'); return x ? [x.o.length, x.ai] : null; })()")
    if n != [4, 2]: raise TrialError(f"السؤال المصوّر ما دخل دفتر أغلاطي صح ({n})")
    if len(p.ai_calls) != 1: raise TrialError(f"الحل صرف {len(p.ai_calls)} طلب (المفروض 1)")
    p.errors("📸")

@journey("write", "«دفتري»: المكتبة، دفتر جديد، وأدوات الكتابة")
def j_write(B, ctx):
    p = Page(B, ctx); p.goto("/write/?demo")
    p.wait("document.querySelector('.rdl')", 25, "مكتبة «دفتري» ما طلعت"); p.pump(0.6)
    p.no_scroll("مكتبة دفتري"); p.shot("write_lib")
    p.click('.lib-new[data-a="nb"]', "زر «دفتر جديد»"); p.wait("document.querySelector('.rd-pop .lib-in')", 8, "نافذة «دفتر جديد» ما طلعت")
    p.js("(() => { const i = document.querySelector('.rd-pop .lib-in'); i.value = 'Trial notebook'; return 1; })()")
    p.click(".rd-pop [data-go]", "«سوّي الدفتر»")
    p.wait("document.querySelectorAll('.rd-t[data-t]').length >= 4 && document.querySelector('canvas')", 15, "الدفتر الجديد ما انفتح بأدوات الكتابة")
    p.click('.rd-t[data-t="pen"]', "القلم"); p.pump(0.4)
    p.no_scroll("الدفتر الجديد"); p.shot("write_book"); p.errors("دفتري")

@journey("hx", "Hx50 تنفتح")
def j_hx(B, ctx):
    p = Page(B, ctx); p.goto("/hx/?demo")
    p.wait("document.body && document.body.innerText.trim().length > 20", 25, "Hx50 ما انرسمت"); p.pump(1.0)
    p.no_scroll("Hx50"); p.shot("hx"); p.errors("Hx50")

BRAIN_SRC = "https://raw.githubusercontent.com/MUCOM50/mucom50.github.io/brain/s.enc"; BRAIN_PUB = BRAIN_SRC.replace("s.enc", "p.json")
BRAIN_SEAL = """(async () => { const st = %s;   // نفس تشفير brain.py (AES-256-GCM، additionalData = kid) — إذا cryptography مو موجودة
  const raw = crypto.getRandomValues(new Uint8Array(32)), kid = [...new Uint8Array(await crypto.subtle.digest('SHA-256', raw))].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 8);
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(kid) }, key, new TextEncoder().encode(st)));
  const b64 = (u) => { let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s); };
  return { k: b64(raw).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, ''), blob: JSON.stringify({ v: 1, kid, iv: b64(iv), ct: b64(ct) }) }; })()"""
MV_SEED = """(async () => {
  localStorage.setItem('mucom50.trialA', 'old-a'); localStorage.setItem('mucom50.trialKeep', 'old');
  localStorage.setItem('mucom50.gtok', JSON.stringify({ t: 'trial-secret' })); localStorage.setItem('firebase:authUser:trial', '{"x":1}');
  await new Promise((ok, no) => {
    const r = indexedDB.open('mucom50-trial', 3);
    r.onupgradeneeded = () => { const db = r.result; db.createObjectStore('docs', { keyPath: 'id' }).createIndex('by', 'k'); db.createObjectStore('raw'); };
    r.onsuccess = () => { const db = r.result, tx = db.transaction(['docs', 'raw'], 'readwrite');
      tx.objectStore('docs').put({ id: 'd1', k: 'x', at: new Date(1700000000000), pdf: new Blob(['%PDF-trial'], { type: 'application/pdf' }), $t: 'weird' });
      tx.objectStore('docs').put({ id: 'd2', k: 'y', pts: new Float32Array([1.5, 2.5, 3.5]), m: new Map([['a', 1]]) });
      tx.objectStore('raw').put(new Uint8Array([1, 2, 3, 250]).buffer, 'buf'); tx.objectStore('raw').put('hello', 7);
      tx.oncomplete = () => { db.close(); ok(); }; tx.onerror = () => no(tx.error); };
    r.onerror = () => no(r.error);
  });
  const c = await caches.open('mucom50-data');
  await c.put(location.origin + '/__cache/trial-pic', new Response(new Blob(['PNGDATA'], { type: 'image/png' }), { headers: { 'content-type': 'image/png' } }));
  await c.put(location.origin + '/__cache/trial.js', new Response('alert(1)', { headers: { 'content-type': 'text/javascript' } }));
  await (await caches.open('mucom50-v1')).put(location.origin + '/trial-shell', new Response('x', { headers: { 'content-type': 'text/plain' } }));
  return 1;
})()"""
MV_CHECK = """(async () => {
  const o = {}, L = (k) => localStorage.getItem(k);
  o.a = L('mucom50.trialA'); o.keep = L('mucom50.trialKeep'); o.gtok = L('mucom50.gtok'); o.fb = L('firebase:authUser:trial'); o.movedIn = !!L('mucom50.movedIn');
  const db = await new Promise((ok) => { const r = indexedDB.open('mucom50-trial'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); });
  const get = (s, k) => new Promise((ok) => { const r = db.transaction(s).objectStore(s).get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); });
  o.ver = db.version; o.idx = db.transaction('docs').objectStore('docs').indexNames.contains('by');
  const d1 = await get('docs', 'd1'), d2 = await get('docs', 'd2'), buf = await get('raw', 'buf');
  o.d1 = d1 ? [d1.at instanceof Date ? d1.at.getTime() : 0, d1.pdf instanceof Blob ? d1.pdf.type : '', d1.pdf instanceof Blob ? await d1.pdf.text() : '', d1.$t] : null;
  o.d2 = d2 ? [d2.pts instanceof Float32Array ? Array.from(d2.pts).join(',') : '', d2.m instanceof Map ? d2.m.get('a') : 0] : null;
  o.buf = buf instanceof ArrayBuffer ? Array.from(new Uint8Array(buf)).join(',') : null; o.h = await get('raw', 7); db.close();
  const c = await caches.open('mucom50-data'), pic = await c.match(location.origin + '/__cache/trial-pic');
  o.pic = pic ? await pic.text() : null; o.js = !!(await c.match(location.origin + '/__cache/trial.js')); o.shell = !!(await caches.match(location.origin + '/trial-shell'));
  return o;
})()"""
MV_EVIL = """(async () => {   // ملف نسخة مصنوع: مفتاح جلسة + ملف JS بالتحميلات — لازم ما يدخلون
  const M = await import('/js/move.js'), old = M.oldBase();
  const parts = [new Blob(['alert(1)']), new Blob(['{"ok":1}'])];
  const head = { v: 1, at: 1, from: old, ls: { 'firebase:authUser:x': '1', 'mucom50.evilOk': '1', 'other.key': '1' }, idb: [{ name: 'notours', ver: 1, stores: [] }],
    ch: [{ n: 'mucom50-data', items: [{ u: location.origin + '/__cache/evil.js', s: 200, h: { 'content-type': 'text/javascript' }, i: 0 }, { u: old + '/__cache/evil-ok.json', s: 200, h: { 'content-type': 'application/json' }, i: 1 }] },
         { n: 'mucom50-v9', items: [{ u: old + '/x.txt', s: 200, h: { 'content-type': 'text/plain' }, i: 1 }] }], sz: parts.map((b) => b.size) };
  const hb = new TextEncoder().encode(JSON.stringify(head)), n = new Uint8Array(4); new DataView(n.buffer).setUint32(0, hb.length);
  const c = await M.loadFile(new File(['WCC1', n, hb, ...parts], 'x.wcc'));
  const ca = await caches.open('mucom50-data'), r = {};
  r.c = c; r.fb = localStorage.getItem('firebase:authUser:x'); r.ok = localStorage.getItem('mucom50.evilOk'); r.other = localStorage.getItem('other.key');
  r.js = !!(await ca.match(location.origin + '/__cache/evil.js')); r.json = !!(await ca.match(location.origin + '/__cache/evil-ok.json')); r.v9 = (await caches.keys()).includes('mucom50-v9');
  const bad = async (f) => { try { await M.loadFile(f); return 'قبل'; } catch (e) { return 'رفض'; } };
  r.notwcc = await bad(new File(['hello world'], 'a.txt')); r.cut = await bad(new File(['WCC1', n, hb, parts[0]], 'b.wcc'));
  return r;
})()"""
@journey("move", "🚚 النقل للعنوان الجديد: الطلاب ما يشوفون شي (بلا مفتاح التفعيل) · القديم ← الجديد بنفس التلفون: دفتري (IndexedDB بأنواعها: Blob وDate وFloat32Array وMap وArrayBuffer والفهرس) + التقدّم + التحميلات (بنفس المسار بالجديد) · الجلسة والرموز وملفات JS وملفات المنصة ما تنتقل · ما يكتب فوق اللي بالجديد · بالعكس (الجديد يسحب) · ملف نسخة مصنوع ما يدخل منه شي خطر · كارت «رجّع بياناتي» بالجديد · شاشة النقل بالقديم بس بعد التفعيل، وبعد النقل يحوّل للجديد · قسمه بالإدارة")
def j_move(B, ctx):
    old = B.base; new = old.replace("127.0.0.1", "localhost")
    p = Page(B, ctx); login(p, "student")
    p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية"); p.pump(0.6)
    if p.js("!!document.querySelector('.mv-bridge, .mv-card')"): raise TrialError("الطلاب شافوا النقل قبل التفعيل")
    q = Page(B, ctx); B.base = new
    try: login(q, "student")
    finally: B.base = old
    q.click('[data-tab="feed"]'); view_ready(q, "الرئيسية")
    q.wait("document.querySelector('#view .mv-card [data-mv=pull]')", 10, "كارت «رجّع بياناتي» ما طلع بالعنوان الجديد")
    q.js("localStorage.setItem('mucom50.trialKeep', 'new'); 1")
    p.js(MV_SEED)
    r = p.js("import('/js/move.js').then((M) => M.send('https://test.whitecoatclub.org')).then((c) => c, (e) => ({ err: e.code || e.message }))", 90)
    if not r or r.get("err") or r.get("rows", 0) < 4 or r.get("files", 0) < 1 or r.get("ls", 0) < 1: raise TrialError(f"النقل القديم ← الجديد ما زبط: {r}")
    o = q.js(MV_CHECK)
    want = {"a": "old-a", "keep": "new", "gtok": None, "fb": None, "movedIn": True, "ver": 3, "idx": True, "d1": [1700000000000, "application/pdf", "%PDF-trial", "weird"],
            "d2": ["1.5,2.5,3.5", 1], "buf": "1,2,3,250", "h": "hello", "pic": "PNGDATA", "js": False, "shell": False}
    bad = {k: (o.get(k), v) for k, v in want.items() if o.get(k) != v}
    if bad: raise TrialError(f"بالجديد مو مثل القديم (موجود، مطلوب): {bad}")
    if not p.js("(() => { const m = JSON.parse(localStorage.getItem('mucom50.moved') || 'null'); return !!m && m.to === location.origin.replace('127.0.0.1', 'localhost'); })()"): raise TrialError("القديم ما تعلّم إنه انتقل")
    q.click('[data-tab="lectures"]'); q.pump(0.3); q.click('[data-tab="feed"]'); view_ready(q, "الرئيسية"); q.pump(0.5)
    if q.js("!!document.querySelector('#view .mv-card')"): raise TrialError("كارت «رجّع بياناتي» بقى بعد النقل")
    p.js("(async () => { localStorage.setItem('mucom50.trialPull', '1'); await new Promise((ok) => { const r = indexedDB.open('mucom50-trial'); r.onsuccess = () => { const db = r.result, tx = db.transaction('raw', 'readwrite'); tx.objectStore('raw').put('pulled', 'pullkey'); tx.oncomplete = () => { db.close(); ok(); }; }; }); return 1; })()")
    r = q.js("import('/js/move.js').then((M) => M.pull()).then((c) => c, (e) => ({ err: e.code || e.message }))", 90)
    if not r or r.get("err") or r.get("ls", 0) < 1 or r.get("rows", 0) < 1 or r.get("have", 0) < 4: raise TrialError(f"السحب الجديد ← القديم ما زبط (لازم يضيف الجديد بس، واللي هناك «چان موجود»): {r}")
    t = q.js("import('/js/move.js').then((M) => [M.said({ rows: 0, ls: 0, files: 0, have: 9, skip: 0 }), M.said({ rows: 2, ls: 1, files: 0, have: 3, skip: 1 }), M.said({ rows: 0, ls: 0, files: 0, skip: 7 })])")
    if not t or "ماكو شي جديد" not in t[0] or "0 سجل" in t[0] or "3 چانت موجودة" not in t[1] or "1 ما ينفع ينتقل" not in t[1] or "چان موجود أو ما ينفع" not in t[2]: raise TrialError(f"رسالة النقل (المرة الثانية لازم «ماكو شي جديد» مو أصفار): {t}")
    if q.js("localStorage.getItem('mucom50.trialPull')") != "1": raise TrialError("السحب ما جاب التقدّم الجديد")
    e = q.js(MV_EVIL)
    if e.get("fb") or e.get("ok") != "1" or e.get("other") or e.get("js") or not e.get("json") or e.get("v9") or e.get("notwcc") != "رفض" or e.get("cut") != "رفض":
        raise TrialError(f"ملف النسخة المصنوع: {e}")
    rt = p.js("import('/js/move.js').then(async (M) => { const x = await M.pack(), u = await M.unpack(x.blob); return [u.head.v, u.head.idb.some((d) => d.name === 'mucom50-trial'), x.st.size === x.blob.size, Object.keys(u.head.ls).some((k) => /gtok|^firebase/.test(k))]; })")
    if rt != [1, True, True, False]: raise TrialError(f"ملف النسخة ما يرجع نفسه: {rt}")
    as_role(p, "rep"); p.pump(0.4); p.click('[data-tab="admin"]', "الإدارة"); view_ready(p, "الإدارة")
    p.click('[data-sec="move"]', "قسم «🚚 النقل»"); p.wait("document.querySelector('#view [data-mv=test]') && document.querySelector('#view [data-mv=file]')", 10, "قسم النقل ما انفتح")
    p.js("localStorage.removeItem('mucom50.moved'); 1"); pub(p, {"move": {"on": True, "to": "https://mucom50.whitecoatclub.org"}})
    p.click('[data-tab="feed"]'); p.wait("document.querySelector('.mv-bridge [data-mv=go]')", 10, "شاشة النقل ما طلعت بالقديم بعد التفعيل")
    if "mucom50.whitecoatclub.org" not in (p.text(".mv-bridge") or "") and "localhost" not in (p.text(".mv-bridge") or ""): raise TrialError("شاشة النقل بلا العنوان الجديد")
    p.shot("move_bridge")
    p.js("localStorage.setItem('mucom50.moved', JSON.stringify({ to: location.origin.replace('127.0.0.1', 'localhost'), at: Date.now() })); document.querySelector('.mv-bridge').remove(); 1")
    p.click('[data-tab="lectures"]'); p.pump(0.3); p.click('[data-tab="feed"]')
    p.wait("location.hostname === 'localhost'", 15, "بعد النقل القديم ما حوّل للجديد")

@journey("brain", "🧠 مجسم «العقل»: بلا مفتاح «مشاهدة بس» (بلا كلام ولا أرقام ولا ألوان حالة) · رابط المفتاح يفك حالة brain.think (حواس مخترعة) ويرسم الأجزاء الستة والدستور و«آخر شي سوّاه» و«قائمة التطوير» · المفتاح يختفي من الرابط · مفتاح غلط = رسالة · قسمه بالإدارة")
def j_brain(B, ctx):
    import hashlib
    sys.path.insert(0, HERE); import brain
    now = datetime.now(timezone.utc); eye, dep, law, pb, exams, req = brain.demo(now)
    st = brain.think(None, eye, dep, law, pb, exams, now, req)
    lit_js = """(() => { const c = document.querySelector('#cv'), g = c.getContext('2d'), w = c.width, h = c.height, d = g.getImageData((w / 2 - 60) | 0, (h * 0.47 - 60) | 0, 120, 120).data;
      let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 180) n++; return n; })()"""
    p = Page(B, ctx, dark=True, fonts=False); p.raw[BRAIN_PUB] = json.dumps(brain.public(st)); p.goto("/brain/")
    # 👀 بلا مفتاح = مشاهدة بس (قرار حسن 17/12): العقل يرسم، وماكو اسم جزء ولا رقم ولا لون حالة ولا بطاقة
    p.wait("document.body.dataset.st === 'watch' && document.querySelectorAll('#labels .lb').length === 6", 15, "صفحة العقل بلا مفتاح ما صارت «مشاهدة بس»")
    p.pump(1.5)
    if p.js("[...document.querySelectorAll('.live, #labels, #mood')].some((e) => e.offsetParent !== null)"): raise TrialError("المشاهد يشوف بطاقات أو أسماء أجزاء أو لون الحالة")
    if p.js("/[0-9٠-٩]/.test(document.body.innerText)"): raise TrialError("المشاهدة بيها أرقام: " + (p.text("body") or "")[:120])
    if p.js("[...document.querySelectorAll('#labels .lb')].some((e) => e.dataset.lvl !== 'calm')"): raise TrialError("المشاهدة بيها ألوان حالة")
    if p.js(lit_js) < 40: raise TrialError("المجسم ما انرسم بالمشاهدة")
    p.no_scroll("العقل مشاهدة"); p.shot("brain_watch")
    try: k = os.urandom(32); kid = hashlib.sha256(k).hexdigest()[:8]; blob = brain.seal(st, k, kid).decode(); K = base64.urlsafe_b64encode(k).decode().rstrip("=")
    except ImportError: r = p.js(BRAIN_SEAL % json.dumps(json.dumps(st, ensure_ascii=False))); K, blob = r["k"], r["blob"]
    p.raw[BRAIN_SRC] = blob
    p.goto("/brain/#k=" + K)
    p.wait("document.body.dataset.st === 'live'", 20, "العقل ما فك الحالة بالمفتاح")
    if p.js("location.hash") or p.js("localStorage.getItem('mucom50.brainKey')") != K: raise TrialError("المفتاح بقى بالرابط أو ما انحفظ بالتلفون")
    lv = p.js("Object.fromEntries([...document.querySelectorAll('#parts .pt')].map((b) => [b.dataset.p, b.dataset.lvl]))")
    if lv != {k_: v["lvl"] for k_, v in st["parts"].items()}: raise TrialError(f"ألوان الأجزاء مو مطابقة للحالة: {lv}")
    if p.js("[...document.querySelectorAll('#labels .lb')].map((e) => e.dataset.lvl).join()") != ",".join(st["parts"][x]["lvl"] for x in brain.PARTS): raise TrialError("أسماء المجسم مو بلون حالتها")
    if p.js("document.querySelector('#mood').dataset.lvl") != st["mood"]: raise TrialError("لون العقل (المزاج) غلط")
    if st["last"]["t"][:18] not in (p.text("#last") or ""): raise TrialError("«آخر شي سوّاه» ما طلع")
    want = sum(min(8, sum(1 for t in st["todo"] if t["to"] == w)) for w in ("👤", "🏛️", "📚", "📝", "🧠"))
    if p.count("#todo li[data-to]") != want or want < 3: raise TrialError(f"«قائمة التطوير» ناقصة: {p.count('#todo li[data-to]')} من {want}")
    if "عبرت" not in (p.text("#law") or "") or p.text("#today .f b") != str(st["day"]["fix"]): raise TrialError("الدستور أو عدّاد اليوم ما طلع صح")
    p.pump(1.5)
    lit = p.js(lit_js)
    if lit < 40: raise TrialError(f"المجسم ما انرسم (نقاط مضوية بالنص: {lit})")
    p.click('#parts .pt[data-p="ai"]', "صف «الذكاء الاصطناعي»"); p.pump(0.4)
    if st["parts"]["ai"]["msg"][:12] not in (p.text("#hint") or ""): raise TrialError("دوسة الجزء ما بيّنت حالته بالمجسم")
    p.no_scroll("العقل"); p.shot("brain"); p.errors("مجسم العقل")
    p.js("localStorage.setItem('mucom50.brainKey', 'A'.repeat(43)); 1"); p.goto("/brain/")
    p.wait("document.body.dataset.st === 'kid'", 15, "مفتاح غلط ما طلّع رسالة"); p.errors("العقل بمفتاح غلط")
    p.click("#note #forget", "«انسَ المفتاح»"); p.wait("document.body.dataset.st === 'watch' && !localStorage.getItem('mucom50.brainKey')", 10, "«انسَ المفتاح» ما رجّع المشاهدة")
    q = Page(B, ctx); login(q, "rep"); q.pump(0.6)
    # 🧠 زر العقل بصف الأدوات: بالرئيسية بس (مكان «رجوع»)، ويفتح /brain/
    if not q.js("(() => { const b = document.querySelector('#t-brain'); return !!b && !b.hidden && b.offsetParent !== null && b.getAttribute('href') === 'brain/'; })()"): raise TrialError("زر «عقل المنصة» ما طلع بصف الأدوات بالرئيسية")
    q.no_scroll("الرئيسية ويا زر العقل"); q.shot("brain_home")
    # 📱 تلفون أعرض شوية (411px — تلفون حسن 17/12): كلمة «دفتري» ما تطلع برّا زرها الذهبي (الصف صار بيه زر العقل)
    INK_FIT = """(() => { const b = document.querySelector('#t-ink'), s = b && b.querySelector('span'); if (!b) return 'ok';
      if (!s || getComputedStyle(s).display === 'none') return 'ok'; const r = b.getBoundingClientRect(), t = s.getBoundingClientRect();
      return t.left < r.left - 1 || t.right > r.right + 1 ? 'برّا الزر' : 'ok'; })()"""
    for w in (360, 390, 411, 430):
        B.cdp.call("Emulation.setDeviceMetricsOverride", {"width": w, "height": H, "deviceScaleFactor": 2, "mobile": True}, q.sid); q.pump(0.8)
        if q.js(INK_FIT) != "ok": q.shot(f"brain_home_{w}"); raise TrialError(f"«دفتري» طالعة برّا زرها بعرض {w}px")
        if q.js("[...document.querySelectorAll('.top-tools > *')].some((e) => { const r = e.getBoundingClientRect(); return !!e.offsetParent && (r.left < 0 || r.right > innerWidth || r.width < 30); })"): q.shot(f"brain_home_{w}"); raise TrialError(f"زر من صف الأدوات بالرئيسية طالع برّا الشاشة أو مضغوط بعرض {w}px")
        if w == 411: q.shot("brain_home_411")
    B.cdp.call("Emulation.setDeviceMetricsOverride", {"width": W, "height": H, "deviceScaleFactor": 2, "mobile": True}, q.sid); q.pump(0.4)
    q.click('[data-tab="admin"]', "الإدارة"); view_ready(q, "الإدارة"); q.pump(0.3)
    if q.js("(() => { const b = document.querySelector('#t-brain'); return !!b && !b.hidden; })()"): raise TrialError("زر العقل بقى بصف الأدوات برّا الرئيسية")
    K2 = "B" * 43; q.js(f"(async () => {{ const st = await import('/js/state.js'); localStorage.removeItem('mucom50.brainKey'); st.S.profile.brainKey = '{K2}'; return 1; }})()")   # المفتاح اللي يكتبه العقل بحسابه
    q.click('[data-sec="brain"]', "قسم «🧠 العقل» بالإدارة"); q.wait("document.querySelector('#view #brn-ask') && document.querySelector('#view a[href=\"/brain/\"]')", 10, "قسم العقل ما انفتح")
    if q.js("localStorage.getItem('mucom50.brainKey')") != K2: raise TrialError("مفتاح العقل اللي بالحساب ما انحفظ بالتلفون")
    q.click("#view #brn-ask", "«ابعثلي الرابط»"); q.wait("document.body.innerText.includes('انطلب')", 10, "طلب الرابط ما انكتب")
    q.no_scroll("قسم العقل"); q.shot("brain_admin"); q.errors("قسم العقل بالإدارة")

@journey("announce", "📣 تبليغ: الممثل ينشر تبليغ «يحتاج تأكيد» ← الطالب يشوفه ويأكّد")
def j_announce(B, ctx):
    p = Page(B, ctx); login(p, "rep")
    p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية")
    p.click("#fab", "زر «تبليغ جديد»"); p.wait("document.querySelector('#cmp input[name=title]')", 10, "نافذة التبليغ ما انفتحت")
    p.js("""(() => { const f = document.querySelector('#cmp'); f.title.value = 'Trial announcement 📣'; f.body.value = 'Trial body: this is a trial announcement for the batch.';
        f.ack.checked = true; const t = f.target; if (t) t.value = 'all'; return 1; })()""")
    p.no_scroll("نافذة التبليغ"); p.shot("ann_compose")
    p.click('#cmp [type="submit"]', "«نشر الآن»")
    p.wait("!document.querySelector('#sheet-root.open') && [...document.querySelectorAll('[data-ann]')].some((c) => c.innerText.includes('Trial announcement'))", 15, "التبليغ ما طلع بالرئيسية بعد النشر")
    p.errors("نشر التبليغ (الممثل)")
    # الطالب: يشوفه ويأكّد
    for _ in range(4):
        if "طالب" in (p.text("#demo-role") or ""): break
        p.click("#demo-role"); p.pump(0.35)
    p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية (طالب)")
    p.js("(() => { const c = [...document.querySelectorAll('[data-ann]')].find((c) => c.innerText.includes('Trial announcement')); c.click(); return 1; })()")
    p.wait("document.querySelector('#sheet-root #ack')", 10, "زر «تأكدت من الاطلاع» ما طلع للطالب")
    p.click("#sheet-root #ack", "«تأكدت من الاطلاع»"); p.wait("document.querySelector('#sheet-root .acked') || !document.querySelector('#sheet-root #ack')", 10, "التأكيد ما انحفظ")
    p.no_scroll("التبليغ عند الطالب"); p.shot("ann_ack"); p.errors("التبليغ عند الطالب")

@journey("register", "🆕 طالب جديد: التسجيل (الاسم، المجموعة، الفرعية) ← ينتظر ← الممثلية تقبله ← المنصة تنفتح")
def j_register(B, ctx):
    p = Page(B, ctx); login(p, "student")
    p.js("(async () => { const st = await import('/js/state.js'); await st.S.api.del('users/' + st.S.user.uid); return 1; })()")
    p.wait("document.querySelector('#wz input[name=name]')", 15, "شاشة التسجيل ما طلعت لحساب جديد")
    p.js("(() => { const f = document.querySelector('#wz'); f.name.value = 'طالب تجربة اختبار'; return 1; })()"); p.click('#wz [type="submit"]', "التالي (الاسم)")
    p.wait("document.querySelector('#wz .seg-b[data-v]')", 8, "خطوة المجموعة ما طلعت"); p.click("#wz .seg-b[data-v]", "المجموعة")
    p.wait("document.querySelector('#wz .chip[data-v]')", 8, "خطوة المجموعة الفرعية ما طلعت"); p.click("#wz .chip[data-v]", "المجموعة الفرعية")
    p.wait("document.querySelector('#wz [name=agree]')", 8, "خطوة المراجعة ما طلعت")
    p.no_scroll("التسجيل"); p.shot("register_review")
    p.js("(() => { document.querySelector('#wz [name=agree]').checked = true; return 1; })()"); p.click('#wz [type="submit"]', "«تسجيل»")
    p.wait("document.querySelector('#demo-approve')", 15, "شاشة «ينتظر موافقة الممثلية» ما طلعت")
    p.click("#demo-approve", "محاكاة قبول الممثل"); p.wait("document.querySelector('[data-tab=feed]')", 15, "المنصة ما انفتحت بعد القبول")
    p.errors("التسجيل")

@journey("clock", "⏰ اليوم الدراسي يخلص 2 الظهر: تبليغ ينتهي اليوم وموعد اليوم يختفون وحدهم (1:55 ← 2:05 ببغداد)، والساعة اللي يختارها الكادر تبقى")
def j_clock(B, ctx):
    p = Page(B, ctx); p.clock(bg_at(13, 55)); login(p, "rep")
    p.js(f"""(async () => {{ const c = await import('/js/compose.js'), st = await import('/js/state.js');
        await c.publish({{ title: 'Trial ends today (old 23:59 format)', body: 'Trial body: old format, ends 2 PM.', category: 'exams', target: 'all', expiresAt: {bg_at(23, 59, 59)} }});
        await c.publish({{ title: 'Trial ends today at 4 PM', body: 'Trial body: the staff picked 4 PM.', category: 'exams', target: 'all', expiresAt: {bg_at(16, 0)} }});
        await st.S.api.set('events/trialev1', {{ title: 'Trial exam today', date: {{ __ts: {bg_at(9, 0)} }}, type: 'exam', target: 'all', note: '', createdBy: 'trial', createdAt: {{ __ts: {bg_at(8, 0)} }} }});
        return 1; }})()""")
    for _ in range(4):
        if "طالب" in (p.text("#demo-role") or ""): break
        p.click("#demo-role"); p.pump(0.35)
    feed = lambda: p.js("[...document.querySelectorAll('#view [data-ann]')].map((c) => c.innerText).join(' | ')") or ""
    def check(at, want_old, want_4pm, want_ev):
        p.click('[data-tab="info"]'); view_ready(p, f"دراستي ({at})")
        p.js("(async () => { (await import('/js/info.js')).openSec('events'); return 1; })()")
        p.wait("document.querySelector('#sheet-root #events') && !document.querySelector('#sheet-root #events .skel')", 10, f"المواعيد ({at}) ما انفتحت")
        ev = "Trial exam today" in (p.text("#sheet-root #events") or ""); close_sheet(p)
        p.click('[data-tab="feed"]'); view_ready(p, f"الرئيسية ({at})"); f = feed()
        got = ["Trial ends today (old" in f, "Trial ends today at 4 PM" in f, ev]
        if got != [want_old, want_4pm, want_ev]:
            raise TrialError(f"الساعة {at} ببغداد: [تبليغ ينتهي اليوم (23:59 القديمة)، تبليغ ينتهي 4، موعد اليوم] بالشاشة = {got}، المفروض {[want_old, want_4pm, want_ev]}")
    check("1:55", True, True, True)
    if "ينتهي اليوم" not in feed(): raise TrialError("1:55: تبليغ ينتهي اليوم بدون «⏳ ينتهي اليوم»")
    p.shot("clock_155")
    p.clock(bg_at(14, 5)); check("2:05", False, True, False)
    if not p.count("#view #to-arch"): raise TrialError("2:05: التبليغ اللي خلص ما راح لـ«📜 التبليغات السابقة»")
    p.shot("clock_205"); p.clock(bg_at(16, 1)); check("4:01", False, False, False)
    # 🎉 أكيتو (بابِلِم): بطاقة أيام 1–12 من نيسانو تختفي 2 الظهر من اليوم 12، والموكب باليوم 8 لحد 2 الظهر بس
    d8, d12 = p.js("""(async () => { const c = await import('/js/babcal.js'); let d8 = 0, d12 = 0;
      for (let t = Date.parse('2027-03-10T07:00:00Z'); t < Date.parse('2027-05-20T07:00:00Z'); t += 864e5) { const b = c.babDate(t); if (b.m === 0 && b.day === 8 && !d8) d8 = t; if (b.m === 0 && b.day === 12 && !d12) d12 = t; }
      return [d8, d12]; })()""")   # الساعة 10 الصبح ببغداد من يوم 8 ويوم 12
    def ak(at):
        p.clock(at); return p.js("(async () => { const a = (await import('/js/babui.js')).akitu(); return a ? [a.day, a.fest] : null; })()")
    got = [ak(d8), ak(d8 + (3 * 60 + 55) * 6e4), ak(d8 + (4 * 60 + 5) * 6e4), ak(d12 + (3 * 60 + 55) * 6e4), ak(d12 + (4 * 60 + 5) * 6e4)]
    if not (d8 and d12) or got != [[8, 1], [8, 1], [8, 0], [12, 0], None]:
        raise TrialError(f"أكيتو والساعة 2: [يوم 8 الصبح، 1:55، 2:05، يوم 12 1:55، 2:05] = {got} (المفروض [[8,1],[8,1],[8,0],[12,0],None])")
    # 🎞️ «ملف اليوم» (NORVIXO): امتحان اليوم يبين لحد 2 الظهر (endAt من timetable)، وبعدها الجاي
    ex = f"[{{ title: 'Trial exam today', at: {bg_at(9, 0)}, endAt: {bg_at(14, 0)} }}, {{ title: 'Trial exam later', at: {bg_at(9, 0) + 3 * 86400000}, endAt: {bg_at(14, 0) + 3 * 86400000} }}]"
    def brief(at):
        p.clock(at); return p.js(f"(async () => {{ const d = await (await import('/js/nvxfile.js')).briefData({{ exams: {ex} }}); return d.exam ? d.exam.title : null; }})()")
    got = [brief(bg_at(13, 55)), brief(bg_at(14, 5))]
    if got != ["Trial exam today", "Trial exam later"]: raise TrialError(f"«ملف اليوم» والساعة 2: [1:55، 2:05] = {got} (المفروض امتحان اليوم ثم الجاي)")
    p.errors("2 الظهر")

@journey("whatsnew", "🆕 «شنو الجديد»: البطاقة بالرئيسية ← الورقة ← كل زر يفتح أداته، وتختفي لمن تنشاف أو بعد 14 يوم")
def j_whatsnew(B, ctx):
    p = Page(B, ctx); login(p, "student")
    # الساعة على يوم أحدث أداة (حتى التجربة تبقى تشتغل بعد ما تعتق القائمة)
    last = p.js("(async () => (await import('/js/whatsnew.js')).NEW.map((x) => x.at).sort().pop())()")
    y, m, d = map(int, last.split("-")); day = int(datetime(y, m, d, 10, 0, tzinfo=BG).timestamp() * 1000)
    p.clock(day); p.click('[data-tab="info"]'); view_ready(p, "دراستي"); p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية")
    p.wait("document.querySelector('#nowstrip:not([hidden]) #newcard:not([hidden]) .wn-card')", 10, "بطاقة «🆕 شنو الجديد» ما طلعت بالرئيسية")
    p.js("(() => { document.getElementById('newcard').scrollIntoView({ block: 'center' }); return 1; })()"); p.pump(0.3)
    p.no_scroll("بطاقة الجديد"); p.shot("new_card")
    n = p.js("(async () => (await (await import('/js/whatsnew.js')).current()).length)()")
    p.click("#newcard [data-wn=open]", "«شوف الجديد ←»"); p.wait(f"document.querySelectorAll('#sheet-root .wn-i').length === {n}", 8, "ورقة «شنو الجديد» ناقصة")
    if p.count("#sheet-root .wn-i.st"): raise TrialError("أدوات الكادر طلعت للطالب")
    p.no_scroll("ورقة الجديد"); p.shot("new_sheet"); close_sheet(p)
    # كل زر يفتح أداته (الورقة تنسد أول، والأداة تبقى مفتوحة)
    live = set(p.js("(async () => (await (await import('/js/whatsnew.js')).current()).map((x) => x.id))()") or [])
    def tryit(gid, cond, what):
        if gid not in live: return   # الأداة عتقت (أكثر من 14 يوم عن أحدث أداة) — ما تطلع بالورقة أصلاً
        p.wait("!document.querySelector('#sheet-root .sheet')", 6, "الورقة اللي قبلها ما انسدت")   # لا نضغط زر بورقة دا تنسد
        p.js("(async () => { (await import('/js/whatsnew.js')).open(); return 1; })()"); p.wait(f"document.querySelector('#sheet-root.open [data-go=\"{gid}\"]')", 8, f"زر {what} ما طلع بالورقة")
        p.click(f'#sheet-root.open [data-go="{gid}"]', what); p.wait(cond, 10, f"زر {what} ما فتح أداته"); p.pump(0.5)
        if not p.js(f"!!({cond})"): raise TrialError(f"زر {what} فتح أداته وبعدين انسدت (رجوع التاريخ)")
    tryit("snap", "document.querySelector('#sheet-root.open .qs-pick')", "«📸 صوّر سؤال»"); close_sheet(p)
    tryit("off", "document.querySelector('#sheet-root.open .offp')", "«📴 جهّز»"); close_sheet(p)
    tryit("alt", "(document.getElementById('toast') || {}).textContent.includes('ماكو أخطاء')", "«🎯 أخطائي» (بدون أغلاط)")
    tryit("why", "document.querySelector('[data-tab=\"qbank\"].on') && !document.querySelector('#sheet-root.open')", "«افتح البنك»")
    tryit("srch", "document.querySelector('#sheet-root.open #sq')", "«ابحث»"); close_sheet(p)
    tryit("eli", "document.querySelector('.rdl')", "«افتح دفتري»")
    p.js("(async () => { (await import('/js/reader.js')).back && 0; history.back(); return 1; })()"); p.pump(0.8)
    tryit("bab", "document.documentElement.dataset.skin === 'babylon' && document.querySelector('.bab-gate')", "«🏛️ ادخل بابل»")
    if "bab" in live: p.click(".bab-gate .bg-skip", "«تخطّي»"); p.wait("!document.querySelector('.bab-gate')", 8, "«تخطّي» ما سكّر البوابة")   # (بـ WebGL أو بدونه) — وإذا الأداة عتقت ما تطلع البوابة
    tryit("bab2", "document.body.classList.contains('bab-city') && document.querySelectorAll('#bab-city .bc-pl').length >= 5", "«ادخل المدينة»")   # 🏛️ المدينة من «شنو الجديد» (الشكل بابل والبوابة انشافت اليوم)
    if "bab2" in live: p.click('#bab-city [data-bc="exit"]', "«رجوع للمنصة»"); p.wait("!document.body.classList.contains('bab-city')", 8, "«رجوع للمنصة» ما سدّ المدينة")
    p.js("(async () => { (await import('/js/skin.js')).setSkin('gold'); return 1; })()"); p.pump(0.4)
    tryit("gls", "document.documentElement.dataset.skin === 'glass'", "«🫧 جرّب زجاج»"); p.js("(async () => { (await import('/js/skin.js')).setSkin('gold'); return 1; })()"); p.pump(0.4)
    tryit("nvx", "document.documentElement.dataset.skin === 'norvixo' && document.querySelector('.nvx-intro')", "«🎞️ جرّب NORVIXO»")
    if p.count(".nvx-intro .ni-skip"): p.click(".nvx-intro .ni-skip", "«تخطّي»")
    if "nvx" in live: p.wait("!document.querySelector('.nvx-intro')", 8, "مقدمة NORVIXO ما انسدت")
    p.js("(async () => { (await import('/js/skin.js')).setSkin('gold'); return 1; })()"); p.pump(0.4)
    tryit("rcl", "localStorage.getItem('mucom50.recall') === '1' && document.querySelector('[data-tab=\"qbank\"].on') && !document.querySelector('#sheet-root.open')", "«🧠 شغّلها وافتح البنك»")
    tryit("evb", "document.querySelector('#sheet-root.open .evb .evb-h')", "«🧵 افتح لوحة الأدلة»"); close_sheet(p)
    tryit("nvx2", "document.documentElement.dataset.skin === 'norvixo' && (document.querySelector('.nvx-intro') || document.querySelector('.nva'))", "«🗄️ ادخل الأرشيف»")
    if p.count(".nvx-intro .ni-skip"): p.click(".nvx-intro .ni-skip", "«تخطّي»")
    if "nvx2" in live:
        p.wait("!document.querySelector('.nvx-intro') && document.querySelector('.nva.in')", 12, "«ادخل الأرشيف» ما فتح قاعة الأرشيف")
        p.click('.nva [data-a="exit"]', "«رجوع للمنصة»"); p.wait("!document.querySelector('.nva')", 6, "الأرشيف ما انسد")
    p.js("(async () => { (await import('/js/skin.js')).setSkin('gold'); return 1; })()"); p.pump(0.4)
    # انشافت ← البطاقة ما ترجع
    p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية"); p.pump(0.4)
    if p.count("#newcard .wn-card"): raise TrialError("بطاقة «شنو الجديد» رجعت بعد ما الطالب شاف الورقة")
    # «فهمت» يشيلها والشريط يترتّب
    p.js("(() => { Object.keys(localStorage).filter((k) => k.startsWith('mucom50.new.')).forEach((k) => localStorage.removeItem(k)); return 1; })()")
    p.click('[data-tab="info"]'); view_ready(p, "دراستي"); p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية")
    p.wait("document.querySelector('#newcard .wn-card')", 8, "البطاقة ما رجعت بعد مسح «انشافت»"); p.click('#newcard [data-wn="ok"]', "«فهمت»"); p.pump(0.3)
    if p.count("#newcard .wn-card") or not p.js("document.getElementById('newcard').hidden"): raise TrialError("«فهمت» ما شال البطاقة من الشريط")
    # بـ«؟» التعليمات تبقى
    p.click("#t-help", "«؟»"); p.wait("document.querySelector('#sheet-root #hlp-new')", 8, "«🆕 شنو الجديد» ما طلع بالتعليمات")
    p.click("#sheet-root #hlp-new"); p.wait(f"document.querySelectorAll('#sheet-root .wn-i').length === {n}", 8, "«شنو الجديد» ما انفتح من التعليمات"); close_sheet(p)
    # بعد 14 يوم تختفي وحدها
    p.js("(() => { Object.keys(localStorage).filter((k) => k.startsWith('mucom50.new.')).forEach((k) => localStorage.removeItem(k)); return 1; })()")
    p.clock(day + 15 * 864e5); p.click('[data-tab="info"]'); view_ready(p, "دراستي"); p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية"); p.pump(0.4)
    if p.count("#newcard .wn-card") or p.js("(async () => (await (await import('/js/whatsnew.js')).current()).length)()"): raise TrialError("«شنو الجديد» بقى بعد 15 يوم")
    p.errors("شنو الجديد (طالب)")
    # الكادر: أدواتهم فوك، و«📋 المراجعة» تنفتح
    p2 = Page(B, B.new_ctx()); login(p2, "rep")
    # ساعة الكادر على يوم أحدث أداة للكادر (أدواتهم أقدم — والقائمة تعتق كل ما تنضاف أداة طلاب جديدة)
    sl = p2.js("(async () => (await import('/js/whatsnew.js')).NEW.filter((x) => x.staff).map((x) => x.at).sort().pop())()") or last
    y2, m2, d2 = map(int, sl.split("-")); p2.clock(int(datetime(y2, m2, d2, 10, 0, tzinfo=BG).timestamp() * 1000))
    p2.js("(async () => { (await import('/js/whatsnew.js')).open(); return 1; })()"); p2.wait("document.querySelectorAll('#sheet-root .wn-i.st').length >= 2", 8, "أدوات الكادر ما طلعت للممثل")
    p2.click('#sheet-root [data-go="s-rev"]', "«📋 المراجعة»"); p2.wait("document.querySelector('#sheet-root.open #rv')", 10, "«المراجعة» ما انفتحت من «شنو الجديد»")
    close_sheet(p2); p2.pump(0.3)   # 🎛️ المتحكم (حسن بس) ← يفتح الإدارة على «مساعد الإدارة»
    p2.js("(async () => { (await import('/js/whatsnew.js')).open(); return 1; })()"); p2.wait("document.querySelector('#sheet-root.open [data-go=\"s-ctl\"]')", 8, "«🎛️ المتحكم» ما طلع لحسن بـ«شنو الجديد»")
    p2.click('#sheet-root.open [data-go="s-ctl"]', "«افتح المتحكم»"); p2.wait("document.querySelectorAll('#view .ctl .ctl-c').length === 5", 15, "«افتح المتحكم» ما فتح المتحكم")
    # 📣 مسودة تبليغ بالأدوات الجديدة (ما تنتشر — الممثل يراجعها)
    close_sheet(p2); p2.pump(0.3)
    p2.js("(async () => { (await import('/js/whatsnew.js')).open(); return 1; })()"); p2.wait("document.querySelector('#sheet-root.open #wn-ann')", 8, "زر «📣 سوّيها تبليغ» ما طلع للممثل")
    p2.click("#sheet-root #wn-ann", "«📣 سوّيها تبليغ للدفعة»")
    p2.wait("(document.querySelector('#sheet-root.open #cmp input[name=title]') || {}).value === '🆕 أدوات جديدة بالمنصة' && document.querySelector('#sheet-root #cmp textarea[name=body]').value.includes('«ليش؟» لكل خيار')", 10, "مسودة التبليغ ما انفتحت بالأدوات الجديدة")
    if "📋" in (p2.js("document.querySelector('#sheet-root #cmp textarea[name=body]').value") or ""): raise TrialError("أدوات الكادر دخلت بتبليغ الطلاب")
    p2.errors("شنو الجديد (الممثل)")

@journey("glass", "🫧 «زجاج» (الشكل الرابع، 26/12): الزر بالرئيسية ← البطاقات شفافة وحوافها تلمع، الشريط كبسولة عايمة بعدسة، بلا تمرير عرضي بكل الخانات (360) ← ورقة وشكل خفيف للتلفون الثقيل ← ينحفظ ويرجع بعد الفتح ← الرجوع للذهبي ينظف كلشي (نهاري وليلي)")
def j_glass(B, ctx):
    for dark in (False, True):
        p = Page(B, B.new_ctx() if dark else ctx, dark=dark); login(p, "student")
        p.click('.hello .sk-tog [data-skin="glass"]', "«زجاج»")
        p.wait("document.documentElement.dataset.skin === 'glass' && localStorage.getItem('mucom50.skin') === 'glass'", 5, "«زجاج» ما تطبّق"); p.pump(0.8)
        g = p.js("""(() => { const c = document.querySelector('.card, .wn-card'), t = document.querySelector('.tabs'), s = getComputedStyle(c), q = getComputedStyle(t), r = t.getBoundingClientRect(), a = (x) => { const v = (x.match(/[\\d.]+/g) || []).map(Number); return v.length > 3 ? v[3] : 1; };
          return { a: a(s.backgroundColor), sh: s.boxShadow.split('inset').length - 1, l: r.left, b: innerHeight - r.bottom, bf: q.backdropFilter, w: getComputedStyle(document.body, '::before').backgroundImage.length, tc: document.querySelector('meta[name=theme-color]').content }; })()""")
        if g["a"] > .8 or g["sh"] < 4: raise TrialError(f"البطاقة مو زجاج: {g}")
        if g["l"] < 6 or g["b"] < 6: raise TrialError(f"الشريط السفلي مو كبسولة عايمة: {g}")
        if "url(" not in g["bf"]: raise TrialError(f"عدسة الشريط ما اشتغلت: {g['bf']}")
        if g["w"] < 200: raise TrialError("خلفية الزجاج ما طلعت")
        for t in TABS:
            p.click(f'[data-tab="{t}"]'); view_ready(p, f"زجاج — {t}"); p.pump(0.3); p.no_scroll(f"زجاج — {t}")
            if t == "feed" or not dark: p.shot(f"glass_{t}{'_dk' if dark else ''}")
        p.js("(async () => { const ui = await import('/js/ui.js'); ui.openSheet('<p id=tr-gl>Trial glass</p>'); return 1; })()"); p.wait("document.querySelector('#sheet-root.open #tr-gl')", 4, "الورقة ما انفتحت بالزجاج"); p.pump(0.4)
        if "blur" not in (p.js("getComputedStyle(document.querySelector('#sheet-root .sheet')).backdropFilter") or ""): raise TrialError("الورقة بلا ضباب")
        close_sheet(p)
        p.js("document.documentElement.dataset.gl = 'lite'; 1")
        if p.js("getComputedStyle(document.querySelector('.tabs')).backdropFilter") != "none": raise TrialError("الشكل الخفيف بعده بيه ضباب")
        p.js("delete document.documentElement.dataset.gl; 1"); p.errors("زجاج")
        if not dark:
            p.js("location.reload(); 1"); p.pump(1.2); p.wait("document.documentElement.dataset.skin === 'glass' && document.querySelector('.tabs, .lx')", 15, "«زجاج» ما بقى بعد إعادة الفتح"); p.pump(1); p.shot("glass_land"); login(p, "student")
        p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية")
        p.click('.hello .sk-tog [data-skin="gold"]', "«ذهبي»"); p.wait("!document.documentElement.dataset.skin", 5, "ما رجع للذهبي"); p.pump(0.4)
        if p.js("getComputedStyle(document.querySelector('.tabs')).backdropFilter.includes('url(') || getComputedStyle(document.body, '::before').content !== 'none' && !document.body.classList.contains('xmas')"): raise TrialError("الرجوع للذهبي خلّى شي من الزجاج")

@journey("norvixo", "🎞️ «NORVIXO»: المقدمة (الحلقة وN، وسؤال الصوت)، اسم القسم الأرشيفي ينكتب بآلة كاتبة وشريط فلم بين الأقسام، «اللحظة الأولى» بمصادرها، «ملف اليوم»، «ملفّك ينكشف»، رقم أرشيف المحاضرة وختم RECOVERED، «استرجع قبل لا تشوف» و«نهاية البكرة»، قاعة الأرشيف 3D (شاشة العرض، كارت الدرج، إنجازاتك، ملف اليوم/الأسبوع ولوحة الأدلة من الطاولة)، ظرف الأسبوع يوم الجمعة، الرجوع للذهبي، والنقل من البنفسجي")
def j_norvixo(B, ctx):
    for dark in (False, True):
        p = Page(B, B.new_ctx() if dark else ctx, dark=dark); login(p, "student")
        if p.count('.hello .sk-tog [data-skin="norvixo"]') != 1 or p.count('.hello .sk-tog [data-skin="plum"]'): raise TrialError("زر الأشكال لازم بيه NORVIXO بدل البنفسجي")
        p.click('.hello .sk-tog [data-skin="norvixo"]', "«NORVIXO»")
        p.wait("document.documentElement.dataset.skin === 'norvixo' && localStorage.getItem('mucom50.skin') === 'norvixo'", 5, "وضع NORVIXO ما تطبّق")
        # 🎬 المقدمة الكاملة: أول مرة تسأل عن الصوت، وبعدين الحلقة وN والكلمات
        p.wait("document.querySelector('.nvx-intro .ni-ask [data-a]')", 6, "المقدمة ما طلعت (أو ما سألت عن الصوت أول مرة)")
        p.shot("nvx_intro_dk" if dark else "nvx_intro"); p.no_scroll("مقدمة NORVIXO")
        p.click('.nvx-intro .ni-ask [data-a="0"]', "«بصمت»")
        p.wait("localStorage.getItem('mucom50.nvx.snd') === '0' && document.querySelector('.nvx-intro.go, .nvx-intro.still')", 6, "«بصمت» ما انحفظ أو المقدمة ما بدت")
        if p.count(".nvx-intro .ni-skip"): p.click(".nvx-intro .ni-skip", "«تخطّي»")   # (تقليل الحركة: تسد وحدها)
        p.wait("!document.querySelector('.nvx-intro') && !document.body.classList.contains('nvx-intro-on')", 6, "«تخطّي» ما سكّر المقدمة")
        # 🗂️ نفس المنصة، واسم القسم الأرشيفي تحت اسمها
        sub = "((document.querySelector('.shell > .top .top-center small.nvx-sub') || {}).textContent || '')"
        p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية بـ NORVIXO")
        p.wait(f"{sub}.startsWith('السجل') && getComputedStyle(document.querySelector('.shell > .tabs')).display !== 'none'", 6, "اسم «السجل · LOG» ما طلع تحت اسم المنصة")
        # 📜 «اللحظة الأولى» بعد التحية، بمصادرها، والتالية وكل اللحظات
        p.wait("(document.querySelector('.hello') || {}).nextElementSibling && document.querySelector('.hello').nextElementSibling.classList.contains('nvx-home') && document.querySelector('.nvx-home .nvx-frag')", 8, "«اللحظة الأولى» ما طلعت بعد التحية")
        p.wait("document.querySelector('.nvx-docs .nvx-doc, .nvx-docs .nvx-empty')", 8, "«ملفّك ينكشف» ما انملى")
        p.wait("document.querySelectorAll('.nvx-home .nvb .nvb-l li').length === 4 && document.querySelector('.nvx-home .nvb .nvb-go') && (document.querySelector('.nvx-frag') || {}).nextElementSibling === document.querySelector('.nvb')", 10, "«ملف اليوم» ما طلع بعد «اللحظة الأولى» (4 سطور وزر «ابدي»)")
        p.no_scroll("الرئيسية بـ NORVIXO"); p.shot("nvx_home_dk" if dark else "nvx_home")
        if not dark:
            p.click(".nvx-home .nvx-frag", "«اللحظة الأولى»")
            p.wait("document.querySelectorAll('#sheet-root.open .nvx-sh .nvx-src a[href^=\"https://\"]').length >= 1 && document.querySelectorAll('#sheet-root.open .nvx-sh .nvx-tag').length >= 2", 6, "ورقة اللحظة بلا مصادر أو بلا «موثّق/متخيَّل»")
            t1 = p.text("#sheet-root.open .nvx-sh h2"); p.shot("nvx_moment")
            p.click("#sheet-root.open .nvx-nav [data-mv]:last-child", "«التالية»"); p.wait(f"(document.querySelector('#sheet-root.open .nvx-sh h2') || {{}}).textContent && document.querySelector('#sheet-root.open .nvx-sh h2').textContent !== {json.dumps(t1)}", 6, "«التالية» ما فتحت لحظة ثانية")
            p.click("#sheet-root.open .nvx-nav [data-all]", "«كل اللحظات»"); p.wait("document.querySelectorAll('#sheet-root.open .nvx-idx [data-m]').length >= 12", 6, "«كل اللحظات» ما بيها اللحظات")
            close_sheet(p)
            p.click(".nvx-home .nvb-more", "«ملف اليوم» كامل"); p.wait("document.querySelectorAll('#sheet-root.open .nvb-sh .nvb-l li').length === 4 && document.querySelectorAll('#sheet-root.open .nvb-x [data-x]').length === 3", 8, "ورقة «ملف اليوم» ناقصة"); close_sheet(p)
            for tb, nm in (("lectures", "الشذرات"), ("qbank", "الاسترجاع"), ("info", "ملفّك")):
                p.click(f'[data-tab="{tb}"]')
                if tb == "lectures": p.wait("document.querySelector('#nvx-cut.on') && /^REEL 02 · FRAGMENTS/.test(document.querySelector('#nvx-cut .t span').textContent) && /^FR \\d{4}/.test(document.querySelector('#nvx-cut .b span').textContent)", 3, "شريط الفلم (REEL · FR) ما طلع بين الأقسام")
                p.wait(f"{sub}.startsWith({json.dumps(nm)}) && !document.querySelector('.top-center small.nvx-sub.typing')", 8, f"خانة {tb} بـ NORVIXO اسمها الأرشيفي مو «{nm}» (أو الآلة الكاتبة ما خلصت)"); p.no_scroll(f"خانة {tb} بـ NORVIXO")
            # 🗂️ رقم الأرشيف على صف المحاضرة، و«خلصتها» = ختم RECOVERED
            p.click('[data-tab="lectures"]'); view_ready(p, "المحاضرات")
            p.js("(async () => { const L = await import('/js/lectures.js'), st = await import('/js/state.js'); const s = (await st.getSubjects()).filter((x) => x.stage === st.currentStage())[0]; await st.getLecturesOf(s.id); L.setSubject(s.id); await L.renderLectures(document.getElementById('view')); return 1; })()")
            p.wait("document.querySelector('#view .lk-row .lk-tx[data-arc]') && /^[A-Z؀-ۿ]{1,4}-L?[0-9·]/.test(document.querySelector('#view .lk-row .lk-tx[data-arc]').dataset.arc) && getComputedStyle(document.querySelector('#view .lk-row .lk-tx[data-arc]'), '::before').content.length > 4", 10, "رقم الأرشيف (مثل PAT-07) ما طلع على صف المحاضرة")
            p.js("(() => { document.querySelectorAll('#view .lk-row.done [data-done]').forEach((b) => b.click()); return 1; })()"); p.pump(0.6)
            p.click("#view .lk-row:not(.done) [data-done]", "«خلصتها»"); p.wait("document.querySelector('.nvx-stamp .ns-in b') && document.querySelector('.nvx-stamp .ns-in b').textContent === 'RECOVERED'", 4, "ختم RECOVERED ما طلع لما خلصت محاضرة")
            p.shot("nvx_stamp"); p.wait("!document.querySelector('.nvx-stamp')", 4, "الختم ما راح وحده")
            # 🧠 «استرجع قبل لا تشوف»: بالتدريب الخيارات مغطّاة لحد ما يكشفها، وزر 🧠 يطفيها
            p.js("(async () => { (await import('/js/qbank.js')).quiz([{ id: 'trial-nv1', q: 'Trial: recall first?', o: ['Trial A', 'Trial B', 'Trial C', 'Trial D'], a: 1, x: 'Trial explanation' }], { title: 'Trial', bid: 'trial', practice: true, track: false }); return 1; })()")
            p.wait("document.querySelector('#sheet-root.open .qz-opts.qz-cov #qz-rev1') && [...document.querySelectorAll('#sheet-root.open .qz-o')].every((b) => b.disabled)", 6, "بـ NORVIXO الخيارات لازم تكون مغطّاة أول")
            p.shot("nvx_recall")
            p.click("#sheet-root.open #qz-rev1", "«اكشف الخيارات»"); p.wait("!document.querySelector('#sheet-root.open .qz-cov') && [...document.querySelectorAll('#sheet-root.open .qz-o')].every((b) => !b.disabled)", 5, "«اكشف الخيارات» ما كشفها")
            p.click('#sheet-root.open .qz-o[data-o="1"]', "الخيار الصح"); p.wait("document.querySelector('#sheet-root.open .qz-o.ok')", 5, "الجواب ما انكشف بعد الاختيار")
            p.click("#sheet-root.open #qz-rc", "🧠"); p.wait("localStorage.getItem('mucom50.recall') === '0'", 4, "زر 🧠 ما طفى «استرجع قبل لا تشوف»")
            # 🎞️ نهاية البكرة: النتيجة والوقت والختم
            p.click("#sheet-root.open #qz-fin", "«إنهاء»"); p.wait("document.querySelector('#sheet-root.open .qz-end.reel .qz-reel .qr-big b') && document.querySelector('#sheet-root.open .qz-reel .qr-meta .ok') && document.querySelector('.nvx-stamp')", 6, "«نهاية البكرة» (أو الختم) ما طلعت بعد الاختبار")
            p.no_scroll("نهاية البكرة"); p.shot("nvx_reel")
            close_sheet(p)
        # 🗄️ قاعة الأرشيف: الأدراج (بالـ 3D بـ GitHub، وبدونه أزرار) تفتح الأقسام
        p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية بـ NORVIXO")
        p.click(".hello-nvx", "«ادخل الأرشيف»")
        p.wait("document.querySelector('.nva.in') && document.querySelectorAll('.nva .nva-d[data-k]').length >= 8 && document.querySelector('.nva .nva-d.red[data-k=\"rec\"]') && !document.querySelector('.nva [data-k=\"moments\"]')", 15, "قاعة الأرشيف ما انفتحت (أو أدراجها ناقصة، أو درج «إنجازاتك» ماكو)")
        st = p.js("(async () => (await import('/js/nvxarch.js')).state())()") or {}
        if not st.get("flat"):
            p.wait("[...document.querySelectorAll('.nva .nva-d, .nva .nva-obj, .nva .nva-env')].every((b) => getComputedStyle(b).visibility === 'visible')", 8, "أسماء الأدراج والأغراض ما طلعت (3D)")
            p.wait("getComputedStyle(document.querySelector('.nva .nva-scr')).visibility === 'visible' && /matrix3d/.test(document.querySelector('.nva .nva-scr').style.transform)", 8, "شاشة العرض ما انعرضت عليها لحظة اليوم (3D)")
        p.wait("document.querySelector('.nva .nva-ask:not([hidden]), .nva .nva-snd')", 4, "زر/سؤال صوت الأرشيف ما موجود")
        if p.js("[...document.querySelectorAll('.hlp-pop, .fab')].some((e) => e.offsetParent !== null || getComputedStyle(e).display !== 'none' && e.getClientRects().length)"): raise TrialError("نافذة تعليمات (أو زر) طالعة فوك قاعة الأرشيف")
        p.no_scroll("قاعة الأرشيف"); p.shot("nvx_archive_dk" if dark else "nvx_archive")
        # 🎬 شاشة العرض = لحظة اليوم (بالـ 3D هي ورا الرسم: الدوسة على الرسم فوكها)
        if st.get("flat"): p.click(".nva .nva-scr", "شاشة العرض")
        else: p.js("(() => { const r = document.querySelector('.nva .nva-scr').getBoundingClientRect(), cv = document.querySelector('.nva .nva-cv'); cv.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height * 0.35 })); return 1; })()")
        p.wait("document.querySelector('#sheet-root.open .nvx-sh .nvx-src a') && document.querySelector('#sheet-root.open [data-all]')", 8, "شاشة العرض ما فتحت لحظة اليوم")
        p.click("#sheet-root.open [data-all]", "«كل اللحظات»"); p.wait("document.querySelectorAll('#sheet-root.open .nvx-idx [data-m]').length >= 12", 6, "«كل اللحظات» ما بيها اللحظات")
        close_sheet(p); p.wait("document.querySelector('.nva.in')", 4, "الأرشيف انسد ويا اللحظة")
        # 🗂️ الطاولة: الآلة الكاتبة = ملف اليوم، الظرف = ملف الأسبوع، المكبّرة = لوحة الأدلة
        for sel, want, nm in (('.nva [data-a="brief"]', ".nvb-sh .nvb-l li", "ملف اليوم"), ('.nva [data-a="week"]', ".nvw-sh .nvw-strip span", "ملف الأسبوع"), ('.nva [data-a="board"]', ".evb .evb-h", "لوحة الأدلة")):
            p.click(sel, nm); p.wait(f"document.querySelector('#sheet-root.open {want}')", 8, f"«{nm}» ما انفتح من الطاولة"); close_sheet(p)
        # كارت الدرج: يطلع بملخص القسم ← «رجّع الدرج» / «افتح»
        p.click('.nva [data-k="qbank"]', "درج «بنك الأسئلة»")
        p.wait("document.querySelector('.nva .nva-card.up h3') && !document.querySelector('.nva .nva-card .nc-wait') && document.querySelectorAll('.nva .nva-card .nc-l li').length >= 1", 8, "كارت درج «بنك الأسئلة» ما طلع بملخصه")
        p.no_scroll("كارت الدرج"); p.shot("nvx_card_dk" if dark else "nvx_card")
        p.click('.nva [data-c="back"]', "«رجّع الدرج»"); p.wait("document.querySelector('.nva.in .nva-card[hidden]')", 6, "«رجّع الدرج» ما سد الكارت (أو الأرشيف انسد)")
        p.pump(0.5)
        p.click('.nva [data-k="rec"]', "درج «إنجازاتك»"); p.wait("document.querySelector('.nva .nva-card.up.red [data-c=\"go\"]')", 8, "كارت «إنجازاتك» ما طلع")
        p.click('.nva [data-c="go"]', "«افتح إنجازاتك»"); p.wait("document.querySelector('#sheet-root.open .nvr-sh h2') && document.querySelector('.nva.in')", 8, "«إنجازاتك» ما انفتحت (أو الأرشيف انسد)")
        if not p.js("!!document.querySelector('#sheet-root.open .nvr-f em, #sheet-root.open .nvr-sh .nvx-empty')"): raise TrialError("«إنجازاتك»: لا ملفات مختومة ولا رسالة فارغة")
        close_sheet(p)
        p.wait("(() => { const b = document.querySelector('.nva [data-k=\"qbank\"]'); return b && !document.querySelector('.nva .nva-card.up'); })()", 6, "الكارت بقى مفتوح")
        p.pump(0.6); p.click('.nva [data-k="qbank"]', "درج «بنك الأسئلة»"); p.wait("document.querySelector('.nva .nva-card.up [data-c=\"go\"]')", 8, "كارت «بنك الأسئلة» ما رجع يطلع")
        p.click('.nva [data-c="go"]', "«افتح بنك الأسئلة»")
        p.wait(f"!document.querySelector('.nva') && document.body.classList.contains('tab-qbank') && {sub}.startsWith('الاسترجاع')", 10, "«افتح» بكارت «بنك الأسئلة» ما فتح البنك")
        p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية بـ NORVIXO")
        p.click(".hello-nvx", "«ادخل الأرشيف»"); p.wait("document.querySelector('.nva.in')", 10, "الأرشيف ما رجع ينفتح")
        p.click('.nva [data-a="exit"]', "«رجوع للمنصة»"); p.wait("!document.querySelector('.nva') && !document.body.classList.contains('nva-on')", 6, "«رجوع للمنصة» ما سد الأرشيف")
        # 🎨 الذهبي يرجّع كلشي
        p.click('.hello .sk-tog [data-skin="gold"]', "«ذهبي»")
        p.wait("!document.documentElement.dataset.skin && !document.querySelector('.nvx-home') && !document.querySelector('.top-center small.nvx-sub')", 6, "الرجوع للذهبي ما شال NORVIXO")
        p.errors("NORVIXO (غامق)" if dark else "NORVIXO")
    # ✉️ ظرف الأسبوع: يوم الجمعة يوصل مختوم للأسبوع اللي فات (إذا بيه دراسة) — ينفتح وما يرجع
    fri = datetime.now(BG); fri = (fri + timedelta(days=(4 - fri.weekday()) % 7 or 7)).replace(hour=10, minute=0, second=0, microsecond=0)
    p = Page(B, B.new_ctx()); p.clock(int(fri.timestamp() * 1000)); login(p, "student")
    p.js("""(async () => { const F = await import('/js/nvxfile.js'), Z = await import('/js/zonecore.js'); const ws = F.lastWeek();
        Z.addTime(2700, 'trial', ws + 864e5 + 5 * 36e5); Z.addTime(3600, 'trial', ws + 3 * 864e5 + 5 * 36e5); Z.save();
        localStorage.setItem('mucom50.nvx.intro', new Date().toLocaleDateString('en-CA')); localStorage.setItem('mucom50.nvx.snd', '0'); (await import('/js/skin.js')).setSkin('norvixo'); return 1; })()""")
    p.wait("document.querySelector('.nvx-intro .ni-skip')", 8, "مقدمة NORVIXO ما طلعت"); p.click(".nvx-intro .ni-skip", "«تخطّي»"); p.wait("!document.querySelector('.nvx-intro')", 6, "المقدمة ما انسدت")
    if not p.js("(async () => { const F = await import('/js/nvxfile.js'); return (await F.weekData(F.lastWeek())).any; })()"): raise TrialError("بيانات التجربة: وقت الأسبوع اللي فات ما انحفظ بالزون")
    p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية (الجمعة)")
    p.wait("document.querySelector('.nvx-home .nvb .nvb-go')", 25, "«ملف اليوم» ما خلص يوم الجمعة (الرئيسية بـ NORVIXO)")
    try: p.wait("document.querySelector('.nvx-home .nvw .nvw-seal') && /SEALED/.test(document.querySelector('.nvx-home .nvw').textContent)", 20, "ظرف الأسبوع ما وصل يوم الجمعة")
    except TrialError:
        dg = p.js("(async () => { const F = await import('/js/nvxfile.js'), ws = F.lastWeek(), d = await F.weekData(ws); return { any: d.any, secs: d.secs, opened: F.weekOpened(ws), skin: document.documentElement.dataset.skin, homes: document.querySelectorAll('.nvx-home').length, kids: [...document.querySelectorAll('.nvx-home > *')].map((x) => x.className).join(',') }; })()")
        raise TrialError(f"ظرف الأسبوع ما وصل يوم الجمعة — {dg}")
    p.click(".nvx-home .nvw", "ظرف الأسبوع"); p.wait("document.querySelectorAll('#sheet-root.open .nvw-strip span').length === 7 && document.querySelectorAll('#sheet-root.open .nvw-g div').length === 4 && /1س 45د/.test(document.querySelector('#sheet-root.open .nvw-g').textContent)", 8, "ملف الأسبوع ناقص (7 أيام، 4 أرقام، 1س 45د)")
    p.no_scroll("ملف الأسبوع"); p.shot("nvx_week"); close_sheet(p)
    p.click('[data-tab="qbank"]'); view_ready(p, "البنك"); p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية")
    p.pump(1.5)
    if p.count(".nvx-home .nvw"): raise TrialError("ظرف الأسبوع رجع بعد ما انفتح")
    p.errors("ظرف الأسبوع")
    # 💜→🎞️ اللي چان مختار البنفسجي: ينتقل لـ NORVIXO قبل ما الصفحة تنرسم
    p = Page(B, B.new_ctx()); login(p, "student")
    p.js("(() => { localStorage.setItem('mucom50.skin', 'plum'); localStorage.setItem('mucom50.nvx.intro', new Date().toLocaleDateString('en-CA')); return 1; })()")
    p.js("(() => { location.reload(); return 1; })()"); p.pump(1.0)
    p.wait("document.documentElement.dataset.skin === 'norvixo' && localStorage.getItem('mucom50.skin') === 'norvixo'", 15, "اللي چان على البنفسجي ما انتقل لـ NORVIXO")
    p.errors("النقل من البنفسجي")

@journey("babylon", "🏛️ «بابِلِم»: 4 أشكال، الدخول من البوابة، المنصة بنظامها المعتاد واسم كل قسم البابلي تحتها (دوسته = معناه بمصادره)، مدينة بابل 3D من زر الرئيسية (الأماكن تفتح الأقسام، أسهم التحرك والتقريب، «رجوع للمنصة»، «الألواح»)، التقويم البابلي، بطاقات بمصادر، السماء الحقيقية، ومرة باليوم بدون أيام الامتحانات")
def j_babylon(B, ctx):
    for dark in (False, True):
        p = Page(B, B.new_ctx() if dark else ctx, dark=dark); login(p, "student")
        if p.count('.hello .sk-tog [data-skin]') != 4: raise TrialError("زر شكل المنصة لازم بيه 4 خيارات")
        p.click('.hello .sk-tog [data-skin="babylon"]', "«بابِلِم»")
        p.wait("document.documentElement.dataset.skin === 'babylon' && localStorage.getItem('mucom50.skin') === 'babylon'", 5, "وضع «بابِلِم» ما تطبّق")
        p.wait("document.querySelector('.bab-gate')", 5, "الدخول من بوابة عشتار ما طلع")
        p.wait("document.querySelector('.bab-gate .bg-flat :is(svg,img)') || (document.querySelector('.bab-gate.on canvas') && !document.querySelector('.bab-gate .bg-flat'))", 15, "البوابة ما انرسمت (ولا صورتها الثابتة)")
        p.no_scroll("البوابة"); p.shot("bab_gate_dk" if dark else "bab_gate")
        p.click(".bab-gate .bg-skip", "«تخطّي»"); p.wait("!document.querySelector('.bab-gate')", 6, "«تخطّي» ما سكّر البوابة")
        p.wait("getComputedStyle(document.querySelector('.hello')).backgroundImage.includes('lion-v1') && getComputedStyle(document.querySelector('.hello-gate')).display !== 'none'", 8, "صورة الأسد أو زر البوابة ما طلعوا بالتحية")
        # 📷 خامات حقيقية: الهيدر طابوق مزجّج، والبطاقات طين (بالليل بازلت)
        tx = p.js("(() => { const t = getComputedStyle(document.querySelector('.top')).backgroundImage, c = document.querySelector('.card,.qb-card,.lec,.wn-card'); return [t.includes('wall-v2'), c ? getComputedStyle(c).backgroundImage : 'none']; })()")
        if not tx[0]: raise TrialError("الهيدر بـ«بابِلِم» مو طابوق مزجّج (wall-v2)")
        # 23/12: وضع الدراسة بطاقاته شفافة — ملمس الطين فوگها چان يطلع بلاطات رمادية والكلام ما ينقرا
        if p.js("(() => { const s = document.createElement('div'); s.id = 'study'; s.innerHTML = '<div class=\\'card\\'>x</div>'; document.body.append(s); const b = getComputedStyle(s.firstChild).backgroundImage; s.remove(); return b; })()") != "none": raise TrialError("ملمس الطين رجع على بطاقات وضع الدراسة الشفافة (بلاطات رمادية)")
        # 🏛️ (14/12) بابل بنظام المنصة المعتاد: الهيدر والشريط والرئيسية يبقون، واسم القسم البابلي صغير تحت اسم المنصة
        if p.js("getComputedStyle(document.querySelector('.shell > .top')).display === 'none' || getComputedStyle(document.querySelector('.shell > .tabs')).display === 'none' || document.body.classList.contains('bab-city')"): raise TrialError("بوضع بابل لازم الهيدر والشريط والرئيسية يبقون (المدينة بس من زرها)")
        sub = "((document.querySelector('.shell > .top .top-center small.bab-sub') || {}).textContent || '')"
        p.wait(f"{sub}.startsWith('المنادي')", 6, "اسم القسم البابلي (المنادي) ما طلع تحت اسم المنصة")
        p.no_scroll("الرئيسية بـ«بابِلِم»"); p.shot("bab_home_dk" if dark else "bab_home")
        # 🏛️ زر «ادخل مدينة بابل» بالرئيسية: المدينة فوك المنصة (اختيار الشكل شغّل البوابة اليوم، فتنفتح على طول)
        p.click(".hello-gate", "«🏛️ ادخل مدينة بابل»")
        p.wait("document.body.classList.contains('bab-city') && document.querySelectorAll('#bab-city .bc-pl').length >= 5", 20, "مدينة بابل ما طلعت من زرها")
        p.no_scroll("مدينة بابل"); p.shot("bab_city_dk" if dark else "bab_city")
        # 🔊 أول مرة يسأل عن الأصوات (ما يطلع صوت فجأة)، و«لا» يحفظ الاختيار ويختفي
        p.wait("document.querySelector('#bab-city .bx-ask [data-a]')", 6, "سؤال «أصوات بابل» ما طلع أول مرة")
        p.click('#bab-city .bx-ask [data-a="0"]', "«لا، بعدين»"); p.wait("localStorage.getItem('mucom50.bab.snd') === '0' && !document.querySelector('#bab-city .bx-ask')", 4, "«لا» ما انحفظ أو السؤال ما اختفى")
        if not dark:
            # 🕹️ أسهم التحرك (حسن 15/12): بالـ 3D (بـ GitHub بيه WebGL) «قرّب» يقرّب، «لكدّام» يمشي لكدّام، «لف» يلف، والنص يرجّع المنظر الأول؛ بالمسطّح (بلا WebGL) ما تطلع
            p.js("(async () => { window.__bc = await import('/js/babcity.js'); return 1; })()")
            if p.js("document.querySelector('#bab-city').classList.contains('flat')"):
                if p.js("getComputedStyle(document.querySelector('#bab-city .bc-nav')).display") != "none": raise TrialError("أسهم التحرك طالعة بالمدينة المسطّحة (بلا 3D)")
            else:
                import math
                if p.count("#bab-city .bc-nav [data-nav]") != 9: raise TrialError("أزرار التحرك ناقصة (لازم 9: 4 أسهم، لفّتين، قرّب، بعّد، المنظر الأول)")
                idle = "(() => { const c = window.__bc.camState(); return c && !c.nav && !c.fly; })()"
                p.wait(idle, 8, "المدينة بعدها تطير"); c0 = p.js("window.__bc.camState()")
                def act(k, what):
                    p.click(f'#bab-city .bc-nav [data-nav="{k}"]', what); p.pump(0.1); p.wait(idle, 8, f"{what}: الحركة ما خلصت"); return p.js("window.__bc.camState()")
                c1 = act("zi", "«قرّب»")
                if not c1["d"] < c0["d"] * 0.9: raise TrialError(f"«قرّب» ما قرّب: {c0['d']:.0f} ← {c1['d']:.0f}")
                c2 = act("up", "«لكدّام»"); fw = -(c2["t"][0] - c1["t"][0]) * math.sin(c2["yaw"]) - (c2["t"][2] - c1["t"][2]) * math.cos(c2["yaw"])
                if not fw > 0.08 * c2["d"]: raise TrialError(f"«لكدّام» ما مشى لكدّام: {fw:.0f} (البعد {c2['d']:.0f})")
                c3 = act("rl", "«لف عكس الساعة»")
                if not c3["yaw"] < c2["yaw"] - 0.08: raise TrialError(f"«لف عكس الساعة» ما لف: {c2['yaw']:.3f} ← {c3['yaw']:.3f}")
                p.shot("bab_nav")
                c4 = act("home", "«المنظر الأول»")
                if abs(c4["yaw"] - c4["yaw0"]) > 1e-3 or abs(c4["d"] - c0["d"]) > 80 or math.hypot(c4["t"][0] - c0["t"][0], c4["t"][2] - c0["t"][2]) > 0.12 * c0["d"]: raise TrialError(f"«المنظر الأول» ما رجّع الكاميرا: {c0} ← {c4}")
        if not dark:
            # 👑 التحية الأكدية (من رسائل بابل)، والشرايط: زقّورتك وطب بابل اليوم، وختمك الأسطواني
            hi = p.js("(async () => { const u = await import('/js/babui.js'), e = document.querySelector('#bab-city .bc-hi em'); return [e ? e.textContent : '', u.HELLO.map((x) => x[0])]; })()")
            if not hi[0] or hi[0] not in hi[1]: raise TrialError(f"التحية الأكدية مو من الصيغ الموثّقة: {hi[0]!r}")
            p.wait("document.querySelector('#bab-city .bc-chip.bc-zg') && document.querySelector('#bab-city .bc-chip.bc-md')", 5, "شرايط «زقّورتك» و«طب بابل اليوم» ما طلعت")
            p.click('#bab-city .bc-chip.bc-md', "«🏺 طب بابل اليوم»")
            p.wait("(() => { const c = document.querySelector('#bab-city .bc-card:not([hidden])'); return c && c.querySelector('.bg-act[data-act^=\"search:\"]') && c.querySelector('.bg-src a[href^=\"https://\"]'); })()", 6, "بطاقة «طب بابل اليوم» بلا زر البحث أو بلا مصادر")
            kw = p.js("document.querySelector('#bab-city .bc-card .bg-act').dataset.act.slice(7)")
            p.click('#bab-city .bc-card .bg-act', "«🔎 دوّر عليها بالمنصة»")
            p.wait(f"(document.querySelector('#sheet-root.open #sq') || {{}}).value === {json.dumps(kw)}", 6, "«دوّر عليها بالمنصة» ما فتح البحث بالكلمة")
            close_sheet(p)
            p.click('#bab-city .bc-seal', "«ختمك»")
            p.wait("document.querySelector('#sheet-root.open .bsl .seal-imp use') && document.querySelector('#sheet-root.open .bsl [data-a=\"me\"]') && document.querySelector('#sheet-root.open .bsl .bg-src a[href^=\"https://\"]')", 6, "ورقة «ختمك» (الطبعة، حسابي، المصادر) ما انفتحت")
            p.shot("bab_seal"); close_sheet(p)
            p.click('#bab-city .bc-chip.bc-zg', "«🏔️ زقّورتك»")
            p.wait("document.querySelector('#sheet-root.open .bz .bz-all svg') || document.querySelector('#sheet-root.open .bz .bz-body p.muted:not(.small)')", 12, "«زقّورتك» ما انحسبت")
            p.shot("bab_zig"); close_sheet(p)
        # 📍 المكان بالمدينة يسدّها ويفتح قسمه، واسمه البابلي تحت اسم المنصة (لوح طين: دوسته = معناه بمصادره)
        p.click('#bab-city [data-place="lectures"]', "«المحاضرات» بالمدينة")
        p.wait(f"!document.body.classList.contains('bab-city') && document.body.classList.contains('tab-lectures') && {sub}.startsWith('بيت الألواح')", 10, "«المحاضرات» بالمدينة ما فتح القسم (أو اسمه البابلي)")
        p.no_scroll("المحاضرات بـ«بابِلِم»"); p.wait("!document.querySelector('#bab-doors.on')", 4, "باب الأرز علك بعد الدخول")
        if not dark:
            if p.text(".shell > .top .top-center small.bab-sub em") != "é-dub-ba-a": raise TrialError(f"لوح «بيت الألواح» بلا اسمه السومري: {p.text('.shell > .top .top-center small.bab-sub em')!r}")
            p.click(".shell > .top .top-center small.bab-sub", "لوح «بيت الألواح»"); p.wait("document.querySelector('#sheet-root.open .bab-cs .bg-src a[href^=\"https://\"]')", 6, "دوسة اللوح ما فتحت معنى «é-dub-ba-a» بمصادره"); close_sheet(p)
        p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية بـ«بابِلِم»")
        p.click(".hello-gate", "«🏛️ ادخل مدينة بابل»"); p.wait("document.body.classList.contains('bab-city')", 10, "الرجعة للمدينة من الرئيسية")
        p.click('#bab-city [data-bc="menu"]', "«الألواح» من المدينة"); p.wait("document.querySelectorAll('#sheet-root.open .bm [data-lm]').length >= 40 && document.querySelector('#sheet-root.open .bm [data-snd]')", 6, "دليل المعالم (40+) أو زر الأصوات ما طلعوا بـ«الألواح»")
        p.wait("document.querySelectorAll('#sheet-root.open .bm .wm .wm-t').length === 8 && document.querySelectorAll('#sheet-root.open .bm .wm .wm-p').length >= 6 && document.querySelector('#sheet-root.open .bm .wm [data-go=\"city\"]') && document.querySelector('#sheet-root.open .bm [data-go=\"progress\"]') && document.querySelector('#sheet-root.open .bm [data-go=\"med\"]')", 6, "خريطة العالم البابلية (8 مثلثات، الأماكن، بابل) أو «زقّورتك» و«طب بابل» ما طلعوا بـ«الألواح»")
        if not dark: p.shot("bab_menu_map")
        p.click('#sheet-root.open .bm [data-snd]', "«أصوات بابل» شغّل"); p.wait("localStorage.getItem('mucom50.bab.snd') === '1' && document.querySelector('.bm [data-snd]').getAttribute('aria-pressed') === 'true'", 3, "زر الأصوات ما شغّلها")
        p.click('#sheet-root.open .bm [data-snd]', "«أصوات بابل» أطفي"); p.wait("localStorage.getItem('mucom50.bab.snd') === '0'", 3, "زر الأصوات ما طفّاها")
        p.click('#sheet-root.open .bm [data-lm="vaulted"]', "«البناية المقبّبة» بالدليل")
        p.wait("(() => { const c = document.querySelector('#bab-city .bc-card:not([hidden])'); return c && c.textContent.includes('البناية المقبّبة') && c.querySelector('.bg-src a[href^=\"https://\"]'); })()", 8, "دوسة معلم بالدليل ما فتحت بطاقته بمصادرها")
        p.no_scroll("بطاقة معلم"); p.click('#bab-city .bc-card .bg-x', "سد البطاقة"); p.wait("document.querySelector('#bab-city .bc-card').hidden", 3, "البطاقة ما تسكّرت")
        p.click('#bab-city [data-place="tickets"]', "«طلباتي» بالمدينة")
        p.wait(f"!document.body.classList.contains('bab-city') && document.body.classList.contains('tab-tickets') && {sub}.startsWith('السوق') && (document.querySelector('.shell > .top .top-center small.bab-sub em') || {{}}).textContent === 'sūqu'", 10, "«طلباتي» بالمدينة ما فتح طلباتي (أو اسمه «السوق · sūqu»)")
        for tb, nm in (("lectures", "بيت الألواح"), ("qbank", "المسلّة"), ("info", "بيتك")):
            p.click(f'[data-tab="{tb}"]'); p.wait(f"{sub}.startsWith({json.dumps(nm)})", 8, f"خانة {tb} بـ«بابِلِم» اسمها البابلي مو «{nm}»"); p.no_scroll(f"خانة {tb} بـ«بابِلِم»")
        p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية بـ«بابِلِم»")
        if p.js("document.body.classList.contains('bab-city')"): raise TrialError("خانة الرئيسية بـ«بابِلِم» لازم تبقى الرئيسية المعتادة (مو المدينة)")
        # 🚪 «بوابة عشتار» بـ«الألواح» يعيد الدخول، و«رجوع للمنصة» يسدّ المدينة
        p.click(".hello-gate", "«🏛️ ادخل مدينة بابل»"); p.wait("document.body.classList.contains('bab-city')", 10, "المدينة ما انفتحت من زرها")
        p.click('#bab-city [data-bc="menu"]', "«الألواح»"); p.wait("document.querySelector('#sheet-root.open .bm [data-tool=\"entry\"]')", 6, "«بوابة عشتار» ما موجودة بـ«الألواح»")
        p.click('#sheet-root.open .bm [data-tool="entry"]', "«بوابة عشتار»"); p.wait("document.querySelector('.bab-gate')", 6, "«بوابة عشتار» ما فتحت الدخول")
        p.js("(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return 1; })()")
        p.wait("!document.querySelector('.bab-gate')", 6, "Escape ما سكّر البوابة")
        p.click('#bab-city [data-bc="exit"]', "«رجوع للمنصة»")
        p.wait("!document.body.classList.contains('bab-city') && getComputedStyle(document.querySelector('.shell > .top')).display !== 'none'", 8, "«رجوع للمنصة» ما سدّ المدينة")
        # 🎨 الذهبي من زر الأشكال بالرئيسية يرجّع المنصة كلها (بلا الاسم البابلي)
        p.click('.hello .sk-tog [data-skin="gold"]', "«ذهبي» من الرئيسية")
        p.wait("!document.getElementById('bab-city') && !document.body.classList.contains('bab-on') && document.documentElement.dataset.skin !== 'babylon' && !document.querySelector('.top-center small.bab-sub') && getComputedStyle(document.querySelector('.shell > .top')).display !== 'none'", 8, "الرجوع للذهبي ما رجّع نظام المنصة")
        p.errors("بابِلِم" + (" (ليلي)" if dark else ""))
    miss = p.js("""(async () => { const { PHOTOS } = await import('/js/babylon.js'); const css = [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules].map((r) => r.cssText); } catch { return []; } }).join(' ');
      const ui = [...new Set((css.match(/img\\/bab\\/[\\w.-]+\\.webp/g) || []))], all = ui.concat(Object.values(PHOTOS).map((n) => `img/bab/${n}.webp`), ['img/bab/tablet-v1.webp']);
      const bad = []; for (const u of all) { const r = await fetch('/' + u); if (!r.ok) bad.push(u); } return [bad, ui.length]; })()""")
    if miss[0] or miss[1] < 6: raise TrialError(f"صور «بابِلِم» ناقصة: {miss}")
    # 🏷️ كل بطاقة: عنوان، نقاط، «وين هسه»، ومصدر https — والسطور اللي تطلع وكت المشي تأشر على بطاقة موجودة
    bad = p.js("""(async () => { const { CARDS, CAPTIONS } = await import('/js/babdata.js');
      const b = Object.entries(CARDS).filter(([k, c]) => !c.t || !c.s || !(c.p || []).length || !c.now || !(c.src || []).length || c.src.some(([t, u]) => !t || !/^https:\\/\\//.test(u))).map(([k]) => k);
      return b.concat(CAPTIONS.filter((x) => !CARDS[x.k]).map((x) => 'cap:' + x.k)); })()""")
    if bad: raise TrialError(f"بطاقات «بابِلِم» ناقصة: {bad}")
    # 📅 التقويم البابلي: 14/12/2026 = 4 طيبيتو (هلال غروب 10/12)، 21/3/2026 = 1 نيسانو، وغروب بابل 14/12 ≈ 16:59 ببغداد، والرقم المسماري SVG
    bd = p.js("(async () => { const c = await import('/js/babcal.js'); const a = c.babDate(Date.parse('2026-12-14T09:00:00Z')), b = c.babDate(Date.parse('2026-03-21T09:00:00Z')), s = new Date(c.sunset(Date.parse('2026-12-14T09:00:00Z'))); return [a.day, a.ak, b.day, b.ak, s.getUTCHours() * 60 + s.getUTCMinutes(), c.cune(14).includes('<svg')]; })()")
    if bd[:4] != [4, "Ṭebetu", 1, "Nisannu"] or not (835 <= bd[4] <= 842) or not bd[5]: raise TrialError(f"التقويم البابلي غلط: {bd}")
    # 🗺️ مخطط بابل الحقيقي: بوابة مردوخ عالسور الشرقي، بوابة أوراش عالجنوبي، والزقّورة بمكانها (Pleiades)، وكل معلم إله بطاقة بمصادر (م16)
    bp = p.js("(async () => { const m = await import('/js/babplan.js'), d = await import('/js/babdata.js'); const S = m.SITE, ks = ['palace','north','emah','nabu','agade','ninurta','ishara','zig','temenos','esagila','bridge','walls','marduk','urash','home','asu','stele','river']; return [S.marduk[0], S.marduk[1], S.urash[1], S.zig[0], S.zig[1], ks.filter((k) => !(d.CITY[k] && d.CITY[k].src && d.CITY[k].src.length))]; })()")
    if not (abs(bp[0] - 1021) < 15 and abs(bp[1] - 484) < 15 and abs(bp[2] - 1637) < 15 and abs(bp[3] + 345) < 15 and abs(bp[4] - 728) < 15) or bp[5]: raise TrialError(f"مخطط بابل أو بطاقاته: {bp}")
    # 🏛️ معالم موثّقة إضافية: البوابات الثمانية (أربع بكل جهة من الفرات — ORACC)، الأحياء العشرة (تِنتِر V)، دليل المعالم كله بمصادر، وحياة المدينة
    ex2 = p.js("""(async () => { const m = await import('/js/babplan.js'), d = await import('/js/babdata.js'), c = await import('/js/babcity.js'), L = await import('/js/bablife.js');
      const sk = await import('/js/babsky.js'), cards = { ...d.CITY, ...sk.skyCards(), gate: d.CARDS.gate, street: d.CARDS.street }, keys = c.GUIDE.flatMap(([, ks]) => ks);
      const bad = keys.filter((k) => { const x = cards[k]; return !x || !x.t || !(x.p || []).length || !x.now || !(x.src || []).length || x.src.some(([t, u]) => !t || !/^https:\\/\\//.test(u)); });
      const at = (k) => m.GATES.find(([q]) => q === k)[1];
      const west = ['enlil', 'king', 'adad', 'shamash'].filter((k) => !(at(k)[0] < m.riverW(at(k)[2]))), east = ['gate', 'marduk', 'zababa', 'urash'].filter((k) => !(at(k)[0] > m.riverE(at(k)[2])));
      const life = L.buildLife({ tier: 1 });
      return [Object.keys(m.QUARTERS).length, m.GATES.length, keys.length, bad, west, east, life.length % 17 === 0 && life.length > 17 * 3000, keys.includes('tannur') && keys.includes('quffa') && keys.includes('people')]; })()""")
    if ex2[0] != 10 or ex2[1] != 8 or ex2[2] < 40 or ex2[3] or ex2[4] or ex2[5] or not ex2[6] or not ex2[7]: raise TrialError(f"معالم بابل الإضافية أو حياتها (الحياة اليومية: الناس، القفف، التنّور): {ex2}")
    # 🌌 سما بابل: المشتري وزحل اقترنوا 21/12/2020 (~20h10m، −20.5°)، والزهرة موجودة بقائمة النجوم، وكل بطاقة سما وطب بمصادر https، وكل خط برج على نجوم موجودة
    sk = p.js("""(async () => { const s = await import('/js/babsky.js'), d = await import('/js/babdata.js'), b = await import('/js/babylon.js');
      const t = Date.parse('2020-12-21T18:00:00Z'), j = s.planetRaDec('jupiter', t), k = s.planetRaDec('saturn', t);
      const cards = { ...s.skyCards(), ...Object.fromEntries(d.MED.map((m) => ['med_' + m.k, m])) };
      const bad = Object.entries(cards).filter(([, c]) => !c.t || !(c.p || []).length || !c.now || !(c.src || []).length || c.src.some(([n, u]) => !n || !/^https:\\/\\//.test(u))).map(([q]) => q);
      const n0 = b.skyAt(Date.parse('2026-12-14T18:00:00Z')).stars.length;
      return [j, k, bad, d.MED.length, s.CONST.every((c) => c.ln.every(([a, q]) => c.st[a] && c.st[q])), n0, d.MED.some((m) => m.k === d.medToday().k)]; })()""")
    if not (abs(sk[0][0] - 20.17) < 0.05 and abs(sk[0][1] + 20.5) < 0.3 and abs(sk[1][0] - 20.17) < 0.05 and abs(sk[1][1] + 20.5) < 0.3) or sk[2] or sk[3] < 14 or not sk[4] or sk[5] < 40 or not sk[6]:
        raise TrialError(f"سما بابل أو طب بابل: {sk}")
    # 🌙☀️ السماء الحقيقية: بدر 24/12/2026 01:28 ومحاق 9/12 00:51 (UTC)، وشمس ظهر 13/12 ببابل ≈ 34°
    fr = p.js("(async () => { const b = await import('/js/babylon.js'); const s = b.skyAt(Date.parse('2026-12-13T08:50:00Z')); return [b.skyAt(Date.parse('2026-12-24T01:28:00Z')).frac, b.skyAt(Date.parse('2026-12-09T00:51:00Z')).frac, Math.asin(s.sun[1]) * 180 / Math.PI]; })()")
    if not (fr[0] > 0.985 and fr[1] < 0.015 and 33 < fr[2] < 35.5): raise TrialError(f"حساب السماء غلط: {fr}")
    # 🗓️ مرة باليوم، وما يطلع وحده بأيام الامتحانات (امتحان خلال 3 أيام)
    q = Page(B, B.new_ctx()); login(q, "student")
    q.js("(() => { localStorage.setItem('mucom50.skin', 'babylon'); document.documentElement.dataset.skin = 'babylon'; localStorage.setItem('mucom50.skin.seenB', '1'); return 1; })()")
    ex = q.js("(async () => { const L = await (await import('/js/timetable.js')).examsFor(); return L.length ? [L[0].at, L[L.length - 1].endAt] : null; })()")
    if ex:
        q.clock(ex[0] - 864e5); q.js("(() => { localStorage.removeItem('mucom50.bab.gate'); return 1; })()")
        q.js("(async () => { await (await import('/js/skin.js')).maybeGate(); return 1; })()"); q.pump(0.6)
        if q.count(".bab-gate"): raise TrialError("الدخول طلع وحده بيوم قبل امتحان (لازم يهدأ بأيام الامتحانات)")
        q.clock(ex[1] + 6 * 864e5)
    q.js("(() => { localStorage.removeItem('mucom50.bab.gate'); return 1; })()")
    q.js("(async () => { await (await import('/js/skin.js')).maybeGate(); return 1; })()"); q.wait("document.querySelector('.bab-gate')", 6, "الدخول القصير ما طلع أول فتحة باليوم")
    q.click(".bab-gate .bg-skip", "«تخطّي»"); q.wait("!document.querySelector('.bab-gate')", 8, "الدخول القصير ما تسكّر")
    q.js("(async () => { await (await import('/js/skin.js')).maybeGate(); return 1; })()"); q.pump(0.6)
    if q.count(".bab-gate"): raise TrialError("الدخول القصير طلع مرتين بنفس اليوم")
    q.errors("بابِلِم (مرة باليوم)")

def as_role(p, role):   # تبديل الدور بنفس الصفحة (نفس البيانات التجريبية)
    want = {"student": "طالب", "rep": "ممثل"}[role]
    for _ in range(4):
        if want in (p.text("#demo-role") or ""): return
        p.click("#demo-role"); p.pump(0.35)
    raise TrialError(f"ما كدرت أبدّل الدور لـ{want}")

@journey("signin", "🔐 الدخول: تنبيه «افتح بـ Chrome» داخل تلگرام/انستا، مشاكل الدخول تنحفظ بالتلفون لحد ما يدخل، وصفحة الصحة تشرح كل خطأ بالعربي (كم طالب ومن متى)")
def j_signin(B, ctx):
    p = Page(B, ctx); p.goto("/?demo"); p.wait("document.querySelector('#g')", 25, "واجهة الدخول ما طلعت")
    r = p.js("""(async () => { const d = await import('/js/data.js'), h = await import('/js/health.js');
      const ig = 'Mozilla/5.0 (Linux; Android 14; SM-A546E Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36 Instagram 360.0';
      const wv = 'Mozilla/5.0 (Linux; Android 13; Pixel 7; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36';
      const ch = 'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
      const sf = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
      localStorage.removeItem('mucom50.diagq'); d.diagNote('login:slow 20s redirect');
      const q = JSON.parse(localStorage.getItem('mucom50.diagq') || '[]');
      return [d.inAppBrowser(ig), d.inAppBrowser(wv), d.inAppBrowser(ch), d.inAppBrowser(sf), q.length === 1 && q[0].msg === 'login:slow 20s redirect',
        h.explain({ kind: 'err', msg: 'lost:boot cookie1 ls1 persisted0 app0 days3', src: 'js/session.js' }).lvl,
        h.explain({ kind: 'err', msg: "TypeError: Cannot read properties of undefined (reading 'x')", tab: 'feed' }).lvl]; })()""")
    if r != [True, True, False, False, True, "auto", "bug"]: raise TrialError(f"كشف المتصفح الداخلي أو حفظ مشاكل الدخول أو التصنيف غلط: {r}")
    login(p, "rep")
    now = int(time.time() * 1000)
    seed(p, "diag/trial1", {"kind": "err", "msg": "TypeError: Cannot read properties of undefined (reading 'trial')", "src": "js/info.js:1", "tab": "feed", "uid": "u1", "at": now - 3600e3, "ua": "Android 14 · Chrome/131", "ver": "v413"})
    seed(p, "diag/trial2", {"kind": "err", "msg": "TypeError: Cannot read properties of undefined (reading 'trial')", "src": "js/info.js:1", "tab": "feed", "uid": "u2", "at": now - 60e3, "ua": "Android 14 · Chrome/131", "ver": "v413"})
    seed(p, "diag/trial3", {"kind": "err", "msg": "login:slow 25s redirect", "src": "js/data.js", "tab": "login", "uid": "u3", "at": now - 120e3, "ua": "", "ver": ""})
    p.js("(async () => { const h = await import('/js/health.js'); let el = document.getElementById('trial-hl'); if (!el) { el = document.createElement('div'); el.id = 'trial-hl'; document.body.prepend(el); } await h.secHealth(el); return 1; })()")
    # بالـ CI الواجهة ترسم #view من جديد بعد الدخول (أبطأ من الجهاز) فچانت تمسح العنصر قبل القراءة — هسة بالـ body، ونستنى الأخطاء تنكتب بالعربي
    p.wait("document.querySelectorAll('#trial-hl #hl-err .hl-e').length >= 2 && document.querySelector('#trial-hl #hl-err').innerText.includes('خلل برمجي')", 20, "أخطاء الطلبة ما طلعت بصفحة الصحة")
    t = p.text("#trial-hl #hl-err") or ""
    for w in ["خلل برمجي", "2 طالب", "تسجيل الدخول طوّل", "يحتاج تصليح"]:
        if w not in t: raise TrialError(f"صفحة الصحة ما تشرح الخطأ بالعربي («{w}» ناقصة): {t[:200]}")
    if "TypeError" in t: raise TrialError("الخطأ الإنگليزي طالع برّا «التفاصيل التقنية»")
    p.no_scroll("أخطاء الطلبة بصفحة الصحة"); p.shot("signin_health"); p.errors("صفحة الصحة")

@journey("tickets", "📨 طلباتي: الطالب يقدّم طلب (ويخفي اسمه) ← الممثلية تشوفه «مجهول» وترد ← الطالب يشوف الرد")
def j_tickets(B, ctx):
    p = Page(B, ctx); login(p, "student")
    p.js("(() => { window.__goTab('tickets'); return 1; })()"); p.wait("document.querySelector('#new-t') && !document.querySelector('#tlist .skel')", 10, "«طلباتي» ما انفتحت")
    p.click("#new-t", "«طلب جديد»"); p.wait("document.querySelector('#sheet-root #tf')", 8, "نموذج الطلب ما انفتح")
    p.js("""(() => { const f = document.querySelector('#tf'); f.querySelectorAll('[data-k]')[1].click(); f.subject.value = 'Trial request subject';
        f.body.value = 'Trial request body: invented text for the trial.'; f.anon.checked = true; return 1; })()""")
    p.no_scroll("نموذج الطلب"); p.click('#tf [type="submit"]', "«إرسال»")
    p.wait("[...document.querySelectorAll('#tlist [data-t]')].some((c) => c.innerText.includes('Trial request subject'))", 10, "الطلب ما طلع بـ«طلباتي»")
    doc = p.js("""(async () => { const st = await import('/js/state.js'); const L = await st.S.api.query('tickets', { where: [['uid', '==', st.S.user.uid]] });
        const t = L.find((x) => x.subject === 'Trial request subject'); return t ? { name: t.name, code: t.code, anon: t.anonymous, status: t.status, type: t.type } : null; })()""")
    if not doc or doc["name"] or doc["code"] or not doc["anon"] or doc["status"] != "open" or doc["type"] == "question":
        raise TrialError(f"الطلب المخفي انحفظ غلط (لازم بدون اسم ولا كود، ونوعه اللي اختاره): {doc}")
    p.errors("طلب الطالب")
    as_role(p, "rep"); p.pump(0.5); p.js("(() => { window.__goTab('tickets'); return 1; })()")
    p.wait("!document.querySelector('#tlist .skel') && [...document.querySelectorAll('#tlist [data-t]')].some((c) => c.innerText.includes('Trial request subject'))", 10, "الطلب ما طلع للممثلية")
    p.pump(0.6)   # القائمة تتحمّل مرتين (تبديل الدور + الخانة): ننتظر تستقر قبل ما نفتح الطلب
    card = p.js("[...document.querySelectorAll('#tlist [data-t]')].find((c) => c.innerText.includes('Trial request subject')).innerText")
    if "مجهول" not in card: raise TrialError("الطلب المخفي طلع للممثلية بدون «مجهول»")
    p.js("(() => { [...document.querySelectorAll('#tlist [data-t]')].find((c) => c.innerText.includes('Trial request subject')).click(); return 1; })()")
    p.wait("document.querySelector('#sheet-root.open #rf')", 8, "نافذة الرد ما انفتحت"); p.pump(0.3)
    p.js("(() => { const f = document.querySelector('#rf'); f.reply.value = 'Trial reply from the class rep.'; f.querySelector('[data-s=\"closed\"]').click(); return 1; })()")
    p.no_scroll("الرد على الطلب"); p.click('#rf [type="submit"]', "«حفظ» الرد"); p.wait("!document.querySelector('#sheet-root #rf')", 12, "الرد ما انحفظ")
    p.errors("رد الممثلية")
    as_role(p, "student"); p.js("(async () => { (await import('/js/state.js')).vcDrop && 0; Object.keys(localStorage).filter((k) => k.includes('tk.')).forEach((k) => localStorage.removeItem(k)); window.__goTab('tickets'); return 1; })()")
    p.wait("[...document.querySelectorAll('#tlist [data-t]')].some((c) => c.innerText.includes('Trial request subject') && c.querySelector('.has-reply'))", 10, "الطالب ما شاف «وصل رد»")
    p.js("(() => { [...document.querySelectorAll('#tlist [data-t]')].find((c) => c.innerText.includes('Trial request subject')).click(); return 1; })()")
    p.wait("(document.querySelector('#sheet-root .reply') || {}).innerText?.includes('Trial reply from the class rep')", 8, "الرد ما طلع للطالب")
    if p.count("#sheet-root #rf"): raise TrialError("نموذج الرد (للكادر) طلع للطالب")
    p.shot("tickets_reply"); p.errors("الطالب يشوف الرد")

@journey("polls", "🗳 استبيان: الممثلية تنشره ← الطالب يصوّت (ضغطتين) ← يشوف النتيجة وما يكدر يصوّت مرتين")
def j_polls(B, ctx):
    p = Page(B, ctx); login(p, "rep")
    p.click('[data-tab="info"]'); view_ready(p, "دراستي")
    p.js("(async () => { (await import('/js/info.js')).openSec('polls'); return 1; })()"); p.wait("document.querySelector('#sheet-root #add-poll')", 8, "«الاستبيانات» ما انفتحت للممثلية")
    p.click("#sheet-root #add-poll", "«＋ استبيان»"); p.wait("document.querySelector('#sheet-root #pf')", 8, "نموذج الاستبيان ما انفتح")
    p.js("""(() => { const f = document.querySelector('#pf'); f.q.value = 'Trial poll: which day suits the review?'; f.opts.value = 'Trial Sunday\\nTrial Monday\\nTrial Tuesday'; f.target.value = 'all'; return 1; })()""")
    p.no_scroll("نموذج الاستبيان"); p.click('#pf [type="submit"]', "«نشر الاستبيان»"); p.wait("!document.querySelector('#sheet-root #pf')", 8, "الاستبيان ما انتشر")
    p.errors("نشر الاستبيان"); close_sheet(p)
    as_role(p, "student"); p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية"); p.click('[data-tab="info"]'); view_ready(p, "دراستي (طالب)")
    p.js("(async () => { (await import('/js/info.js')).openSec('polls'); return 1; })()")
    sel = "[...document.querySelectorAll('#sheet-root .poll')].find((c) => c.innerText.includes('Trial poll'))"
    p.wait(f"{sel} && !{sel}.querySelector('[data-o]').disabled", 10, "الاستبيان ما طلع للطالب أو ما يقبل تصويت")
    p.js(f"(() => {{ {sel}.querySelector('[data-o=\"1\"]').click(); return 1; }})()"); p.pump(0.3)
    if "للتأكيد" not in (p.js(f"{sel}.innerText") or ""): raise TrialError("التصويت لازم يطلب ضغطة ثانية للتأكيد")
    p.js(f"(() => {{ {sel}.querySelector('[data-o=\"1\"]').click(); return 1; }})()")
    p.wait(f"{sel} && {sel}.innerText.includes('صوّتت') && [...{sel}.querySelectorAll('[data-o]')].every((b) => b.disabled)", 10, "التصويت ما انحفظ أو بقى يقبل تصويت ثاني")
    p.wait(f"{sel}.querySelector('[data-o=\"1\"].mine') && {sel}.querySelector('.pct') && {sel}.querySelector('[data-o=\"1\"] .pct').textContent === '100%'", 10, "النتيجة ما طلعت للطالب بعد التصويت")
    p.no_scroll("الاستبيان"); p.shot("poll_voted"); p.errors("تصويت الطالب")

@journey("lectures", "📚 المحاضرات: الممثلية تضيف محاضرة بقسم جديد ← الطالب يلگاها بمادتها")
def j_lectures(B, ctx):
    p = Page(B, ctx); login(p, "rep")
    sid = p.js("(async () => { const st = await import('/js/state.js'); return ((await st.getSubjects()).filter((x) => x.stage === st.currentStage())[0] || {}).id || ''; })()")
    if not sid: raise TrialError("بيانات التجربة: ماكو مادة لهالمرحلة")
    p.click('[data-tab="lectures"]'); view_ready(p, "المحاضرات")
    p.js(f"(async () => {{ const m = await import('/js/lectures.js'); m.openPath({json.dumps(sid)}, 'theory'); await m.renderLectures(document.getElementById('view')); return 1; }})()")
    p.wait("document.querySelector('#lk-tools')", 10, "أدوات الكادر بالمادة ما طلعت"); p.click("#lk-tools", "«أدوات»")
    p.wait("document.querySelector('#sheet-root [data-a=\"add\"]')", 8, "قائمة الأدوات ما انفتحت"); p.click('#sheet-root [data-a="add"]', "«＋ محاضرة»")
    p.wait("document.querySelector('#sheet-root #lf')", 8, "نموذج المحاضرة ما انفتح")
    p.js("""(() => { const f = document.querySelector('#lf'); f.section.value = 'Trial section'; f.title.value = 'Trial lecture: invented topic'; f.kind.value = 'theory';
        if (f.announce) f.announce.checked = false; return 1; })()""")
    p.no_scroll("نموذج المحاضرة"); p.click('#lf [type="submit"]', "«حفظ» المحاضرة"); p.wait("!document.querySelector('#sheet-root #lf')", 10, "المحاضرة ما انحفظت")
    p.errors("إضافة محاضرة")
    as_role(p, "student"); p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية"); p.click('[data-tab="lectures"]'); view_ready(p, "المحاضرات (طالب)")
    p.js(f"(async () => {{ const m = await import('/js/lectures.js'); m.openPath({json.dumps(sid)}, 'theory', 'Trial section'); await m.renderLectures(document.getElementById('view')); return 1; }})()")
    p.wait("document.getElementById('view').innerText.includes('Trial lecture: invented topic') && document.getElementById('view').innerText.includes('Trial section')", 12, "المحاضرة الجديدة ما طلعت للطالب")
    if p.count("#lk-tools"): raise TrialError("أدوات الكادر طلعت للطالب")
    p.no_scroll("المحاضرات (طالب)"); p.shot("lecture_student"); p.errors("المحاضرات (طالب)")

@journey("search", "🔎 البحث يلگى أسئلة البنك: المحفوظة فوراً، و«دوّر بكل البنك» للباقي ← السؤال ينفتح ويا «ليش؟»")
def j_search(B, ctx):
    p = Page(B, ctx); login(p, "student")
    sid = p.js(f"""(async () => {{ const st = await import('/js/state.js'); const sub = (await st.getSubjects()).filter((x) => x.stage === st.currentStage())[0]; if (!sub) return '';
        await st.S.api.set('qbank/_index', {{ subjects: {{ [sub.id]: {{ b: {{ '{BID}': {{ kind: 'theory', section: 'Trial', n: {len(QS)} }} }} }} }},
          papers: {{ pp__trialpaper: {{ s: sub.id, t: 'mid', y: '2025', ti: '', k: 'theory', n: 1 }} }} }});
        await st.S.api.set('qbank/pp__trialpaper', {{ qs: [{{ id: 'tp1', q: 'Trial paper question about an invented enzyme?', o: ['Trial P1', 'Trial P2', 'Trial P3', 'Trial P4'], a: 0, x: '' }}] }});
        await st.S.api.set('qbank/{BID}', {{ subject: sub.id, kind: 'theory', section: 'Trial', qs: {json.dumps(QS)} }});
        await st.S.api.set('qbank/_eli_qb.{BID}', {{ v: 7, items: {json.dumps(ELIQ, ensure_ascii=False)} }}); Object.assign(st.S.pub, {{ eliv: 7 }});
        Object.keys(localStorage).filter((k) => k.startsWith('mucom50.qidx') || k.startsWith('mucom50.qb.')).forEach((k) => localStorage.removeItem(k)); return sub.id; }})()""")
    if not sid: raise TrialError("بيانات التجربة: ماكو مادة لهالمرحلة")
    p.click('[data-tab="qbank"]'); view_ready(p, "البنك"); p.click("#q-find", "«🔎 ابحث» بالبنك")
    p.wait("document.querySelector('#sheet-root #sq')", 8, "«🔎 ابحث» بالبنك ما فتح البحث"); close_sheet(p)
    def find(word):
        p.click("#t-search", "🔎 البحث"); p.wait("document.querySelector('#sheet-root #sq')", 8, "البحث ما انفتح")
        p.js(f"(() => {{ const i = document.querySelector('#sheet-root #sq'); i.value = {json.dumps(word)}; i.dispatchEvent(new Event('input')); return 1; }})()")
    find(QS[0]["q"].split(":")[0])
    p.wait("document.querySelector('#sheet-root #sqq-all')", 10, "زر «دوّر بأسئلة البنك كلها» ما طلع (الحزمة مو محفوظة)")
    p.click("#sheet-root #sqq-all", "«دوّر بأسئلة البنك كلها»")
    p.wait("document.querySelector('#sheet-root #sqq [data-qi]')", 10, "سؤال البنك ما طلع بالبحث")
    p.no_scroll("البحث بالأسئلة"); p.shot("search_qs")
    p.click("#sheet-root #sqq [data-qi]", "نتيجة السؤال"); p.wait("document.querySelector('#sheet-root .qz .qz-q')", 10, "السؤال ما انفتح من البحث")
    if "Trial question 1" not in (p.text("#sheet-root .qz .qz-q") or ""): raise TrialError("انفتح سؤال غير اللي بالبحث")
    p.click('#sheet-root .qz [data-o="0"]', "جواب"); p.wait("document.querySelector('#sheet-root .qz-ox .qz-ol.ok')", 10, "«🔎 ليش؟» ما طلع لسؤال البحث")
    close_sheet(p)
    find("Trial option B1")   # هسه الحزمة محفوظة: النتيجة فوراً وبدون زر التنزيل
    p.wait("document.querySelector('#sheet-root #sqq [data-qi]') && !document.querySelector('#sheet-root #sqq-all')", 8, "البحث ما لگى السؤال من الحزمة المحفوظة")
    close_sheet(p); find("invented enzyme")   # 📜 أوراق الامتحانات السابقة هم
    p.wait("[...document.querySelectorAll('#sheet-root #sqq [data-qi]')].some((b) => b.innerText.includes('فصلي 2025'))", 8, "البحث ما لگى سؤال ورقة الامتحان السابقة")
    p.errors("البحث بالأسئلة")

@journey("weak", "🎯 «ركّز هنا»: أضعف مواضيع الطالب بالبنك (من تقدّمه بالتلفون) ← تمرين يبدي بغلطاته")
def j_weak(B, ctx):
    p = Page(B, ctx); login(p, "student")
    ok = p.js(f"""(async () => {{ const st = await import('/js/state.js'); const sub = (await st.getSubjects()).filter((x) => x.stage === st.currentStage())[0]; if (!sub) return false;
        await st.S.api.set('qbank/_index', {{ subjects: {{ [sub.id]: {{ b: {{ '{BID}': {{ kind: 'theory', section: 'Trial weak topic', n: {len(QS)} }} }} }} }} }});
        await st.S.api.set('qbank/{BID}', {{ subject: sub.id, kind: 'theory', section: 'Trial weak topic', qs: {json.dumps(QS)} }});
        localStorage.setItem('mucom50.qprog', JSON.stringify({{ q: {{ tq1: {{ n: 1, ok: 0, wrong: true, b: '{BID}', t: 1 }}, tq2: {{ n: 2, ok: 2, wrong: false, b: '{BID}', t: 2 }}, tq3: {{ n: 1, ok: 0, wrong: true, b: '{BID}', t: 3 }} }}, days: {{}} }}));
        Object.keys(localStorage).filter((k) => k.startsWith('mucom50.qidx')).forEach((k) => localStorage.removeItem(k)); return true; }})()""")
    if not ok: raise TrialError("بيانات التجربة: ماكو مادة لهالمرحلة")
    p.click('[data-tab="qbank"]'); view_ready(p, "البنك")
    p.wait("document.querySelector('.qb-weak [data-wk]')", 10, "«🎯 ركّز هنا» ما طلع")
    if "حليت 3 · 33% صح هسه" not in (p.text(".subj-grid") or ""): raise TrialError("تقدّم المادة ما طلع على كارتها (لازم «حليت 3 · 33% صح هسه»)")
    t = p.text(".qb-weak") or ""
    if "Trial weak topic" not in t or "1 من 3" not in t: raise TrialError("«ركّز هنا» بأرقام غلط: " + t[:120])
    p.js("(() => { document.querySelector('.qb-weak').scrollIntoView({ block: 'center' }); return 1; })()"); p.pump(0.3)
    p.no_scroll("ركّز هنا"); p.shot("bank_weak")
    p.click(".qb-weak [data-wk]", "«تمرّن ←»"); p.wait("document.querySelector('#sheet-root .qz .qz-q')", 10, "التمرين ما انفتح")
    q = p.text("#sheet-root .qz .qz-q") or ""
    if "Trial question 2" in q: raise TrialError("التمرين ما بدى بالأسئلة اللي غلط بيها")
    p.errors("ركّز هنا")

@journey("contrib", "➕ «ساهم بسؤال»: الطالب يضيف سؤال لموضوع ← ينضاف للبنك باسمه ← يطلع للدفعة بالموضوع")
def j_contrib(B, ctx):
    p = Page(B, ctx); login(p, "student")
    info = p.js("""(async () => { const st = await import('/js/state.js'), qb = await import('/js/qbank.js');
        const sub = (await st.getSubjects()).filter((x) => x.stage === st.currentStage())[0]; if (!sub) return null;
        const lecs = (await st.getLecturesOf(sub.id)).filter((l) => l.kind === 'theory').slice(0, 2);
        window.__ctx = { subj: sub.id, kind: 'theory', sec: 'Trial contributed topic', lecs };
        qb.addQuestion(window.__ctx); return { bid: qb.bundleId(sub.id, 'theory', 'Trial contributed topic'), name: st.S.profile.officialName || st.S.profile.name, lec: lecs[0] ? lecs[0].id : '' }; })()""")
    if not info: raise TrialError("بيانات التجربة: ماكو مادة لهالمرحلة")
    p.wait("document.querySelector('#sheet-root #qf')", 8, "نموذج «سؤال جديد» ما انفتح")
    # بالأول ناقص: خيارين بس ← لازم يرفض
    p.js("""(() => { const f = document.querySelector('#qf'); f.q.value = 'Trial contributed question: which invented option is right?'; f.o0.value = 'Trial X'; f.o1.value = 'Trial Y'; return 1; })()""")
    p.click('#qf [type="submit"]', "«إضافة للبنك» (ناقص)"); p.pump(0.3)
    if "3 خيارات" not in (p.text("#toast") or ""): raise TrialError("سؤال بخيارين انقبل (لازم 3 على الأقل)")
    p.js(f"""(() => {{ const f = document.querySelector('#qf'); f.o2.value = 'Trial Z'; f.o3.value = 'Trial W'; f.querySelector('[name=a][value="2"]').checked = true;
        f.x.value = 'Trial: Z is right because it is invented.'; if ({json.dumps(info['lec'])}) f.lec.value = {json.dumps(info['lec'])}; return 1; }})()""")
    p.no_scroll("نموذج السؤال"); p.click('#qf [type="submit"]', "«إضافة للبنك»")
    p.wait("!document.querySelector('#sheet-root #qf')", 10, "السؤال ما انضاف")
    got = p.js(f"""(async () => {{ const st = await import('/js/state.js'); const d = await st.S.api.get('qbank/{info["bid"]}'); const q = d && (d.qs || []).find((x) => x.q.startsWith('Trial contributed question'));
        return q ? {{ a: q.a, o: q.o, by: q.by, src: q.src, lec: q.lecId, uid: q.uid === st.S.user.uid }} : null; }})()""")
    if not got or got["o"][got["a"]] != "Trial Z" or got["by"] != info["name"] or got["src"] != "student" or not got["uid"] or (info["lec"] and got["lec"] != info["lec"]):
        raise TrialError(f"السؤال انحفظ غلط بالبنك: {got}")
    p.errors("ساهم بسؤال")

@journey("admin", "الإدارة: الأقسام و«📜 الدستور»")
def j_admin(B, ctx):
    p = Page(B, ctx); login(p, "rep")
    p.click('[data-tab="admin"]', "الإدارة"); view_ready(p, "الإدارة")
    arts = len(re.findall(r"^\*\*م\d+\s*(?:🤖|👀)", open(os.path.join(ROOT, "CONSTITUTION.md"), encoding="utf-8").read(), re.M))
    p.click('[data-sec="law"]', "قسم الدستور")
    p.wait(f"document.querySelectorAll('#view .law-a, #view .law article, #view [data-art]').length >= {arts}", 20, f"صفحة الدستور ما بيها {arts} مادة")
    p.no_scroll("الدستور"); p.shot("admin_law"); p.errors("الإدارة")
    # 🐞 (23/12 — من «العقل»): قسم بياناته توصل متأخرة ما ينرسم فوق القسم المفتوح، وما يطلع خطأ إذا بدّل التبويب قبلها
    p.js("(async () => { const { S } = await import('/js/state.js'), q = S.api.query.bind(S.api); S.api.query = (...a) => new Promise((ok) => setTimeout(ok, 500)).then(() => q(...a)); return 1; })()")
    p.click('[data-sec="match"]', "المطابقة"); p.pump(0.1); p.click('[data-sec="law"]', "الدستور"); p.wait("document.querySelector('#sec .law')", 20, "الدستور ما انفتح"); p.pump(1.6)
    if not p.js("!!document.querySelector('#sec .law')"): raise TrialError("قسم بياناته وصلت متأخرة انرسم فوق القسم المفتوح")
    p.click('[data-sec="match"]', "المطابقة"); p.pump(0.1); p.click('[data-tab="feed"]'); p.pump(1.6); p.errors("الإدارة: بدّل التبويب قبل ما تحمّل")

@journey("ctl", "🎛️ «المتحكم» (حسن بس): المفاتيح تخفي بطاقات الرئيسية، شريط تنبيه يختفي 2 الظهر، الأتمتة، أمر مجدول، تعديل امتحان ويرجع، وأمر بالكلام — الأسماء توصل @P بس، كل كارت بدوسة، والمساعد ما يشوفه")
def j_ctl(B, ctx):
    t0 = datetime.now(BG); d = lambda n: (t0 + timedelta(days=n)).strftime("%Y-%m-%d")
    X = {"title": "Trial exams", "note": "", "exams": [
        {"week": 1, "title": "Trial Exam A", "start": d(5), "end": d(5), "all": True, "s": 9, "e": 14, "t": "Trial: 9:00 الصبح (مبدئي) · كل الدفعة", "ts": "Trial 9:00"},
        {"week": 1, "title": "Trial Lab B", "start": d(6), "end": d(8), "lab": "امراض", "ovr": {"A3": {"date": d(7), "s": 8, "e": 10}}}]}
    p = Page(B, ctx); B.cdp.call("Page.addScriptToEvaluateOnNewDocument", {"source": FETCH_EXAMS_JS % json.dumps(X, ensure_ascii=False)}, p.sid)
    login(p, "rep")
    p.js("(async () => { window.__S = (await import('/js/state.js')).S; return 1; })()")
    P = "(window.__S.pub || {})"
    def ops():
        p.click('[data-tab="admin"]', "الإدارة"); view_ready(p, "الإدارة")
        p.click('[data-sec="ops"]', "«🤖 مساعد الإدارة»"); p.wait("document.querySelector('#view .ops')", 10, "«مساعد الإدارة» ما انفتح")
    def chips():
        ops(); p.wait("document.querySelectorAll('#view .ctl .ctl-c').length === 5", 15, "«🎛️ المتحكم» ما طلع لحسن")
    def feed():
        p.click('[data-tab="info"]'); view_ready(p, "دراستي"); p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية")
    def sheet(k, cond, what):
        p.click(f'#view [data-ctl="{k}"]', what); p.wait(f"document.querySelector('#sheet-root.open') && ({cond})", 10, f"ورقة {what} ما انفتحت")
    chips(); p.no_scroll("المتحكم"); p.shot("ctl_panel")

    # ⚡ المفاتيح: «استراحة قصيرة» تنطفي ← تختفي من الرئيسية، والدوري يتطفّى
    sheet("sw", "document.querySelectorAll('#sheet-root [data-sw]').length === 10", "«⚡ المفاتيح»")
    p.no_scroll("ورقة المفاتيح"); p.shot("ctl_switches")
    p.click('#sheet-root [data-sw="fun"]', "مفتاح «استراحة قصيرة»"); p.wait(f"({P}.ctl || {{}}).off && {P}.ctl.off.includes('fun')", 8, "«استراحة قصيرة» ما انطفت")
    p.click('#sheet-root [data-sw="league"]', "مفتاح الدوري"); p.wait(f"({P}.emg || {{}}).league === true", 8, "الدوري ما انطفى")
    p.js("(() => { document.querySelector('#sheet-root [data-sw=\"league\"]').closest('label').scrollIntoView({ block: 'center' }); return 1; })()"); p.pump(0.3); p.shot("ctl_switches_off")
    close_sheet(p)
    if "مطفي" not in (p.text('#view [data-ctl="sw"] small') or ""): raise TrialError("حالة المفاتيح ما تحدّثت بالمتحكم")

    # 📌 شريط تنبيه ← يطلع بالرئيسية، ويختفي 2 الظهر من آخر يوم (م11)
    sheet("note", "document.querySelector('#sheet-root #ctl-nf')", "«📌 شريط تنبيه»")
    nd = p.js("document.querySelector('#sheet-root #ctl-nf [name=d]').value")
    p.js("(() => { document.querySelector('#sheet-root #ctl-nf [name=t]').value = 'Trial: صيانة قصيرة الليلة'; return 1; })()")
    p.click('#sheet-root #ctl-nf [type=submit]', "حفظ الشريط"); p.wait(f"(({P}.ctl || {{}}).note || {{}}).t === 'Trial: صيانة قصيرة الليلة' && {P}.ctl.off.includes('fun')", 8, "الشريط ما انحفظ (أو مسح المفاتيح)")
    feed(); p.wait("(document.querySelector('#view .ctl-note') || {}).innerText && document.querySelector('#view .ctl-note').innerText.includes('صيانة قصيرة')", 8, "الشريط ما طلع بالرئيسية")
    if p.count("#view .fun-sep"): raise TrialError("«استراحة قصيرة» بقت بالرئيسية بعد ما انطفت")
    p.no_scroll("الرئيسية ويا الشريط"); p.shot("ctl_note_home")
    y, m, dd = map(int, nd.split("-"))
    p.clock(int(datetime(y, m, dd, 13, 55, tzinfo=BG).timestamp() * 1000)); feed()
    if not p.count("#view .ctl-note"): raise TrialError("شريط التنبيه اختفى قبل 2 الظهر من آخر يوم")
    p.clock(int(datetime(y, m, dd, 14, 5, tzinfo=BG).timestamp() * 1000)); feed()
    if p.count("#view .ctl-note"): raise TrialError("شريط التنبيه بقى بعد 2 الظهر من آخر يوم")
    p.clock(time.time() * 1000)

    # ⚡ «استراحة قصيرة» ترجع
    chips(); sheet("sw", "document.querySelectorAll('#sheet-root [data-sw]').length === 10", "«⚡ المفاتيح»")
    p.click('#sheet-root [data-sw="fun"]'); p.wait(f"!{P}.ctl.off.includes('fun')", 8, "«استراحة قصيرة» ما اشتغلت"); close_sheet(p)
    feed(); p.wait("document.querySelector('#view .fun-sep')", 8, "«استراحة قصيرة» ما رجعت للرئيسية")

    # 🤖 الأتمتة: تذكير الامتحانات يشتغل الساعة 7 المسا، والملخص يبقى مطفي
    chips(); sheet("auto", "document.querySelectorAll('#sheet-root [data-au]').length === 2", "«🤖 الأتمتة»")
    p.click('#sheet-root [data-au="exam"]', "تشغيل تذكير الامتحانات"); p.wait(f"(({P}.auto || {{}}).exam || {{}}).on === true", 8, "تذكير الامتحانات ما اشتغل")
    p.wait("!document.querySelector('#sheet-root [data-auh=exam]').disabled", 6)
    p.js("(() => { const s = document.querySelector('#sheet-root [data-auh=exam]'); s.value = '19'; s.dispatchEvent(new Event('change')); return 1; })()")
    p.wait(f"{P}.auto.exam.h === 19 && {P}.auto.exam.on === true && {P}.auto.sum.on === false && {P}.auto.sum.h === 21", 8, "ساعة التذكير ما انحفظت (أو الثانية تغيّرت)")
    p.no_scroll("ورقة الأتمتة"); close_sheet(p)

    # ⏰ أمر مجدول: ينحفظ ويطلع بالقائمة وينلغي
    sheet("jobs", "document.querySelector('#sheet-root #ctl-jf')", "«⏰ المجدول»")
    p.js(f"(() => {{ const f = document.querySelector('#sheet-root #ctl-jf'); f.k.value = 'reg'; f.on.value = '0'; f.at.value = '{d(2)}T08:00'; return 1; }})()")
    p.click('#sheet-root #ctl-jf [type=submit]', "جدوِل"); p.wait(f"({P}.jobs || []).length === 1 && {P}.jobs[0].k === 'reg' && {P}.jobs[0].on === false", 8, "الأمر المجدول ما انحفظ")
    p.wait("document.querySelectorAll('#sheet-root #ctl-jl [data-jx]').length === 1", 6, "الأمر المجدول ما طلع بالقائمة")
    p.no_scroll("ورقة المجدول")
    p.click('#sheet-root #ctl-jl [data-jx]', "إلغاء الأمر"); p.wait(f"({P}.jobs || []).length === 0", 8, "الأمر ما انلغى"); close_sheet(p)

    # 📅 الامتحانات: موعد جديد (مواعيد الكروبات تنزاح ويا «🔁 موعد جديد») ← رجوع، إلغاء ← رجوع، امتحان جديد ← يختفي
    exw = "(async () => { const T = await import('/js/timetable.js'); const L = await T.examsFor('A3'); const x = L.find((e) => e.title === %s); if (!x) return null; const D = x.my ? x.my.date : null; return { s: x.start, e: x.end, my: D ? D.getFullYear() + '-' + String(D.getMonth() + 1).padStart(2, '0') + '-' + String(D.getDate()).padStart(2, '0') : '', w: T.fmtExamWhen(x) }; })()"
    r = p.js(exw % "'Trial Exam A'")   # امتحان لكل الدفعة بوقت كنص (e.t) بدل «9:00–2:00»
    if not r or "Trial: 9:00 الصبح (مبدئي)" not in r["w"] or "–" in r["w"]: raise TrialError(f"وقت الامتحان كنص ما طلع: {r}")
    sheet("exams", "document.querySelectorAll('#sheet-root #ctl-exl [data-x]').length === 2", "«📅 الامتحانات»")
    p.no_scroll("ورقة الامتحانات"); p.shot("ctl_exams")
    p.click('#sheet-root [data-x="1"] [data-xm]', "📅 غيّر موعد Trial Lab B")
    p.js(f"(() => {{ const f = document.querySelector('#sheet-root [data-x=\"1\"] .ctl-xm'); f.start.value = '{d(8)}'; f.end.value = ''; return 1; }})()")
    p.click('#sheet-root [data-x="1"] .ctl-xm [type=submit]', "حفظ الموعد"); p.wait(f"({P}.exo || []).length === 1 && {P}.exo[0].op === 'mod'", 8, "تعديل الامتحان ما انحفظ")
    r = p.js(exw % "'Trial Lab B'")
    if not r or r["s"] != d(8) or r["e"] != d(10) or r["my"] != d(9) or "🔁" not in r["w"]: raise TrialError(f"الموعد الجديد ما مشى صح (البداية/النهاية/موعد الكروب/🔁): {r}")
    p.wait("document.querySelector('#sheet-root #ctl-exl li.chg [data-xr]')", 8, "زر «↩ رجّع الأصل» ما طلع")
    p.click('#sheet-root #ctl-exl li.chg [data-xr]', "↩ رجّع الأصل"); p.wait(f"({P}.exo || []).length === 0", 8, "الامتحان ما رجع للجدول الرسمي")
    r = p.js(exw % "'Trial Lab B'")
    if not r or r["s"] != d(6) or r["my"] != d(7) or "🔁" in r["w"]: raise TrialError(f"الرجوع للجدول الرسمي ما رجّع الموعد: {r}")
    p.wait("document.querySelector('#sheet-root [data-x=\"0\"] [data-xo]')", 8, "زر «✖ ألغي» ما طلع")
    p.js("(() => { const b = document.querySelector('#sheet-root [data-x=\"0\"] [data-xo]'); b.click(); b.click(); return 1; })()")
    p.wait(f"({P}.exo || []).length === 1 && {P}.exo[0].op === 'off'", 8, "إلغاء الامتحان (دوستين) ما انحفظ")
    if p.js(exw % "'Trial Exam A'"): raise TrialError("الامتحان الملغي بقى بالجدول")
    p.wait("document.querySelector('#sheet-root #ctl-exl li.gone [data-xk]')", 8, "الامتحان الملغي ما طلع بالقائمة ويا «↩»")
    p.click('#sheet-root #ctl-exl li.gone [data-xk]', "↩ رجّع الملغي"); p.wait(f"({P}.exo || []).length === 0", 8, "الامتحان الملغي ما رجع")
    p.js(f"(() => {{ const a = document.querySelector('#sheet-root .ctl-add'); a.open = true; const f = a.querySelector('#ctl-xa'); f.title.value = 'Trial Added'; f.start.value = '{d(3)}'; return 1; }})()")
    p.click('#sheet-root #ctl-xa [type=submit]', "أضف امتحان"); p.wait(f"({P}.exo || []).length === 1 && {P}.exo[0].op === 'add'", 8, "الامتحان الجديد ما انحفظ")
    if not p.js(exw % "'Trial Added'"): raise TrialError("الامتحان الجديد ما طلع بالجدول")
    p.wait("[...document.querySelectorAll('#sheet-root #ctl-exl li.chg')].some((x) => x.innerText.includes('Trial Added'))", 8, "الامتحان الجديد ما طلع بالقائمة")
    p.js("(() => { [...document.querySelectorAll('#sheet-root #ctl-exl li.chg')].find((x) => x.innerText.includes('Trial Added')).querySelector('[data-xr]').click(); return 1; })()")
    p.wait(f"({P}.exo || []).length === 0", 8, "الامتحان المضاف ما انشال"); close_sheet(p)

    # 🗣️ أمر بالكلام: الاسم يتبدّل برمز @P بالتلفون، والرد يرجّع الاسم، وكل كارت بدوسة (م3)
    p.js("(() => { const f = document.querySelector('#view #ops-f'); f.q.value = 'خلي زينب علي مشرفة وقائدة على A1، شغّل الدوري، وحط شريط تنبيه'; return 1; })()")
    c0 = len(p.ai_posts); p.click('#view #ops-f [type=submit]', "إرسال الأمر")
    p.wait("document.querySelectorAll('#view .oact.ctl-a').length >= 8", 25, "كارتات المتحكم ما طلعت")
    posts = p.ai_posts[c0:]
    if not posts: raise TrialError("الأمر ما وصل الذكاء الاصطناعي")
    names = p.js("(async () => (await import('/js/state.js')).S.users.map((u) => u.name))()") or []
    for body in posts:
        try: plain = "\n".join(_strs(json.loads(body)))
        except Exception: plain = body
        for nm in names:
            two = " ".join(nm.split()[:2])
            if two and two in plain: raise TrialError(f"اسم وصل الذكاء الاصطناعي: {two}")
        if not re.search(r"@P\d+", plain): raise TrialError("الاسم ما تبدّل برمز @P قبل ما ينرسل")
    if "زينب علي حسين" not in (p.text("#view .om.ai .md") or ""): raise TrialError("رد المساعد ما رجّع الاسم بالتلفون")
    if not p.js("[...document.querySelectorAll('#view .oact.ctl-a')].some((c) => c.innerText.includes('ما عرفت منو') && !c.querySelector('[data-go]'))"): raise TrialError("أمر لشخص مو معروف طلع بزر تنفيذ")
    p.no_scroll("كارتات المتحكم"); p.shot("ctl_cards")
    n_ok = [0]
    def tap(head, what, cond, msg):   # الكارت يرجع يترسم إذا الصفحة انرسمت من جديد (كل كتابة بالتجريبي) — ننطره شوية
        find = f"[...document.querySelectorAll('#view .oact.ctl-a')].find((x) => x.querySelector('[data-go]') && (x.querySelector('b') || {{}}).textContent.includes({json.dumps(head)}))"
        for _ in range(4):   # إعادة الرسم (كل كتابة بالتجريبي) ممكن تصير بين اللگية والدوسة — نعيد
            try: p.wait(find, 8)
            except TrialError: raise TrialError(f"كارت {what} ما طلع — الكارتات: " + " | ".join(p.js("[...document.querySelectorAll('#view .oact')].map((c) => (c.querySelector('b') || c).textContent.replace(/\\s+/g, ' ').slice(0, 40))") or []))
            if p.js(f"(() => {{ const c = {find}; if (!c) return false; c.querySelector('[data-go]').click(); return true; }})()"): break
            p.pump(0.3)
        else: raise TrialError(f"كارت {what} يختفي كل مرة قبل الدوسة")
        n_ok[0] += 1; p.wait(f"document.querySelectorAll('#view .oact.ctl-a p.ok').length >= {n_ok[0]}", 10, f"كارت {what} ما تنفذ")
        if cond and not p.js(cond): raise TrialError(msg)
    U2 = "(async () => { const u = await (await import('/js/state.js')).S.api.get('users/u2'); return u ? { r: u.role, l: u.leaderOf, p: u.perms || [] } : null; })()"
    tap("صلاحية مشرف", "«🎓 صلاحية مشرف»", None, ""); u2 = p.js(U2)
    if not u2 or "academic" not in u2["p"]: raise TrialError(f"الصلاحية ما انحفظت بالحساب: {u2}")
    tap("تغيير دور", "«👤 تغيير دور»", None, ""); u2 = p.js(U2)
    if not u2 or u2["r"] != "leader" or u2["l"] != "A1": raise TrialError(f"الدور ما انحفظ بالحساب: {u2}")
    tap("الدوري", "«⚡ الدوري»", f"{P}.emg.league === false", "الدوري ما رجع يشتغل من الكارت")
    tap("شريط تنبيه للكل", "«📌 شريط تنبيه»", f"{P}.ctl.note && {P}.ctl.note.t === 'Trial: تنبيه من المتحكم'", "شريط الكارت ما انحفظ")
    tap("أمر مجدول", "«⏰ أمر مجدول»", f"({P}.jobs || []).length === 1 && {P}.jobs[0].k === 'reg'", "الأمر المجدول من الكارت ما انحفظ")
    tap("ملخصك اليومي", "«🤖 ملخصك اليومي»", f"{P}.auto.sum.on === true && {P}.auto.exam.on === true && {P}.auto.exam.h === 19", "الأتمتة من الكارت ما انحفظت (أو غيّرت الثانية)")
    if p.js("[...document.querySelectorAll('#view .oact.ctl-a b')].some((b) => b.textContent.includes('تثبيت تبليغ'))"):
        tap("تثبيت تبليغ", "«📌 تثبيت تبليغ»", None, "")
    tap("موعد جديد لامتحان", "«📅 موعد جديد»", f"({P}.exo || []).length === 1 && {P}.exo[0].op === 'mod' && {P}.exo[0].start === '{d(4)}'", "موعد الامتحان من الكارت ما انحفظ")
    feed(); p.wait("(document.querySelector('#view .ctl-note') || {}).innerText && document.querySelector('#view .ctl-note').innerText.includes('تنبيه من المتحكم')", 8, "شريط الكارت ما طلع بالرئيسية")
    p.errors("المتحكم (حسن)")

    # 👤 المساعد: ما يشوف المتحكم ولا «شنو الجديد» مالته
    for _ in range(4):
        if "مساعد" in (p.text("#demo-role") or ""): break
        p.click("#demo-role"); p.pump(0.4)
    if "مساعد" not in (p.text("#demo-role") or ""): raise TrialError("ما كدرت أبدّل الدور لمساعد")
    ops(); p.pump(0.6)
    if p.count("#view .ctl"): raise TrialError("«المتحكم» طلع للمساعد — لازم لحسن بس")
    if p.js("(async () => (await (await import('/js/whatsnew.js')).current()).some((x) => x.id === 's-ctl'))()"): raise TrialError("«🎛️ المتحكم» طلع للمساعد بـ«شنو الجديد»")
    p.errors("المتحكم (المساعد)")
    # 🌙 الليلي: اللوحة والأوراق مقروءة وبدون تمرير عرضي
    q = Page(B, B.new_ctx(), dark=True); B.cdp.call("Page.addScriptToEvaluateOnNewDocument", {"source": FETCH_EXAMS_JS % json.dumps(X, ensure_ascii=False)}, q.sid); login(q, "rep")
    q.click('[data-tab="admin"]', "الإدارة"); view_ready(q, "الإدارة"); q.click('[data-sec="ops"]', "«🤖 مساعد الإدارة»")
    q.wait("document.querySelectorAll('#view .ctl .ctl-c').length === 5", 15, "«🎛️ المتحكم» ما طلع بالليلي")
    q.no_scroll("المتحكم (ليلي)"); q.shot("ctl_panel_dark")
    for k, cond in (("sw", "document.querySelectorAll('#sheet-root [data-sw]').length === 10"), ("auto", "document.querySelectorAll('#sheet-root [data-au]').length === 2"), ("exams", "document.querySelector('#sheet-root #ctl-exl')")):
        q.click(f'#view [data-ctl="{k}"]'); q.wait(f"document.querySelector('#sheet-root.open') && ({cond})", 10, f"ورقة {k} ما انفتحت بالليلي")
        q.no_scroll(f"ورقة {k} (ليلي)"); q.shot(f"ctl_{k}_dark"); close_sheet(q)
    q.errors("المتحكم (ليلي)")

# 🔬 تمرين الأمراض العملي — محتوى مخترع (7 مواضيع × حالتين)
PX_T = [("cell", 1), ("infl", 1), ("hemo", 1), ("gen", 1), ("neo", 1), ("rbc", 0), ("wbc", 0)]
PX_TRIAL = {"id": "tr1", "title": "Trial practical", "v": 2,
            "topics": [{"k": k, "n": f"Trial {k}", "h": h, "re": f"trial {k}", "lab": n + 1, "hand": f"Trial handout {k}", "ov": f"Trial overview of {k}.",
                        "fl": ["Trial step one", "Trial step two"], "ki": [["Trial term", "Trial meaning of the term."]],
                        "sec": [["Trial section", [f"{k[0]}1", f"{k[0]}2"]]], "lk": [[f"{k[0]}1", f"{k[0]}2"]],
                        "tb": [{"t": f"Trial table {k}", "c": ["Feature", "Trial A", "Trial B"], "r": [["Trial row", "Trial value one", "Trial value two"]]},
                               {"t": f"Trial wide table {k}", "c": ["Trial type", "Trial A", "Trial B", "Trial C"], "r": [["Trial row one", "Trial a", "Trial b", "Trial c"], ["Trial row two", "Trial d", "—", "Trial f"]]}]} for n, (k, h) in enumerate(PX_T)],
            # الحالة 1 بكل مختبر بيها صورة (صورة حقيقية من المستودع — الكلام كله مخترع): Histo = الصورة هي السؤال، والوصف بعد الجواب
            "items": [{"id": f"{k[0]}{n}", "t": k, "n": f"Trial {k} lesion {n}", **({"s": 1, "img": "data/path1/s001.webp", "w": 506, "h": 271} if n == 1 else {}), "i": f"Trial image of {k} {n}.", "g": "Trial gross answer: pale firm surface.",
                       "m": "Trial microscopic answer: round blue nuclei.", "c": "Trial cause answer: unknown agent.", "p": "Trial why answer.", "tr": f"Trial trap {k} {n}.",
                       "q": [["Tests", "Trial extra question?", "Trial extra answer.", 1]]} for k, _ in PX_T for n in (1, 2)],
            # 📜 أسئلة السنوات (مخترعة): ورقة b1 (سؤالين) + ملف (سؤال) — c1 إجت مرتين (🔁 ×2)
            "ps": {"b1": {"n": "Trial paper B1", "d": "Trial paper source"}, "gsc": {"n": "Trial file", "d": "Trial file source"}},
            "past": [{"id": "tq1", "src": "b1", "n": "Q1", "t": "cell", "b": [["A", "Trial past question A?"], ["B", "Trial past question B?"]], "a": ["Trial past answer A.", "Trial past answer B."], "f": 0,
                      "nt": ["ℹ️ Trial note «Trial handout quote»."], "ar": "Trial recollection", "it": ["c1"], "img": "data/path1/s001.webp", "w": 506, "h": 271},
                     {"id": "tq2", "src": "b1", "n": "Q2", "t": "infl", "st": "Trial stem 1 and 2", "b": [["1", ""], ["2", ""]], "a": ["Trial one.", "Trial two."], "f": 0, "it": ["i1", "c1"]},
                     {"id": "tq3", "src": "gsc", "n": "Q1", "t": "cell", "b": [["A", "Trial file question?"]], "a": ["Trial file answer."], "f": 1, "o": 1}]}

@journey("zone", "⚡ الزون المبسّط (م13/م14): 4 أقسام · «اليوم» (سطر وقتك ← «أنا»، المهمة الجاية، «رتّب يومك»، 🌙 ليلة الامتحان ← «الخطة كاملة») ← «ادرس» (المادة زر واحد ← «غيّر» ← خطتها، ملازمي) ← «راجع» (المراجعة ← قائمتها بالرجوع، دفتر أغلاطي، المختبر، البنك) ← المحاضرة (أداتين ظاهرة والباقي بـ«أدوات أكثر») و🎵 بيه لون الشاشة")
def j_zone(B, ctx):
    p = Page(B, ctx); login(p, "student")
    info = p.js("""(async () => { const m = await import('/js/mysubjects.js'); const L = await m.collectSubjects();
        const d = L.find((x) => x.lec.length >= 2); if (!d) return null; const l = d.lec[0];
        localStorage.setItem('mucom50.mdg.' + l.id, JSON.stringify({ text: '# Trial section A\\nTrial line one.\\n# Trial section B\\nTrial line two.' }));
        const Z = await import('/js/zonecore.js'); const z = Z.zone(); z.rec[d.lec[1].id] = { s: { 0: 1, 1: 0 }, p: 0.5, at: Date.now() - 864e5, due: Date.now() - 1000 }; Z.save();
        return { k: d.c.k, lec: l.id }; })()""")
    if not info: raise TrialError("بيانات التجربة: ماكو مادة بيها محاضرتين")
    def out():   # يسد الزون الكامل
        p.js("(() => { const x = document.querySelector('#study #st-x'); if (x) x.click(); return 1; })()"); p.wait("!document.querySelector('#study')", 6, "الزون الكامل ما انسد")
    p.click('[data-tab="study"]'); view_ready(p, "الزون")
    # ⚡ (حسن 17/12: «ما اريد اي تأخير بأي زر») البوابة الكاملة أول دخول باليوم بس — الدخول الثاني على طول
    p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية"); p.click('[data-tab="study"]')
    if p.js("!!document.querySelector('.zp')"): raise TrialError("بوابة الزون طلعت مرة ثانية بنفس اليوم — لازم أول دخول باليوم بس")
    view_ready(p, "الزون")
    if p.count("#view [data-zt]") != 4 or p.count("#view #zx-rank") or p.count('#view [data-zt="me"]'): raise TrialError("أقسام الزون لازم 4 (اليوم · ادرس · راجع · الجزيرة) بلا زر رتبة")
    p.wait("document.querySelector('#zx-ms #zx-go')", 10, "«المهمة الجاية» ما طلعت"); p.no_scroll("الزون «اليوم»")
    p.click("#zx-me", "سطر وقتك ورتبتك")
    p.wait("document.querySelector('#sheet-root.open #zme-h .zg-hero') && document.querySelector('#sheet-root.open #zme-f .fo') && document.querySelector('#sheet-root.open #zme-p #zg-wr')", 10, "«أنا» ما انفتحت (الرتبة والإحصائيات والأوسمة)")
    p.no_scroll("«أنا»"); close_sheet(p)
    p.click("#zx-coach", "«رتّب يومك»"); p.wait("document.querySelector('#sheet-root.open #zc-mk')", 10, "المدرّب ما انفتح من «رتّب يومك»"); close_sheet(p)
    # ادرس: المادة زر واحد (المربعات للعرض بس) ← خطتها
    p.click('[data-zt="study"]'); p.wait("document.querySelector('#zx-map button.zx-mr') && document.querySelector('#view [data-zp=\"study\"] .mn-add')", 10, "«موادك» أو «ملازمي» ما طلعت بـ«ادرس»")
    if p.count("#zx-map .zx-sq button"): raise TrialError("مربعات الخريطة رجعت أزرار صغيرة")
    p.no_scroll("الزون «ادرس»")
    p.click(f'#zx-map [data-subj="{info["k"]}"]', "المادة"); p.wait("document.querySelector('#study #st-make')", 10, "المادة ما فتحت إعداد خطتها")
    if not p.js("!!document.querySelector('#study details.st-more:not([open]) #st-gl .on') && /باليوم/.test(document.querySelector('#st-sum').textContent)"): raise TrialError("الهدف والوقت لازم جوّا «غيّر» ويا سطر واحد ظاهر")
    p.click("#study #st-make", "«رتّبلي الخطة»"); p.wait("document.querySelector('#study .st-plan .st-path [data-lec]') && document.querySelector('#study #st-go')", 15, "الخطة ما انرسمت")
    if p.count("#study #st-home") or p.count("#study .st-kv"): raise TrialError("الخطة بيها أزرار/أرقام زايدة («كل المواد» أو مربعات الأرقام)")
    p.no_scroll("الخطة"); out()
    # راجع: المستحقة زر واحد ← المحاضرة ← الرجوع = قائمة المراجعة
    p.click('[data-zt="review"]'); p.wait("document.querySelector('#zx-rvgo')", 10, "«مراجعة اليوم» ما طلعت (اكو محاضرة مستحقة)")
    for sel, what in (('#zx-rv [data-rv="wrong"]', "دفتر أغلاطي"), ('#zx-rv [data-room="lab"]', "المختبر"), ('#zx-rv [data-room="arena"]', "بنك الأسئلة")):
        if p.count(sel) != 1: raise TrialError(f"«{what}» مو بـ«راجع»")
    p.no_scroll("الزون «راجع»")
    p.click('#zx-rv [data-rv="wrong"]', "دفتر أغلاطي"); p.wait("document.querySelector('#sheet-root.open #mbk')", 8, "دفتر أغلاطي ما انفتح"); close_sheet(p)
    p.click("#zx-rvgo", "«ابدأ المراجعة»"); p.wait("document.querySelector('#study .st-rd')", 12, "المراجعة ما فتحت المحاضرة")
    p.click("#study #st-bk", "رجوع"); p.wait("document.querySelector('#study .st-plan .st-path')", 8, "الرجوع من محاضرة المراجعة لازم يطلّع قائمتها"); out()
    # المحاضرة: أداتين ظاهرة + «أدوات أكثر»، وماكو «🗺️ الخطة»
    p.js(f"(async () => {{ (await import('/js/studio.js')).openStudio({{ subject: {json.dumps(info['k'])}, lec: {json.dumps(info['lec'])} }}); return 1; }})()")
    p.wait("document.querySelector('#study .st-rd .st-secs') && document.querySelector('#study #st-more')", 15, "شاشة المحاضرة ما انرسمت")
    if p.count("#study .st-tools > button") > 3 or p.count("#study #st-pl") or p.count("#study #st-th"): raise TrialError("المحاضرة بيها أزرار زايدة (أكثر من 3 أدوات، «الخطة»، 🌗)")
    p.no_scroll("المحاضرة")
    p.click("#study #st-more", "«أدوات أكثر»"); p.wait("document.querySelector('#sheet-root.open [data-t=\"viva\"]') && document.querySelector('#sheet-root.open [data-t=\"lp\"]')", 8, "«أدوات أكثر» ناقصة (الفايفا، صفحة المحاضرة)")
    p.click('#sheet-root.open [data-t="lp"]', "«صفحة المحاضرة»"); p.wait("document.querySelector('#sheet-root.open .lpage')", 10, "«صفحة المحاضرة» ما انفتحت"); close_sheet(p)
    p.click("#study #st-snd", "🎵"); p.wait("document.querySelector('#study .snd-pop .snd-th [data-th=\"light\"]')", 6, "لون الشاشة مو جوّا 🎵")
    p.click('#study .snd-pop [data-th="light"]', "«فاتح»"); p.wait("document.querySelector('#study.th-light')", 4, "لون الشاشة ما تبدّل")
    p.js("(() => { const x = document.querySelector('#study .snd-pop [data-th=\"dark\"]'); if (x) x.click(); return 1; })()"); out()
    p.errors("الزون")
    # 🌙 ليلة الامتحان (امتحان باچر): الخطوة الجاية بس، والخطوات والنقاط والفخاخ جوّا «الخطة كاملة» — و«رجّع اليوم العادي» يرجّع المهمة
    d1 = (datetime.now(BG) + timedelta(days=1)).strftime("%Y-%m-%d")
    X = {"title": "Trial exams", "note": "", "exams": [{"week": 1, "title": "Pathology", "start": d1, "end": d1, "all": True}]}
    p2 = Page(B, B.new_ctx()); B.cdp.call("Page.addScriptToEvaluateOnNewDocument", {"source": FETCH_EXAMS_JS % json.dumps(X, ensure_ascii=False)}, p2.sid)
    login(p2, "student"); p2.click('[data-tab="study"]'); view_ready(p2, "الزون")
    p2.wait("document.querySelector('#zx-eve .zev #zev-all')", 12, "وضع ليلة الامتحان ما طلع (امتحان باچر)")
    if p2.count("#zx-eve [data-st]") or not p2.js("document.querySelector('#zx-ms').hidden && document.querySelector('#zx-coach').hidden"): raise TrialError("ليلة الامتحان: الخطوات لازم جوّا «الخطة كاملة»، و«المهمة الجاية» و«رتّب يومك» يختفون")
    p2.no_scroll("ليلة الامتحان")
    p2.click("#zev-all", "«الخطة كاملة»"); p2.wait("document.querySelector('#sheet-root.open .zev-pl [data-st]') && document.querySelector('#sheet-root.open #zev-off')", 8, "«الخطة كاملة» ناقصة (الخطوات، «رجّع اليوم العادي»)")
    p2.no_scroll("خطة الليلة")
    p2.click("#sheet-root.open #zev-off", "«رجّع اليوم العادي»"); p2.wait("!document.querySelector('#sheet-root.open') && !document.querySelector('#zx-ms').hidden && document.querySelector('#zx-eve #zev-on')", 8, "«رجّع اليوم العادي» ما رجّع «المهمة الجاية»")
    p2.errors("ليلة الامتحان")

@journey("ai", "🧠 «اسأل المنصة»: الغيابات تنجاوب بالتلفون بلا ذكاء اصطناعي وما توصل وياه (م3)، والجواب الدراسي يوصل ويا قاعدة «أمانة المصطلحات» وتحته «الملزمة أصح» (م16)، ونص صفحات الملزمة من الـ PDF ← «📄 ص N» يفتحها بدفتري")
def j_ai(B, ctx):
    p = Page(B, ctx); login(p, "student")
    p.js("(async () => { (await import('/js/ai.js')).openAssistant(); return 1; })()")
    p.wait("document.querySelector('#ai-f textarea') && !document.querySelector('#ai-f [type=submit]').disabled && document.querySelector('#ai-log .msg')", 12, "المساعد ما انفتح")
    ask = lambda q: p.js(f"(() => {{ const f = document.querySelector('#ai-f'); f.querySelector('textarea').value = {json.dumps(q, ensure_ascii=False)}; f.requestSubmit(); return 1; }})()")
    done = lambda n: f"document.querySelectorAll('#ai-log .msg.model').length >= {n} && !document.querySelector('#ai-log .typing') && !document.querySelector('#ai-log .live') && !document.querySelector('#ai-f [type=submit]').disabled"
    n0 = len(p.ai_calls); ask("كم غياب عندي بالمختبرات؟")
    p.wait("[...document.querySelectorAll('#ai-log .msg.model')].some((m) => m.textContent.includes('غيابات') && m.textContent.includes('🔒'))", 8, "سؤال الغيابات ما انجاوب بالتلفون")
    if len(p.ai_calls) != n0: raise TrialError("سؤال الغيابات صرف طلب ذكاء اصطناعي (م3: يتجاوب بالتلفون)")
    ask("شوكت امتحاني الجاي؟"); p.wait(done(2), 25, "سؤال المنصة ما انجاوب")
    if len(p.ai_calls) == n0: raise TrialError("سؤال المنصة ما راح للذكاء الاصطناعي")
    if any("غيابات الطالب" in x for x in p.ai_posts): raise TrialError("غيابات الطالب راحت للذكاء الاصطناعي (م3)")
    if p.count("#ai-log .msg.model[data-ai]"): raise TrialError("جواب مو دراسي طلع تحته «الملزمة أصح»")
    n1 = len(p.ai_posts); ask("اشرحلي mechanism of inflammation ببساطة"); p.wait(done(3) + " && document.querySelector('#ai-log .msg.model[data-ai]')", 25, "الجواب الدراسي ما طلع (ويا data-ai)")
    if not any("TERM FIDELITY" in x for x in p.ai_posts[n1:]): raise TrialError("قاعدة «أمانة المصطلحات» ما وصلت ويا الطلب (م16)")
    if "الملزمة أصح" not in (p.js("getComputedStyle(document.querySelector('#ai-log .msg.model[data-ai]'), '::after').content") or ""): raise TrialError("سطر «الملزمة أصح» ما طلع تحت الجواب الدراسي (م16)")
    p.no_scroll("المساعد"); p.shot("ai_chat")
    # 📄 «الجواب من صفحة الملزمة» (م16): نص الـ PDF اللي نزل بـ«دفتري» ← أقرب صفحة للسؤال ← «📄 ص N» يفتحها بـ«دفتري»
    b64 = base64.b64encode(trial_pdf()).decode(); lec = dc_lec(DC_FID, "pg1")
    p.js(f"(async () => {{ const DB = await import('/js/inkdb.js'); const b = Uint8Array.from(atob('{b64}'), (c) => c.charCodeAt(0)); await DB.put('pdf', 'd:{DC_FID}', {{ b: new Blob([b], {{ type: 'application/pdf' }}), n: b.length, t: 'Trial', at: Date.now() }}); return 1; }})()")
    r = p.js(f"""(async () => {{ const LA = await import('/js/lecai.js'), B = await import('/js/aibrain.js'); const P = await LA.pagesOf({json.dumps(lec)}); if (!P) return 'no pages';
      const pg = B.pickPages(P, 'item T2 trial answer'), d = await LA.getDigest({json.dumps(lec)});
      return JSON.stringify({{ n: P.length, hit: pg.length && pg[0].p === 1 && pg[0].t.includes('T2 is the trial answer'), exact: !!(d && d.exact && d.text.includes('--- page 1 ---')) }}); }})()""")
    if r != json.dumps({"n": 1, "hit": True, "exact": True}, separators=(",", ":")): raise TrialError(f"صفحات الملزمة ما انقرت من الـ PDF ({r})")
    p.js(f"(async () => {{ (await import('/js/lecai.js')).openPage({json.dumps(lec)}, 1, 'Trial subject'); return 1; }})()")
    p.wait("document.querySelector('.rdr canvas')", 20, "«📄 ص 1» ما فتح الملزمة بدفتري")
    p.errors("المساعد وصفحات الملزمة")


# 🔇 أصوات «للعزل والتركيز» (📚 الدراسة 17/12، م26): قسم بأول قائمة 🎵 ويا سطر الدليل، والملفات الخمسة موجودة
@journey("iso", "🔇 للعزل والتركيز: وضع الدراسة ← 🎵 ← قسمها أول القائمة ويا سطر «بالهدوء السكوت أحسن» ← الخمسة (عازل الكلام، نبع، شلال، وردية، مبردة) وملفاتها تنزل")
def j_iso(B, ctx):
    p = Page(B, ctx); login(p, "student")
    p.js("(async () => { await (await import('/js/studymode.js')).openStudy(); return 1; })()")
    p.wait("document.querySelector('#study #sm-snd')", 8, "زر 🎵 ما طلع"); p.click("#study #sm-snd", "🎵")
    p.wait("document.querySelector('.snd-pop .snd-iso')", 4, "قسم «للعزل والتركيز» ما طلع")
    ks = p.js("[...document.querySelectorAll('.snd-pop [data-snd]')].map((b) => b.dataset.snd).filter(Boolean).slice(0, 5)")
    if ks != ["hq-mask", "hq-stream", "hq-falls", "hq-pink", "hq-cooler"]: raise TrialError(f"الخمسة مو أول القائمة: {ks}")
    if "السكوت أحسن" not in p.js("document.querySelector('.snd-pop .snd-iso').textContent"): raise TrialError("سطر الدليل ناقص")
    sz = p.js("(async () => { const F = (await import('/js/soundhq.js')).FILES, out = {}; for (const k of ['hq-mask', 'hq-pink', 'hq-stream', 'hq-falls', 'hq-cooler']) { const r = await fetch('/' + F[k]); out[k] = r.ok ? (await r.arrayBuffer()).byteLength : 0; } return out; })()")
    if not sz or any(v < 1_000_000 for v in sz.values()): raise TrialError(f"ملف صوت ناقص: {sz}")
    p.no_scroll("🎵"); p.shot("iso_pick"); p.errors("أصوات العزل")

# ✏️ «ورقة الملاحظات» (📚 الدراسة 17/12، م26 أصغر تجربة): من «دفتري» وتطوف فوگ وضع الامتحان ووضع الدراسة
@journey("npad", "✏️ ورقة الملاحظات: زر ✏️ بشريط الخانة ← الورقة فوگ الخانة (تحت بالتلفون) ← خط بالقلم ينحفظ بـ«دفتري» و«مكتبتي» ← تراجع ← ممحاة ← صفحة جديدة ← طولها يتغيّر ← القلم ما يحرّك الورقة (الإصبع يمرّرها وراحة اليد ما تنحسب) ← بلا قلم الإصبع يكتب ← تتصغّر لزر وترجع ← بالتابلت تتسحب ومقاسها حر من كل حافة وزاوية (يلحگها رسم الورقة، وراحة اليد ما تغيّره، وينحفظ) ← ✏️ ثاني يسدها ← تنسد ويا الخانة · وضع الدراسة بيه نفس الزر")
def j_npad(B, ctx):
    p = Page(B, ctx); login(p, "student"); seed(p, "qbank/_px_tr1", PX_TRIAL); A, K = "#pxapp", "nb:pad.px.tr1"
    p.js("""(() => { window.__draw = (type, pts, sel = '#npad .np-c1') => { const c = document.querySelector(sel), r = c.getBoundingClientRect();
        const ev = (n, x, y, b) => c.dispatchEvent(new PointerEvent(n, { pointerId: 9, pointerType: type, isPrimary: true, clientX: r.left + x, clientY: r.top + y, pressure: 0.6, buttons: b, bubbles: true, cancelable: true }));
        ev('pointerdown', pts[0][0], pts[0][1], 1); for (const [x, y] of pts.slice(1)) ev('pointermove', x, y, 1); const l = pts[pts.length - 1]; ev('pointerup', l[0], l[1], 0); return 1; };
      window.__ink = async () => { await (await import('/js/notepad.js'))._flush(); const r = await (await import('/js/inkdb.js')).get('ink', '""" + "nb:pad.px.tr1" + """'); return r ? { n: (r.p[r.order[0]] || []).length, pages: r.order.length } : null; }; return 1; })()""")
    line = "[[40, 60], [80, 64], [120, 70], [160, 74], [200, 80]]"
    p.js("(async () => { (await import('/js/pathx.js')).open('tr1', 'learn:cell'); return 1; })()")
    p.wait(f"document.querySelector('{A} .stn-bar .pa-np')", 12, "زر ✏️ ما طلع بشريط الخانة")
    p.click(f"{A} .stn-bar .pa-np", "✏️"); p.wait("document.querySelector('#npad') && !document.querySelector('#npad').hidden", 4, "الورقة ما طلعت")
    if p.js("+getComputedStyle(document.querySelector('#npad')).zIndex <= +getComputedStyle(document.querySelector('#pxapp')).zIndex"): raise TrialError("الورقة تحت الخانة")
    if not p.js("document.querySelector('#npad').classList.contains('np-ph') && Math.abs(document.querySelector('#npad').getBoundingClientRect().bottom - innerHeight) < 2"): raise TrialError("بالتلفون الورقة لازم تكون تحت")
    p.wait("(document.querySelector('#npad .np-t').textContent || '').includes('Trial practical') && document.querySelector('#npad .np-pn').textContent === '1/1'", 4, "عنوان الورقة أو صفحتها غلط")
    p.js(f"window.__draw('pen', {line})"); r = p.js("window.__ink()")
    if not r or r["n"] != 1: raise TrialError(f"الخط ما انحفظ بـ«دفتري»: {r}")
    d = p.js(f"(async () => {{ const d = await (await import('/js/inkdb.js')).get('docs', '{K}'); return d ? [d.kind, d.title] : null; }})()")
    if not d or d[0] != "notebook" or "📝 ملاحظات" not in d[1]: raise TrialError(f"ما طلع دفتر بـ«مكتبتي»: {d}")
    p.no_scroll("الورقة"); p.shot("npad_phone")
    if p.js("[...document.querySelectorAll('#npad .np-h')].some((h) => getComputedStyle(h).display !== 'none')"): raise TrialError("بالتلفون مقابض المقاس لازم تختفي (الطول من الشريط)")
    # ✍️ القلم ما يحرّك الورقة: النظام ما يمرّرها أبداً، والإصبع (ويا القلم) يمرّرها منّا، وراحة اليد ما تنحسب
    if p.js("getComputedStyle(document.querySelector('#npad .np-sc')).touchAction") != "none": raise TrialError("الورقة لازم touch-action: none حتى القلم ما يحرّكها")
    if not p.js("(() => { if (typeof Touch !== 'function') return true; const c = document.querySelector('#npad .np-c1'), t = new Touch({ identifier: 7, target: c, clientX: 50, clientY: 50 }); return !c.dispatchEvent(new TouchEvent('touchstart', { touches: [t], changedTouches: [t], cancelable: true, bubbles: true })); })()"): raise TrialError("اللمس على الورقة ما انمنع — الآيباد راح يمرّرها ويا القلم")
    p.pump(0.6); p.js("window.__draw('touch', [[150, 300], [150, 290], [150, 220], [150, 140]])")
    st = p.js("document.querySelector('#npad .np-sc').scrollTop"); r = p.js("window.__ink()")
    if not (st > 120 and r["n"] == 1): raise TrialError(f"الإصبع (ويا القلم) لازم يمرّر الورقة بلا ما يكتب: scrollTop={st} {r}")
    t = p.js("""(() => { const c = document.querySelector('#npad .np-c1'), sc = document.querySelector('#npad .np-sc'); sc.scrollTop = 0; const r = c.getBoundingClientRect();
      const ev = (n, id, type, x, y) => c.dispatchEvent(new PointerEvent(n, { pointerId: id, pointerType: type, isPrimary: true, clientX: r.left + x, clientY: r.top + y, pressure: 0.5, buttons: n === 'pointerup' ? 0 : 1, bubbles: true, cancelable: true }));
      const t0 = sc.scrollTop; ev('pointerdown', 21, 'touch', 200, 260); ev('pointermove', 21, 'touch', 200, 230); const t1 = sc.scrollTop;
      ev('pointerdown', 22, 'pen', 60, 200); ev('pointermove', 22, 'pen', 120, 210); ev('pointermove', 21, 'touch', 200, 150); ev('pointerup', 22, 'pen', 120, 210); ev('pointerup', 21, 'touch', 200, 150);
      return [t0, t1, sc.scrollTop]; })()""")
    r = p.js("window.__ink()")
    if not (t[1] > t[0] and abs(t[2] - t[0]) < 1 and r["n"] == 2): raise TrialError(f"راحة اليد اللي مرّرت قبل القلم لازم ترجع الورقة مكانها، والقلم يكتب: {t} {r}")
    p.click("#npad [data-np=undo]", "تراجع")
    p.click("#npad [data-np=undo]", "تراجع"); r = p.js("window.__ink()")
    if r["n"] != 0: raise TrialError(f"التراجع ما شال الخط: {r}")
    p.js(f"window.__draw('pen', {line})"); p.click("#npad [data-np=erase]", "ممحاة")
    p.js("window.__draw('pen', [[100, 20], [100, 60], [100, 100], [120, 120]])"); r = p.js("window.__ink()")
    if r["n"] != 0: raise TrialError(f"الممحاة ما شالت الخط: {r}")
    p.click("#npad [data-np=pen]", "قلم")
    p.js("localStorage.removeItem('mucom50.npad.pen')"); p.js(f"window.__draw('touch', {line})"); r = p.js("window.__ink()")
    if r["n"] != 1: raise TrialError(f"بلا قلم الإصبع لازم يكتب: {r}")
    p.click("#npad [data-np=undo]", "تراجع"); p.js("localStorage.setItem('mucom50.npad.pen', '1')")
    p.click("#npad [data-np=add]", "صفحة جديدة")
    p.wait("document.querySelector('#npad .np-pn').textContent === '2/2'", 3, "الصفحة الجديدة ما انضافت"); r = p.js("window.__ink()")
    if r["pages"] != 2: raise TrialError(f"الصفحة ما انحفظت: {r}")
    h0 = p.js("document.querySelector('#npad').getBoundingClientRect().height")
    p.js("window.__draw('mouse', [[10, 10], [10, -40], [10, -120]], '#npad .np-grip')")
    h1 = p.js("document.querySelector('#npad').getBoundingClientRect().height")
    if not (h1 > h0 + 60 and p.js("(JSON.parse(localStorage.getItem('mucom50.npad') || '{}').ph || 0) > 0")): raise TrialError(f"طول الورقة ما تغيّر أو ما انحفظ: {h0} ← {h1}")
    p.click("#npad [data-np=min]", "صغّرها"); p.wait("document.querySelector('#npad').hidden && !document.querySelector('.np-pill').hidden", 3, "ما تصغّرت لزر")
    p.click(".np-pill", "✏️ ملاحظاتي"); p.wait("!document.querySelector('#npad').hidden && document.querySelector('.np-pill').hidden", 3, "ما رجعت من الزر")
    # 📱→ التابلت: نافذة تتسحب وتكبر من زاويتها
    B.cdp.call("Emulation.setDeviceMetricsOverride", {"width": 820, "height": 1180, "deviceScaleFactor": 2, "mobile": True}, p.sid); p.pump(0.8)
    p.wait("!document.querySelector('#npad').classList.contains('np-ph')", 4, "بالتابلت لازم تصير نافذة")
    p.js("window.__g = () => { const r = document.querySelector('#npad').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }; 1")
    if p.js("[...document.querySelectorAll('#npad .np-h')].filter((h) => getComputedStyle(h).display !== 'none').length") != 8: raise TrialError("بالتابلت لازم 8 مقابض (كل حافة وزاوية)")
    g0 = p.js("__g()"); p.js("window.__draw('mouse', [[10, 10], [-90, 40], [-110, 70]], '#npad .np-grip')"); g1 = p.js("__g()")
    if not (g1[0] < g0[0] - 80 and g1[1] > g0[1] + 50 and g1[2:] == g0[2:]): raise TrialError(f"السحب من الشريط ما حرّكها: {g0} ← {g1}")
    for sel, pts, ok, what in [
        (".np-h-sw", "[[5, 5], [-40, 30], [-75, 55]]", lambda a, b: b[2] == a[2] + 80 and b[3] == a[3] + 50 and b[0] == a[0] - 80 and b[1] == a[1], "الزاوية: العرض والطول سوية"),
        (".np-h-e", "[[5, 30], [45, 30]]", lambda a, b: b[2] == a[2] + 40 and b[0] == a[0] and b[3] == a[3], "الحافة اليمنى: العرض بس"),
        (".np-h-n", "[[30, 5], [30, -35]]", lambda a, b: b[3] == a[3] + 40 and b[1] == a[1] - 40 and b[2] == a[2], "الحافة الفوگانية: الطول بس"),
        (".np-h-s", "[[30, 5], [30, -55]]", lambda a, b: b[3] == a[3] - 60 and b[1] == a[1] and b[2] == a[2], "الحافة الجوّانية: تقصر"),
    ]:
        a = p.js("__g()"); p.js(f"window.__draw('mouse', {pts}, '#npad {sel}')"); b = p.js("__g()")
        if not ok(a, b): raise TrialError(f"{what} ما صار: {a} ← {b}")
    lv = p.js("""(() => { const h = document.querySelector('#npad .np-h-w'), r = h.getBoundingClientRect(), sc = document.querySelector('#npad .np-sc'), c = document.querySelector('#npad .np-c0');
      const ev = (n, x) => h.dispatchEvent(new PointerEvent(n, { pointerId: 31, pointerType: 'mouse', isPrimary: true, clientX: r.left + 10 + x, clientY: r.top + 40, buttons: n === 'pointerup' ? 0 : 1, bubbles: true, cancelable: true }));
      ev('pointerdown', 0); ev('pointermove', -50); const live = [parseFloat(c.style.width), sc.clientWidth];
      ev('pointerup', -50); return { live, hard: [c.width, Math.round(sc.clientWidth * (+c.dataset.dpr || 1))] }; })()""")
    if not (abs(lv["live"][0] - lv["live"][1]) < 1 and lv["hard"][0] == lv["hard"][1]): raise TrialError(f"رسم الورقة ما يلحگ المقاس: {lv}")
    pm = p.js("""(() => { const h = document.querySelector('#npad .np-h-s'), r = h.getBoundingClientRect(), c = document.querySelector('#npad .np-c1'), q = c.getBoundingClientRect(), g = __g();
      const ev = (el, n, id, type, x, y) => el.dispatchEvent(new PointerEvent(n, { pointerId: id, pointerType: type, isPrimary: true, clientX: x, clientY: y, pressure: 0.5, buttons: n === 'pointerup' ? 0 : 1, bubbles: true, cancelable: true }));
      ev(h, 'pointerdown', 41, 'touch', r.left + 40, r.top + 5); ev(h, 'pointermove', 41, 'touch', r.left + 40, r.top + 45); const mid = __g();
      ev(c, 'pointerdown', 42, 'pen', q.left + 60, q.top + 60); ev(c, 'pointerup', 42, 'pen', q.left + 60, q.top + 60);
      ev(h, 'pointermove', 41, 'touch', r.left + 40, r.top + 85); ev(h, 'pointerup', 41, 'touch', r.left + 40, r.top + 85); return [g, mid, __g()]; })()""")
    if not (pm[1][3] == pm[0][3] + 40 and pm[2] == pm[0]): raise TrialError(f"راحة اليد على حافة النافذة لازم يرجع مقاسها وقت ينزل القلم: {pm}")
    gs = p.js("JSON.parse(localStorage.getItem('mucom50.npad') || '{}')"); g = p.js("__g()")
    if [gs.get(k) for k in ("x", "y", "w", "h")] != g: raise TrialError(f"المقاس ما انحفظ: {gs} ≠ {g}")
    p.shot("npad_tab")
    B.cdp.call("Emulation.setDeviceMetricsOverride", {"width": W, "height": H, "deviceScaleFactor": 2, "mobile": True}, p.sid); p.pump(0.6)
    p.click(f"{A} .stn-bar .pa-np", "✏️ مرة ثانية"); p.wait("document.querySelector('#npad').hidden", 3, "✏️ ثاني ما سدّها")
    p.click(f"{A} .stn-bar .pa-np", "✏️"); p.wait("!document.querySelector('#npad').hidden", 3, "ما رجعت")
    p.js("(async () => { (await import('/js/pathx.js')).close(); return 1; })()"); p.wait("!document.querySelector('#pxapp') && document.querySelector('#npad').hidden", 6, "الورقة ما انسدت ويا الخانة")
    p.js("(async () => { await (await import('/js/studymode.js')).openStudy(); return 1; })()")
    p.wait("document.querySelector('#study #sm-np')", 8, "زر ✏️ ما طلع بوضع الدراسة"); p.click("#study #sm-np", "✏️ بوضع الدراسة")
    p.wait("!document.querySelector('#npad').hidden && +getComputedStyle(document.querySelector('#npad')).zIndex > +getComputedStyle(document.querySelector('#study')).zIndex", 4, "الورقة ما طلعت فوگ وضع الدراسة")
    p.click("#study #sm-x", "خروج من وضع الدراسة"); p.wait("document.querySelector('#npad').hidden", 4, "الورقة ما انسدت ويا وضع الدراسة")
    p.errors("ورقة الملاحظات")

# 🔊 «اقرالي» (📚 الدراسة 17/12، م26 أصغر تجربة): جنب كل 🧒 داخل وضع الامتحان — الصوت وهمي (speechSynthesis مبدّل)
@journey("back", "🔙 الرجوع يرجّع لنفس المكان: وضع الامتحان («اقرأ المختبر» ← حالة ← سهم الرجوع أو رجوع التلفون = نفس مكان التمرير؛ والجلسة من فوگ؛ والصفحة من جديد من التبويب = من فوگ) · وضع الدراسة (تبديل بنفس الطفيلي، والمسار بعد الطفيلي)")
def j_back(B, ctx):
    p = Page(B, ctx); login(p, "student"); seed(p, "qbank/_px_tr1", PX_TRIAL); A = "#pxapp"; IT = A + ' #pk-lrn [data-go^="item:"]'
    st = lambda: p.js(f"document.querySelector('{A} #pxk').scrollTop")
    def go_item(y):   # نمرّر لمكان ونفتح حالة (بلا scrollIntoView)
        t = p.js(f"(() => {{ const r = document.querySelector('{A} #pxk'); r.scrollTop = Math.min({y}, r.scrollHeight - r.clientHeight - 10); const v = r.scrollTop; document.querySelector({json.dumps(IT)}).click(); return v; }})()")
        p.wait(f"!document.querySelector('{A} #pk-lrn')", 6, "الحالة ما انفتحت"); p.pump(0.2)
        if st() > 2: raise TrialError("الجلسة لازم تبدي من فوگ")
        return t
    p.js("(async () => { (await import('/js/pathx.js')).open('tr1', 'learn:cell'); return 1; })()")
    p.wait(f"document.querySelector({json.dumps(IT)})", 12, "«اقرأ المختبر» ما طلعت بحالاتها")
    top = go_item(420)
    if top < 120: raise TrialError(f"«اقرأ المختبر» قصيرة على التجربة: {top}")
    p.js(f"document.querySelector('{A} .stn-back').click(); 1"); p.wait(f"document.querySelector('{A} #pk-lrn')", 6, "سهم الرجوع ما رجّع لـ«اقرأ المختبر»"); p.pump(0.3)
    if abs(st() - top) > 3: raise TrialError(f"سهم الرجوع ما رجّع لنفس المكان: {top} ← {st()}")
    top2 = go_item(top - 90)
    p.js("history.back(); 1"); p.wait(f"document.querySelector('{A} #pk-lrn')", 6, "رجوع التلفون ما رجّع لـ«اقرأ المختبر»"); p.pump(0.3)
    if abs(st() - top2) > 3: raise TrialError(f"رجوع التلفون ما رجّع لنفس المكان: {top2} ← {st()}")
    p.js("history.back(); 1"); p.wait(f"!document.querySelector('{A} #pk-lrn')", 6, "الرجوع من «اقرأ المختبر» ما طلع منها"); p.pump(0.3)
    p.js("(async () => { (await import('/js/pathx.js')).open('tr1', 'learn:cell'); return 1; })()")
    p.wait(f"document.querySelector({json.dumps(IT)})", 8, "«اقرأ المختبر» ما رجعت"); p.pump(0.2)
    if st() > 2: raise TrialError(f"فتح الصفحة من جديد لازم من فوگ: {st()}")
    # 📚 وضع الدراسة
    p.js("(async () => { (await import('/js/pathx.js')).close(); return 1; })()"); p.wait("!document.querySelector('#pxapp')", 6, "الخانة ما انسدت")
    p.js("(async () => { await (await import('/js/studymode.js')).openStudy(); return 1; })()")
    p.wait("document.querySelector('#study #sm-st [data-rd]')", 8, "مسار وضع الدراسة ما طلع")
    S = "document.querySelector('#study #sm-st')"
    h = p.js(f"(() => {{ const s = {S}; s.scrollTop = Math.min(300, s.scrollHeight - s.clientHeight - 10); return s.scrollTop; }})()")
    p.js(f"{S}.querySelector('[data-rd]').click(); 1"); p.wait(f"{S}.querySelector('.sm-rd')", 6, "الطفيلي ما انفتح"); p.pump(0.2)
    if p.js(f"{S}.scrollTop") > 2: raise TrialError("الطفيلي لازم يبدي من فوگ")
    y = p.js(f"(() => {{ const s = {S}; s.scrollTop = Math.min(400, s.scrollHeight - s.clientHeight - 10); return s.scrollTop; }})()")
    if y < 120: raise TrialError(f"صفحة الطفيلي قصيرة على التجربة: {y}")
    for _ in (1, 2):
        p.js("document.querySelector('#study #sm-fl').click(); 1"); p.pump(0.7)
        if abs(p.js(f"{S}.scrollTop") - y) > 3: raise TrialError(f"تبديل ⭐ بنفس الطفيلي رجّع الصفحة لفوگ: {y} ← {p.js(f'{S}.scrollTop')}")
    p.js("document.querySelector('#study #sm-hm').click(); 1"); p.wait(f"{S}.querySelector('[data-rd]')", 6, "🗺️ المسار ما رجّع"); p.pump(0.3)
    if h > 60 and abs(p.js(f"{S}.scrollTop") - h) > 3: raise TrialError(f"🗺️ المسار ما رجّع لنفس المكان: {h} ← {p.js(f'{S}.scrollTop')}")

# 📚 ملف الطلاب التجريبي: __/c/xf/trialxf.bin = PDF صفحتين فارغات مشفّر بهالمفتاح (تجربة بس — مو محتوى)
XF_TRIAL = {"id": "trialxf", "t": "Trial student file", "s": "Trial file", "by": "Trial", "k": "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=", "n": 551, "np": 2, "v": 1, "pg": {"cell": 1, "infl": 2}}


@journey("lock", "🔓 بلا قفل + 📚 ملفات الطلاب (وقسم «من الملف» تحت حالته): خانة بيها crc وcr (قديمة) ← ماكو شاشة اختيار ولا 🔒 ولا «بدّل»، كل المختبرات تنفتح، و«✓ خلصت قراءة» بلا مراجعة إجبارية ← «الملازم» بيها ملف الطلاب و«الملزمة أصح» ← قسم «من الملف» تحت حالته")
def j_lock(B, ctx):
    p = Page(B, ctx); login(p, "student"); seed(p, "qbank/_px_tr4", {**PX_TRIAL, "id": "tr4", "crc": 1, "xf": [XF_TRIAL], "xs": [{"id": "c1", "f": "trialxf", "l": "cell", "q": [["Trial question?", "Trial answer."]], "n": ["Trial note."], "w": ["Trial fix."]}]}); A = "#pxapp"
    px = lambda to="": p.js(f"(async () => {{ (await import('/js/pathx.js')).open('tr4', '{to}'); return 1; }})()")
    px(); p.wait(f"document.querySelector('{A} .pa-tabs')", 12, "الخانة ما انفتحت")
    if p.count(f"{A} .pa-mode") or p.count(f"{A} [data-m]"): raise TrialError("القفل انشال (حسن 27/12): شاشة الاختيار ما لازم تطلع")
    px("study"); p.wait(f"document.querySelector('{A} #pk-labs')", 8, "«ادرس» ما انفتح")
    if p.count(f"{A} [data-go=mode]") or "🔒" in p.text(f"{A} #pk-labs") or "ينفتح بعد مراجعة" in p.text(f"{A} #pk-labs"): raise TrialError("القفل انشال: ولا «بدّل» ولا 🔒 بالمختبرات")
    px("lab:infl"); p.wait(f"document.querySelector('{A} .pa-labh')", 8, "Lab 2 لازم ينفتح مباشرة (بلا قفل)")
    px("mode"); p.wait(f"document.querySelector('{A} .pa-tabs') && !document.querySelector('{A} .pa-mode')", 8, "رابط «mode» القديم لازم يرجع للرئيسية")
    px("learn:cell"); p.wait(f"document.querySelector('{A} #pk-rv')", 8, "«✓ خلصت قراءة» ما طلع")
    if "راجعه" in p.text(f"{A} #pk-rv"): raise TrialError("القفل انشال: «خلصت قراءة» بلا مراجعة إجبارية")
    p.click(f"{A} #pk-rv", "«✓ خلصت قراءة»"); p.wait(f"document.querySelector('{A} #pk-lrnf .px-ok')", 6, "«خلصت قراءة» ما انحفظت")
    if p.count(f"{A} .pk-opts"): raise TrialError("القفل انشال: ما لازم تطلع مراجعة إجبارية بعد القراءة")
    px("hand"); p.wait(f"document.querySelector('{A} [data-xf=trialxf]')", 8, "ملف الطلاب ما طلع بـ«الملازم»")
    if "الملزمة أصح" not in p.js(f"document.querySelector('{A} #pxk').textContent"): raise TrialError("ملف الطلاب لازم وياه «إذا يختلف ويا الملزمة، الملزمة أصح»")
    p.js(f"[...document.querySelectorAll('{A} .pa-h')].find((x) => /ملفات من الطلاب/.test(x.textContent)).scrollIntoView({{block: 'start'}}); 1"); p.pump(0.3); p.shot("lock_hand")
    # 📚 قسم «من الملف» تحت الحالة: منفصل، مسكّر أول، بيه «الملزمة أصح» والتصحيح، وزره يفتح الملف على صفحة المختبر
    px("learn:cell"); p.wait(f"document.querySelector('{A} .pk-it[data-id=c1] .pk-xs')", 8, "قسم «من الملف» ما طلع تحت حالته")
    if p.count(f"{A} .pk-xs") != 1: raise TrialError("قسم «من الملف» لازم بس تحت حالته")
    xs = p.js(f"(() => {{ const d = document.querySelector('{A} .pk-it[data-id=c1] .pk-xs'); const was = d.open; d.querySelector('summary').click(); return {{ was, open: d.open, t: d.textContent, pg: d.querySelector('[data-xf]').dataset.pg }}; }})()")
    if xs["was"] or not xs["open"] or "الملزمة أصح" not in xs["t"] or "Trial answer." not in xs["t"] or "⚠️ Trial fix." not in xs["t"] or xs["pg"] != "1": raise TrialError(f"قسم «من الملف» مو مثل المطلوب: {xs}")
    px("lab:cell"); p.wait(f"document.querySelector('{A} .pa-mini [data-xf=trialxf][data-pg=\"1\"]')", 8, "زر الملف ما طلع بصفحة Lab 1")
    p.click(f"{A} .pa-mini [data-xf=trialxf]", "«Trial file»")
    p.wait("document.querySelector('.rdr canvas') && !document.querySelector('.rdr .rd-fb')", 20, "ملف الطلاب ما انفتح بـ«دفتري» (الفك أو التحميل)")

# 📚 المادة النظرية بوضع الامتحان (📚 الدراسة 22/12 — kind "mcq"، أول مادة: الأدوية نصف السنة): نفس الخانة بأسماء الأقسام وحقول المادة — المحتوى كله مخترع
def th_trial(d1, d2):
    return {"id": "th1", "title": "Trial theory", "v": 1, "kind": "mcq", "ctx": "Trial theory exam", "skm": "trialth", "subj": "Trial", "cr": 1,
            "fld": [["d", "Definition"], ["moa", "MoA"], ["u", "Uses"], ["x", "Key points"], ["tr", "الفخ"]],
            "mast": {"k": "Trial · Theory exam", "h": "Trial امتحان", "e": "النظري", "s": "Trial 80 MCQ · ساعتين"},
            "card": {"i": "💊", "b": "💊 Trial theory exam", "h": "Trial النظري", "w": "Trial 80 MCQ", "t": "Trial خانة النظري", "s": "Trial sub", "et": "Trial theory box", "es": "Trial theory sub"},
            "exam": {"n": 80, "opt": 5, "min": 120, "marks": 20, "neg": 0}, "lc": {"ta": "cell", "tb": "infl", "tc": "hemo"}, "find": ["trial"],
            "plan": [[d1, ["ta"]], [d2, ["tb", "tc"]]],
            "plans": {"pa": {"n": "Trial plan A", "s": "Trial A", "d": [[d1, ["ta"]], [d2, ["tb", "tc"]]]}, "pb": {"n": "Trial plan B", "s": "Trial B", "d": [[d1, ["tb"]], [d2, ["ta", "tc"]]]}},
            "topics": [{"k": "ta", "n": "Trial alpha", "h": 0, "lab": 1, "w": 12, "re": "trial alpha", "ov": "Trial overview alpha.", "ki": [["Trial term", "Trial meaning."]],
                        "sec": [["Trial part", ["a1", "a2", "a3", "a4"]]], "lk": [["a1", "a2"]], "tb": [{"t": "Trial compare", "c": ["Feature", "Trial A", "Trial B"], "r": [["Trial row", "Trial one", "Trial two"]]}]},
                       {"k": "tb", "n": "Trial beta", "h": 0, "lab": 2, "w": 20, "re": "trial beta", "more": "Trial more — the rest comes later", "sq": [{"b": "Trial Book 1st", "r": "Trial ch 1–2", "n": 12, "x": [["1.3", "Trial skip — not in handout"]], "w": [["2.4", "Trial warn — handout says otherwise"]]}]}, {"k": "tc", "n": "Trial gamma", "h": 0, "lab": 3, "w": 8, "re": "trial gamma"}],
            "items": [{"id": f"{k}{n}", "t": t, "n": f"Trial drug {k}{n}", "i": f"Trial clue for {k}{n}.", "d": f"Trial definition {k}{n}.", "moa": f"Trial MoA {k}{n}.",
                       "u": [f"Trial use {k}{n} one", f"Trial use {k}{n} two"], "x": [f"Trial point {k}{n}"], "tr": f"Trial trap {k}{n}.", "pg": f"Trial p{n}"} for k, t in (("a", "ta"), ("b", "tb")) for n in range(1, 5)]}

def fig_pdf():   # 🖼️ ملزمة تجربة: صفحة بيها خلفية تغطيها + صورة شرح + شعار صغير بالزاوية + كلام (القص لازم يطلّع صورة الشرح بس)
    def img(w, h, rgb): return (f"<< /Type /XObject /Subtype /Image /Width {w} /Height {h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Length {w*h*3} >>\nstream\n").encode() + bytes(rgb) * (w * h) + b"\nendstream"
    cs = b"q 960 0 0 540 0 0 cm /Bg Do Q q 300 0 0 200 560 160 cm /Im Do Q q 60 0 0 60 10 470 cm /Lg Do Q BT /F1 24 Tf 40 400 Td (Trial alpha text) Tj ET"
    objs = [b"<< /Type /Catalog /Pages 2 0 R >>", b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
            b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 960 540] /Resources << /XObject << /Bg 5 0 R /Im 6 0 R /Lg 7 0 R >> /Font << /F1 8 0 R >> >> /Contents 4 0 R >>",
            f"<< /Length {len(cs)} >>\nstream\n".encode() + cs + b"\nendstream", img(4, 4, (240, 240, 250)), img(3, 2, (200, 60, 90)), img(2, 2, (20, 90, 200)),
            b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"]
    out, off = bytearray(b"%PDF-1.4\n"), []
    for i, o in enumerate(objs): off.append(len(out)); out += f"{i + 1} 0 obj\n".encode() + o + b"\nendobj\n"
    x = len(out); out += f"xref\n0 {len(objs) + 1}\n0000000000 65535 f \n".encode() + b"".join(f"{o:010d} 00000 n \n".encode() for o in off)
    out += f"trailer\n<< /Size {len(objs) + 1} /Root 1 0 R >>\nstartxref\n{x}\n%%EOF".encode()
    return bytes(out)

@journey("pv", "📄 صفحة الملزمة جنب البطاقة + 🖼️ صور الشرح تحت البطاقة (مقصوصة من الصفحة: بلا الخلفية والشعار) + 📑 حد فاصل بين المحاضرات + ▶️ يوتيوب + 🔎 بكل شريط (حسن 30/12، أصغر تجربة: الأمراض النظري): الزر تحت البطاقة ← رابط يوتيوب بحث بالمصطلح ← الصفحة تنفتح وتنسد ← زر يوتيوب للقسم ← 🔎 يدوّر بالبطاقات والجداول وأسئلة السنوات ← «رجوع» لنفس الشاشة")
def j_pv(B, ctx):
    t0 = datetime.now(BG); d1, d2 = t0.strftime("%Y-%m-%d"), (t0 + timedelta(days=1)).strftime("%Y-%m-%d")
    p = Page(B, ctx); login(p, "student"); A = "#pxapp"
    doc = th_trial(d1, d2); doc["id"] = "pv1"; doc["pv"] = 1
    for it in doc["items"]:
        if it["id"] == "a1": it["pg"] = "Trial alpha 1 · p 1"
        if it["id"] in ("a2", "a3", "a4"): it["pg"] = {"a2": "Trial alpha 2 · p 4", "a3": "Trial alpha 1 · p 2", "a4": "Trial alpha 2 · p 3"}[it["id"]]
    seed(p, "qbank/_px_pv1", doc)
    fb = base64.b64encode(fig_pdf()).decode()   # 🖼️ صور الشرح: ملزمة التجربة بدل درايف (ولا طلب لبرّا)
    p.js(f"(async () => {{ const b = Uint8Array.from(atob('{fb}'), (c) => c.charCodeAt(0)); (await import('/js/pathx.js')).__fig.src(async () => ({{ fid: 'trialfig', bytes: b }})); return 1; }})()")
    p.js("(async () => { (await import('/js/pathx.js')).open('pv1', 'learn:ta'); return 1; })()")
    p.wait(f"document.querySelector('{A} .pk-it[data-id=\"a1\"]') || document.querySelector('{A} [data-p]')", 12, "الخانة ما انفتحت")
    if p.count(f"{A} [data-p]"): p.click(f"{A} [data-p]", "الجدول"); p.pump(0.5); p.js("(async () => { (await import('/js/pathx.js')).open('pv1', 'learn:ta'); return 1; })()")
    p.wait(f"document.querySelector('{A} .pk-it[data-id=\"a1\"] .pk-pgb')", 12, "زر صفحة الملزمة ما طلع تحت البطاقة")
    # 📑 حد فاصل بين المحاضرات: ملزمتين ← عنوانين، وكل بطاقة بملزمتها بترتيب الصفحة
    lx = p.js(f"[...document.querySelectorAll('{A} .pk-lec')].map((s) => s.querySelector('.pk-lech b').textContent + ':' + [...s.querySelectorAll('.pk-it')].map((c) => c.dataset.id).join(','))") or []
    if lx != ["Trial alpha 1:a1,a3", "Trial alpha 2:a4,a2"]: raise TrialError(f"الحد الفاصل بين المحاضرات غلط: {lx}")
    h = p.js(f"(() => {{ const a = document.querySelector('{A} .pk-it[data-id=\"a1\"] .pk-yt'); return a ? a.href + '|' + a.target : ''; }})()") or ""
    if "youtube.com/results?search_query=" not in h or not h.endswith("|_blank"): raise TrialError(f"رابط يوتيوب تحت البطاقة غلط: {h[:80]}")
    # 🖼️ صور الشرح تحت البطاقة: الخلفية والشعار ينشالون، وتبقى صورة الشرح بس (مقصوصة بحجمها) ← دوسة = تكبر
    p.js(f"document.querySelector('{A} .pk-it[data-id=\"a1\"]').scrollIntoView({{block: 'center'}}); 1")
    p.wait(f"(() => {{ const i = document.querySelectorAll('{A} .pk-it[data-id=\"a1\"] .pk-fg:not([hidden]) .pk-fgi img'); return i.length && [...i].every((x) => x.naturalWidth > 0); }})()", 15, "صور الشرح ما طلعت تحت البطاقة")
    fg = p.js(f"(() => {{ const i = [...document.querySelectorAll('{A} .pk-it[data-id=\"a1\"] .pk-fgi img')]; return i.map((x) => Math.round(x.naturalWidth / x.naturalHeight * 10)); }})()") or []
    if fg != [15]: raise TrialError(f"القص غلط — لازم صورة الشرح بس (300×200): {fg}")
    if "صفحة 1" not in p.text(f"{A} .pk-it[data-id=\"a1\"] .pk-fgc"): raise TrialError("سطر «من الملزمة · صفحة» ما طلع تحت الصور")
    p.click(f"{A} .pk-it[data-id=\"a1\"] .pk-fgi", "🖼️ كبّر"); p.wait("document.querySelector('.pk-fgz img')", 4, "الصورة ما كبرت"); p.js("document.querySelector('.pk-fgz').click(); 1")
    p.js(f"document.querySelector('{A} .pk-it[data-id=\"a1\"] .pk-pg').scrollIntoView({{block: 'center'}}); 1"); p.pump(0.3); p.shot("pv_card")
    p.click(f"{A} .pk-it[data-id=\"a1\"] .pk-pgb", "📄 الصفحة"); p.wait(f"document.querySelector('{A} .pk-it[data-id=\"a1\"] .pk-pv')", 6, "مكان الصفحة ما انفتح")
    p.wait(f"!/دا أجيب/.test(document.querySelector('{A} .pk-pv').textContent)", 8, "الصفحة بقت «دا أجيب» (ولا رسالة)")
    p.click(f"{A} .pk-it[data-id=\"a1\"] .pk-pgb", "📄 مرة ثانية"); p.pump(0.2)
    if p.count(f"{A} .pk-pv"): raise TrialError("دوسة ثانية ما سدّت الصفحة")
    # ▶️ للقسم كله بصفحة القسم
    p.js("(async () => { (await import('/js/pathx.js')).open('pv1', 'lab:ta'); return 1; })()")
    p.wait(f"document.querySelector('{A} .pa-mini .pk-yt')", 8, "زر «شروحات يوتيوب» ما طلع بصفحة القسم")
    # 🔎 بكل شريط: يدوّر بالمادة (البطاقات + الجداول) و«رجوع» يرجّع لنفس الصفحة
    p.click(f"{A} .pa-sr", "🔎"); p.wait("document.querySelector('#pk-q')", 6, "🔎 ما فتح البحث")
    p.js("(() => { const i = document.querySelector('#pk-q'); i.value = 'Trial row'; i.dispatchEvent(new Event('input')); return 1; })()")
    p.wait(f"[...document.querySelectorAll('{A} .pa-h')].some((h) => h.textContent.includes('بالجداول'))", 6, "البحث ما لگه الجدول"); p.shot("pv_find")
    p.click(f"{A} .stn-back", "رجوع"); p.wait(f"document.querySelector('{A} .px-lh')", 6, "«رجوع» من البحث ما رجّع لصفحة القسم")
    p.errors("صفحة الملزمة")

@journey("pxth", "📚 المادة النظرية بوضع الامتحان (kind mcq): بطاقة الرئيسية باسم الخانة ← 🗓️ «شلون تريد تدرس؟» أول فتحة (جدولين + «أرتّب بنفسي»، ما تنعبر بلا اختيار) ← الخانة بأسماء الأقسام (ولا «Lab N» ولا «مختبر») والجاهزية بوزن البلو برنت ← «اليوم» من خطة المحتوى ← قسم بعده ما نزل = «🕓 ينزل قبل يومه» (ما ينفتح) ← اقرأ القسم: حقول المادة (القائمة نقاط) بلا الوصف ← «راجع» يفتح القسم اللي بعده ← «اختبر» بلا Short essay (MCQ 🕓) ← «امتحن»: التجريبي 🕓 والبلو برنت ← تبديل الجدول و«أرتّب بنفسي» ← قسم نازل نصّه (more) = ملاحظة مكان «خلصت قراءة»")
def j_pxth(B, ctx):
    t0 = datetime.now(BG); d1, d2, d5 = (t0.strftime("%Y-%m-%d"), (t0 + timedelta(days=1)).strftime("%Y-%m-%d"), (t0 + timedelta(days=5)).strftime("%Y-%m-%d"))
    X = {"title": "Trial exams", "note": "", "exams": [{"week": 1, "title": "Trial Theory Exam", "start": d5, "end": d5, "all": True, "s": 9, "e": 11}]}
    p = Page(B, ctx); B.cdp.call("Page.addScriptToEvaluateOnNewDocument", {"source": FETCH_EXAMS_JS % json.dumps(X, ensure_ascii=False)}, p.sid)
    login(p, "student"); seed(p, "qbank/_px_th1", th_trial(d1, d2)); A = "#pxapp"
    sc = {"scopes": {f"{d5}|Trial Theory Exam": {"secs": [], "note": "", "px": "th1"}}}
    seed(p, "site/examScope", sc); p.js(f"(async () => {{ (await import('/js/state.js')).cSet('doc.site_examScope', {json.dumps(sc)}); return 1; }})()")
    p.click('[data-tab="info"]'); view_ready(p, "دراستي"); p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية")
    p.wait("document.querySelector('#pxcard .pk-card') && document.querySelectorAll('#pxcard .pk-cl i').length === 3", 12, "بطاقة الخانة النظرية ما طلعت بالرئيسية (بالأقسام الثلاثة)")
    if "Trial theory exam" not in p.text("#pxcard .px-badge") or "الأمراض" in p.text("#pxcard"): raise TrialError("بطاقة الرئيسية مو باسم الخانة من المحتوى")
    p.click("#pxcard .pk-card", "بطاقة الخانة"); p.wait(f"document.querySelectorAll('{A} [data-p]').length === 3", 12, "«شلون تريد تدرس؟» ما طلعت أول فتحة (جدولين + أرتّب بنفسي)")
    if p.js(f"!document.querySelector('{A}').classList.contains('focus')"): raise TrialError("شاشة اختيار الجدول طلعت ويّا التبويبات (لازم ما تنعبر بلا اختيار)")
    p.shot("th_pick"); p.click(f'{A} [data-p="pa"]', "«Trial plan A»"); p.wait(f"document.querySelector('{A} .pa-mast .pa-kick')", 12, "الخانة ما انفتحت بعد الاختيار")
    def plain_ok(where):   # ولا «Lab N» ولا «مختبر» بالخانة النظرية
        t = p.text(A) or ""
        if re.search(r"\bLab \d", t) or "مختبر" in t: raise TrialError(f"{where}: بقت «Lab N» أو «مختبر» بالنظري")
    if p.js(f"document.querySelector('{A} .pa-mast .pa-kick').textContent") != "Trial · Theory exam": raise TrialError("عنوان الرئيسية مو من المحتوى (mast)")
    if "شنو هذا؟" not in p.text(f"{A} .pa-figs") or "Short essay" in p.text(A): raise TrialError("أرقام الجاهزية مو بشكل النظري")
    if "Trial alpha" not in p.text(f"{A} .pa-tl"): raise TrialError("«اليوم» ما طلع من خطة المحتوى")
    plain_ok("الرئيسية"); p.no_scroll("رئيسية الخانة النظرية"); p.shot("th_home")
    if p.js(f"!!document.querySelector('{A} [data-go=\"anat\"]')"): raise TrialError("«رادار الامتحان» طلع بمادة ما إلها تحليل (an)")
    p.click(f'{A} [data-pt="study"]', "تبويب «ادرس»"); p.wait(f"document.querySelectorAll('{A} #pk-labs .pa-lab').length === 3", 8, "أقسام «ادرس» ما طلعت")
    st = p.js(f"[...document.querySelectorAll('{A} #pk-labs .pa-lab')].map((b) => b.textContent.includes('🔒') ? 'lock' : b.textContent.includes('🕓') ? 'soon' : 'open')")
    if st != ["open", "open", "soon"]: raise TrialError(f"حالة الأقسام غلط (مفتوح · مفتوح بلا قفل · ينزل): {st}")
    plain_ok("ادرس"); p.shot("th_study")
    if p.js(f"new Set([...document.querySelectorAll('{A} #pk-labs .pa-lab .pa-no')].map((e) => getComputedStyle(e).color)).size") != 3: raise TrialError("أقسام النظري لازم كل وحدة بلونها (lc من المحتوى، وإلا حسب الترتيب)")
    p.click(f'{A} #pk-labs [data-go="lab:tc"]', "القسم اللي بعده ما نزل")
    p.wait("(document.querySelector('#toast') || {}).innerText && document.querySelector('#toast').innerText.includes('ينزل قبل يومه')", 6, "«🕓 ينزل قبل يومه» ما طلع")
    if p.js(f"!!document.querySelector('{A} .pa-labh')"): raise TrialError("قسم بعده ما نزل انفتح")
    p.click(f'{A} #pk-labs [data-go="lab:ta"]', "Trial alpha"); p.wait(f"document.querySelector('{A} .pa-labh')", 8, "صفحة القسم ما انفتحت")
    p.click(f'{A} [data-go="learn:ta"]', "«اقرأ القسم»"); p.wait(f"document.querySelector('{A} #pk-lrn .pk-it')", 8, "البطاقات ما طلعت")
    if p.js(f"document.querySelectorAll('{A} #pk-lrn .pk-it').length") != 4: raise TrialError("عدد البطاقات غلط")
    if not p.js(f"document.querySelectorAll('{A} #pk-lrn .pk-it:first-of-type [data-f=u] .pk-ul li').length === 2 && !!document.querySelector('{A} #pk-lrn [data-f=moa]') && !!document.querySelector('{A} #pk-lrn .pk-pg')"):
        raise TrialError("حقول المادة (القائمة نقاط، MoA، الصفحة) ما طلعت")
    if p.js(f"!!document.querySelector('{A} #pk-lrn .pk-it .pk-img')"): raise TrialError("الوصف (سؤال «شنو هذا؟») بان بالقراءة")
    if "Trial theory exam" not in (p.js(f"(document.querySelector('{A} #pk-lrn .pk-it') || {{}}).dataset.eliCtx || ''") or ""): raise TrialError("🧒 مو بسياق المادة (ctx)")
    plain_ok("اقرأ القسم"); p.shot("th_learn")
    if "راجعه" in p.text(f"{A} #pk-rv"): raise TrialError("القفل انشال: «خلصت قراءة» بلا مراجعة إجبارية")
    p.click(f"{A} #pk-rv", "«✓ خلصت قراءة»"); p.wait(f"document.querySelector('{A} #pk-lrnf .px-ok')", 6, "«خلصت قراءة» ما انحفظت")
    if p.count(f"{A} .pk-opt"): raise TrialError("القفل انشال: ما لازم تطلع مراجعة إجبارية بعد القراءة")
    p.js("(async () => { (await import('/js/pathx.js')).open('th1', 'test'); return 1; })()"); p.wait(f"document.querySelector('{A} .pa-feat')", 8, "«اختبر» ما طلع")
    if "ابدي جولة" not in p.text(f"{A} .pa-feat") or "Short essay" in p.text(A) or "تنزل بعد" not in p.text(A): raise TrialError("«اختبر» مو بشكل النظري (زر «ابدي جولة» وحده + MCQ بعدها)")
    p.shot("th_test")
    # 🎯 «اختبرني» (حسن 30/12: تبسيط): جولة وحدة — تختار القسم ونوع الأسئلة
    p.click(f"{A} #pk-tkgo", "«ابدي جولة»"); p.wait(f"document.querySelector('{A} [data-tk]')", 8, "«اختبرني» ما انفتحت")
    if p.count(f"{A} [data-tk]") != 4 or not p.js(f"!!document.querySelector('{A} [data-go=\"spot\"]') && !!document.querySelector('{A} [data-go=\"cards\"]')"): raise TrialError("«اختبرني»: لازم الكل + 3 أقسام، وشنو هذا؟ وبطاقات")
    p.click(f'{A} [data-tk="ta"]', "قسم Trial alpha"); p.wait(f"document.querySelector('{A} [data-go=\"spot:ta\"]')", 6, "«اختبرني» ما تحوّلت للقسم")
    p.js("(async () => { (await import('/js/pathx.js')).open('th1', 'test'); return 1; })()"); p.wait(f"document.querySelector('{A} .pa-feat')", 8, "«اختبر» ما رجع")
    p.click(f'{A} [data-pt="exam"]', "تبويب «امتحن»"); p.wait(f"document.querySelector('{A} .pa-cta')", 8, "«امتحن» ما طلع")
    if not p.js(f"document.querySelector('{A} .pa-cta').disabled"): raise TrialError("التجريبي انفتح قبل أسئلة MCQ")
    p.click(f'{A} [data-go="info:fmt"]', "«تفاصيل الامتحان»"); p.wait(f"document.querySelector('{A} #pk-bp')", 8, "البلو برنت ما طلع")
    bp = p.js(f"[...document.querySelectorAll('{A} #pk-bp .pa-row b')].map((b) => b.textContent)")
    if len(bp) != 3 or "Trial beta" not in bp[0]: raise TrialError(f"البلو برنت مو مرتب بالوزن: {bp}")
    plain_ok("تفاصيل الامتحان"); p.shot("th_info")
    # 🗓️ تبديل الجدول: B يقدّم Trial beta · «أرتّب بنفسي» = الترتيب على الأيام اللي اختارها
    p.js("(async () => { (await import('/js/pathx.js')).open('th1', 'study'); return 1; })()"); p.wait(f"document.querySelector('{A} [data-go=\"pick\"]')", 8, "سطر «بدّل» الجدول ما طلع بـ«ادرس»")
    p.click(f'{A} [data-go="pick"]', "«بدّل»"); p.click(f'{A} [data-p="pb"]', "«Trial plan B»")
    p.wait(f"document.querySelectorAll('{A} #pk-labs .pa-lab').length === 3", 8, "«ادرس» ما رجعت بعد التبديل")
    st = p.js(f"[...document.querySelectorAll('{A} #pk-labs .pa-lab')].map((b) => (b.querySelector('b') || {{}}).textContent + (b.textContent.includes('🔒') ? ' 🔒' : ''))")
    if st[:2] != ["Trial beta", "Trial alpha"]: raise TrialError(f"الترتيب ما مشى على الجدول B (أو طلع 🔒): {st}")
    p.click(f'{A} [data-go="pick"]', "«بدّل»"); p.click(f'{A} [data-p="me"]', "«أرتّب بنفسي»"); p.wait(f"document.querySelectorAll('{A} select[data-k]').length === 3", 6, "أيام «أرتّب بنفسي» ما طلعت")
    p.js(f"""(() => {{ const S = (k, i) => {{ const s = document.querySelector('{A} select[data-k="' + k + '"]'); s.selectedIndex = i; }}; S('tc', 1); S('ta', 2); S('tb', 3); return 1; }})()""")
    p.shot("th_me"); p.click(f"{A} #pa-mesv", "«احفظ خطتي»")
    p.wait(f"document.querySelectorAll('{A} #pk-labs .pa-lab').length === 3", 8, "«ادرس» ما رجعت بعد «احفظ خطتي»")
    st = p.js(f"[...document.querySelectorAll('{A} #pk-labs .pa-lab b')].map((b) => b.textContent)")
    if st != ["Trial gamma", "Trial alpha", "Trial beta"]: raise TrialError(f"«أرتّب بنفسي» ما مشى على الأيام: {st}")
    # 🕓 قسم نازل نصّه (t.more): الملاحظة مكان «✓ خلصت قراءة» — المراجعة بعد ما يكمل
    p.click(f'{A} #pk-labs [data-go="lab:tb"]', "Trial beta"); p.wait(f"document.querySelector('{A} .pa-labh')", 8, "صفحة Trial beta ما انفتحت")
    # 📚 «حل من المصادر» (t.sq): سطر بصفحة القسم ← صفحة الأرقام (حل · عوف · انتبه) — بلا نص كتاب
    p.click(f'{A} #pk-tk', "«اختبرني» بصفحة القسم"); p.click(f'{A} [data-go="sq:tb"]', "«حل من المصادر»"); p.wait(f"document.querySelector('{A} .pk-sq')", 8, "صفحة «حل من المصادر» ما انفتحت")
    sq = p.text(f"{A} .pk-sq")
    if not all(w in sq for w in ("Trial Book 1st", "Trial ch 1–2", "1.3", "Trial skip", "2.4", "Trial warn")): raise TrialError(f"«حل من المصادر» ناقصة: {sq[:160]}")
    p.shot("th_sq"); p.js(f"document.querySelector('{A} .stn-back').click(); 1"); p.wait(f"document.querySelector('{A} [data-go=\"sq:tb\"]')", 8, "الرجوع من «حل من المصادر» ما رجّع لـ«اختبرني»")
    p.js(f"document.querySelector('{A} .stn-back').click(); 1"); p.wait(f"document.querySelector('{A} [data-go=\"learn:tb\"]')", 8, "الرجوع من «اختبرني» ما رجّع لصفحة القسم")
    p.click(f'{A} [data-go="learn:tb"]', "«اقرأ القسم» Trial beta"); p.wait(f"document.querySelector('{A} #pk-lrnf .pk-more')", 8, "ملاحظة القسم النازل نصّه (more) ما طلعت")
    if "Trial more" not in p.text(f"{A} #pk-lrnf") or p.js(f"!!document.querySelector('{A} #pk-rv')"): raise TrialError("قسم نازل نصّه: «✓ خلصت قراءة» طلع قبل ما يكمل")
    p.js("(async () => { (await import('/js/pathx.js')).close(); return 1; })()"); p.wait("!document.querySelector('#pxapp')", 6, "الخانة ما انسدت")
    # 🔒 card.op (حسن 29/12): قبل وقتها الطالب يشوف القفل ونصّه بس، ونص البطاقة برّا = نص القفل
    DL = th_trial(d1, d2); DL["card"] = {**DL["card"], "op": (t0 + timedelta(days=2)).isoformat(), "ol": "Trial تنفتح بعد امتحان قبله"}; DL["id"] = "th2"
    seed(p, "qbank/_px_th2", DL)
    p.js("(async () => { (await import('/js/pathx.js')).open('th2'); return 1; })()"); p.wait(f"document.querySelector('{A} .pa-lock') || document.querySelector('{A} .pa-mast')", 10, "الخانة ما انفتحت (القفل)")
    if not p.js(f"!!document.querySelector('{A} .pa-lock') && document.querySelector('{A} .pa-lock').textContent.includes('Trial تنفتح بعد امتحان قبله')"): raise TrialError("الخانة المقفولة (card.op) انفتحت للطالب أو بلا نص القفل")
    if "Trial تنفتح بعد امتحان قبله" not in (p.js("(async () => (await (await import('/js/pathx.js')).cardOf('th2')).es)()") or ""): raise TrialError("نص البطاقة برّا ما صار نص القفل")
    p.js(f"(() => {{ const b = document.querySelector('{A} [data-pt=\"study\"]'); if (b) b.click(); return 1; }})()"); p.pump(0.5)
    if not p.js(f"!!document.querySelector('{A} .pa-lock')"): raise TrialError("تبويب «ادرس» فتح الخانة المقفولة")
    p.pump(0.8); p.shot("th_lock"); p.js("(async () => { (await import('/js/pathx.js')).close(); return 1; })()")
    p.errors("المادة النظرية")

@journey("pxmq", "✍️ MCQ بشكل الامتحان (النظري): «اختبر» ← «MCQ بشكل الامتحان» ← 🔁 «الأكثر تكراراً» ← حسب القسم (تدريب: الجواب والشرح بعد كل سؤال، الغلط بدفتر أغلاطي) ← حسب الملف ← «اللي غلطت بيها» ← صفحة القسم: «MCQ القسم» ← «امتحن»: التجريبي (الوقت، بلا أجوبة لحد التسليم، النتيجة بكل قسم والفاتتك) ← «كمّل» بعد الطلعة")
def j_pxmq(B, ctx):
    t0 = datetime.now(BG); d1, d2, d5 = (t0.strftime("%Y-%m-%d"), (t0 + timedelta(days=1)).strftime("%Y-%m-%d"), (t0 + timedelta(days=5)).strftime("%Y-%m-%d"))
    X = {"title": "Trial exams", "note": "", "exams": [{"week": 1, "title": "Trial Theory Exam", "start": d5, "end": d5, "all": True, "s": 9, "e": 11}]}
    p = Page(B, ctx); B.cdp.call("Page.addScriptToEvaluateOnNewDocument", {"source": FETCH_EXAMS_JS % json.dumps(X, ensure_ascii=False)}, p.sid)
    login(p, "student"); D0 = th_trial(d1, d2); A = "#pxapp"
    D0["mcq"] = [{"id": f"m{k}{n}", "t": t, "q": f"Trial MCQ {k}{n}?", "o": [f"Trial right {k}{n}", f"Trial wrong {k}{n}", "Trial other"], "a": 0, "src": "ty" if n % 2 else "tz", "n": str(n),
                  **({"x": f"Trial why {k}{n}"} if n == 1 else {}), **({"nt": [f"Trial note {k}{n}"]} if n == 2 else {}), **({"h": 3} if (k, n) == ("b", 2) else {})} for k, t in (("a", "ta"), ("b", "tb")) for n in range(1, 4)]
    D0["mps"] = {"ty": {"n": "Trial file Y", "d": "Trial Y"}, "tz": {"n": "Trial file Z", "ai": 1}}   # ✨ ai: أسئلة كتبها الذكاء الاصطناعي ← data-ai
    seed(p, "qbank/_px_th1", D0)
    p.js("(async () => { (await import('/js/pathx.js')).open('th1'); return 1; })()"); p.wait(f"document.querySelector('{A} [data-p=\"pa\"]')", 12, "«شلون تريد تدرس؟» ما طلعت")
    p.click(f'{A} [data-p="pa"]', "«Trial plan A»"); p.wait(f"document.querySelector('{A} .pa-mast')", 12, "الخانة ما انفتحت بعد الاختيار")
    p.js("(async () => { (await import('/js/pathx.js')).open('th1', 'tk'); return 1; })()")
    p.wait(f"document.querySelector('{A} [data-go=\"mcq\"]')", 12, "سطر «MCQ بشكل الامتحان» ما طلع بـ«اختبر»")
    p.click(f'{A} [data-go="mcq"]', "«MCQ بشكل الامتحان»"); p.wait(f"document.querySelector('{A} [data-go=\"mcq:ta\"]') && document.querySelector('{A} [data-go=\"mcqs:ty\"]')", 8, "صفحة MCQ ناقصة (حسب القسم/الملف)")
    p.shot("mq_home"); p.click(f'{A} [data-go="mcq:ta"]', "MCQ Trial alpha"); p.wait(f"document.querySelector('{A} .px-mq .qz-o')", 8, "جلسة MCQ ما انفتحت")
    for _ in range(3):
        q = p.text(f"{A} .qz-q"); n = q.strip().rstrip("?").split()[-1]
        # 🌐 قبل الجواب (حسن 30/12 — DECODE): ترجمة السؤال والخيارات بس — 🧒 و🎯 و🧈 ما يطلعون حتى ما يلمّحون للجواب
        p.wait(f"document.querySelector('{A} .qz-qs .trl-go')", 6, "🌐 ترجمة السؤال ما طلعت قبل الجواب")
        if p.js(f"[...document.querySelectorAll('{A} .qz-qs :is(.eli-go,.pt-go,.zb-go)')].some((b) => b.offsetParent)"): raise TrialError("قبل الجواب طلع 🧒 أو 🎯 — يلمّح للجواب")
        if "Trial right" not in (p.js(f"document.querySelector('{A} .qz-qs').dataset.eliText") or "") or "Correct" in (p.js(f"document.querySelector('{A} .qz-qs').dataset.eliText") or ""): raise TrialError("نص الترجمة قبل الجواب لازم السؤال والخيارات بس")
        p.js(f"[...document.querySelectorAll('{A} .qz-o')].find((b) => b.textContent.includes('Trial wrong')).click(); 1")
        p.wait(f"document.querySelector('{A} .qz-x')", 6, "الجواب ما بيّن بعد الاختيار (تدريب)")
        if "Trial right" not in p.text(f"{A} .qz-x") or not p.js(f"!!document.querySelector('{A} .qz-o.ok') && !!document.querySelector('{A} .qz-o.bad')"): raise TrialError("التدريب ما بيّن الصح والغلط")
        if n.endswith("1") and "Trial why" not in p.text(f"{A} .qz-x"): raise TrialError("شرح السؤال (x) ما طلع")
        if n.endswith("2") and "Trial note" not in p.text(f"{A} .px-mq"): raise TrialError("ملاحظة الملزمة (nt) ما طلعت")
        if not p.js(f"!!document.querySelector('{A} .qz-x[data-eli]')"): raise TrialError("🧒 ما إله مكان على شرح السؤال")
        p.js(f"(document.querySelector('{A} #mq-n') || document.querySelector('{A} #mq-f')).click(); 1"); p.pump(0.3)
    p.wait(f"document.querySelector('{A} .qz-end')", 6, "نهاية الجولة ما طلعت")
    if "0/3" not in p.text(f"{A} .qz-end"): raise TrialError(f"النتيجة غلط: {p.text(A + ' .qz-end')[:80]}")
    mb = p.js("(async () => (await import('/js/mistakes.js')).counts('trialth').all || 0)()")
    if not mb: raise TrialError("الغلط ما انضاف لدفتر أغلاطي")
    p.js(f"document.querySelector('{A} .stn-back').click(); 1"); p.wait(f"document.querySelector('{A} [data-go=\"mcqw\"]')", 8, "«اللي غلطت بيها» ما طلعت بعد الغلط")
    # 🔁 «الأكثر تكراراً»: السؤال اللي بيه h بس، وشارته «إجت بـ3 ملفات»
    p.click(f'{A} [data-go="mcqh"]', "«الأكثر تكراراً»"); p.wait(f"document.querySelector('{A} .px-mq .qz-q')", 8, "جولة «الأكثر تكراراً» ما انفتحت")
    if "Trial MCQ b2" not in p.text(f"{A} .qz-q") or "3" not in p.text(f"{A} .qz-src .stn-tag.rep") or p.js(f"!!document.querySelector('{A} #mq-n')"): raise TrialError("«الأكثر تكراراً» مو بس السؤال المكرر، أو شارة 🔁 ناقصة")
    p.js(f"document.querySelector('{A} .stn-back').click(); 1"); p.wait(f"document.querySelector('{A} [data-go=\"mcqs:tz\"]')", 8, "الرجوع من «الأكثر تكراراً» ما رجّع لصفحة MCQ")
    p.click(f'{A} [data-go="mcqs:tz"]', "Trial file Z"); p.wait(f"document.querySelector('{A} .px-mq .qz-src')", 8, "جلسة الملف ما انفتحت")
    if "Trial file Z" not in p.text(f"{A} .qz-src"): raise TrialError("اسم الملف ما طلع بالسؤال")
    p.js(f"document.querySelector('{A} .qz-o').click(); 1"); p.wait(f"document.querySelector('{A} .qz-x')", 6, "جواب سؤال الملف ما بيّن")
    if not p.js(f"!!document.querySelector('{A} .qz-x[data-ai]')"): raise TrialError("أسئلة الذكاء الاصطناعي (mps.ai) ما عليها «✨ ذكاء اصطناعي»")
    p.js("(async () => { (await import('/js/pathx.js')).open('th1', 'tk:ta'); return 1; })()"); p.wait(f"document.querySelector('{A} [data-go=\"mcq:ta\"]')", 8, "«MCQ» ما طلع بـ«اختبرني» القسم")
    # 🏛️ التجريبي: بلا أجوبة لحد التسليم، الوقت، النتيجة بكل قسم
    p.js("(async () => { (await import('/js/pathx.js')).open('th1', 'exam'); return 1; })()"); p.wait(f"document.querySelector('{A} .pa-cta[data-go=\"mock\"]')", 8, "زر التجريبي ما انفتح بـ«امتحن»")
    p.click(f'{A} .pa-cta[data-go="mock"]', "«امتحان تجريبي»"); p.wait(f"document.querySelector('{A} .stn-bar .pxm-t') && document.querySelector('{A} .px-mq .qz-o')", 8, "التجريبي ما انفتح بالوقت")
    nq = int(p.text(f"{A} .qz-src").split("/")[1].split()[0])
    if nq != 6: raise TrialError(f"التجريبي ما أخذ كل الأسئلة المتوفرة: {nq}")
    p.js(f"document.querySelector('{A} .qz-o').click(); 1"); p.pump(0.3)
    if p.js(f"!!document.querySelector('{A} .qz-x') || !!document.querySelector('{A} .qz-o.ok')"): raise TrialError("التجريبي كشف الجواب قبل التسليم")
    p.js("(async () => { (await import('/js/pathx.js')).open('th1', 'exam'); return 1; })()"); p.wait(f"document.querySelector('{A} .pa-cta[data-go=\"mock\"]')", 8, "«امتحن» ما رجعت")
    if "كمّل" not in p.text(f"{A} .pa-cta"): raise TrialError("بعد الطلعة من التجريبي ما طلع «كمّل»")
    p.click(f'{A} .pa-cta[data-go="mock"]', "«كمّل»"); p.wait(f"document.querySelector('{A} .qz-o.sel')", 8, "«كمّل» ما رجّع الجواب المحفوظ")
    for _ in range(nq - 1):
        p.js(f"document.querySelector('{A} #mq-n').click(); 1"); p.pump(0.2)
    p.js(f"document.querySelector('{A} #mq-f').click(); 1"); p.pump(0.2); p.js(f"document.querySelector('{A} #mq-f') && document.querySelector('{A} #mq-f').click(); 1")
    p.wait(f"document.querySelector('{A} .qz-end')", 6, "تسليم التجريبي ما طلّع النتيجة"); p.shot("mq_mock_end")
    if p.js(f"document.querySelectorAll('{A} .px-mq .pa-row').length") < 2: raise TrialError("نتيجة التجريبي ما بيها كل قسم")
    p.js("(async () => { (await import('/js/pathx.js')).close(); return 1; })()"); p.wait("!document.querySelector('#pxapp')", 6, "الخانة ما انسدت")
    p.errors("MCQ النظري")

@journey("cases", "🩺 «الكيسات» (حسن 31/12): «اختبر» ← سطر الكيسات ← صفحتها: حسب القسم ← القسم: 🔁 كيسات السنوات + كيساتنا ← الكيس: القصة فوق السؤال، والجواب والشرح وسطر الملزمة بعد الاختيار، والغلط بدفتر أغلاطي بقصته")
def j_cases(B, ctx):
    t0 = datetime.now(BG); d1, d2 = t0.strftime("%Y-%m-%d"), (t0 + timedelta(days=1)).strftime("%Y-%m-%d")
    p = Page(B, ctx); login(p, "student"); D0 = th_trial(d1, d2); A = "#pxapp"
    D0["mcq"] = [{"id": "m1", "t": "ta", "q": "A trial patient has trial signs. Trial diagnosis?", "o": ["Trial past right", "Trial past wrong", "Trial other"], "a": 0, "src": "ty", "n": "1"}]
    D0["mps"] = {"ty": {"n": "Trial file Y"}}
    D0["cs"] = {"p": {"ta": ["m1"]}, "L": [{"id": "ta1", "t": "ta", "s": "Trial story: a trial patient with trial findings.", "q": [
        {"id": "cta1a", "q": "Trial case question one?", "o": ["Trial case right", "Trial case wrong", "Trial case other"], "a": 0, "x": 'Handout: "Trial handout line"', "nt": ["🧠 ليش؟ Trial why"]},
        {"id": "cta1b", "q": "Trial case question two?", "o": ["Trial two wrong", "Trial two right"], "a": 1}]}]}
    seed(p, "qbank/_px_th1", D0)
    p.js("(async () => { (await import('/js/pathx.js')).open('th1'); return 1; })()"); p.wait(f"document.querySelector('{A} [data-p=\"pa\"]')", 12, "«شلون تريد تدرس؟» ما طلعت")
    p.click(f'{A} [data-p="pa"]', "«Trial plan A»"); p.wait(f"document.querySelector('{A} .pa-mast')", 12, "الخانة ما انفتحت")
    p.js("(async () => { (await import('/js/pathx.js')).open('th1', 'tk'); return 1; })()")
    p.wait(f"document.querySelector('{A} [data-go=\"cs\"]')", 12, "سطر «🩺 الكيسات» ما طلع بـ«اختبر»")
    p.click(f'{A} [data-go="cs"]', "«الكيسات»"); p.wait(f"document.querySelector('{A} [data-cs=\"ta\"]')", 8, "صفحة الكيسات ما بيها الأقسام")
    if "مو أسئلة سنوات" not in p.text(A) or "راح تجي" in p.text(A): raise TrialError("صفحة الكيسات لازم تكتب «مو أسئلة سنوات» وبلا «راح تجي»")
    p.shot("cs_home"); p.click(f'{A} .pa-row[data-cs="ta"]', "قسم Trial alpha")
    p.wait(f"document.querySelector('{A} [data-go=\"csr:ta.p\"]') && document.querySelector('{A} [data-go=\"csr:ta.1\"]')", 8, "القسم ما بيه «كيسات السنوات» و«كيس 1»")
    p.shot("cs_sec"); p.click(f'{A} [data-go="csr:ta.1"]', "كيس 1"); p.wait(f"document.querySelector('{A} .px-mq .pk-cs')", 8, "القصة ما طلعت فوق السؤال")
    if "Trial story" not in p.text(f"{A} .pk-cs") or p.js(f"!!document.querySelector('{A} .qz-x')"): raise TrialError("القصة أو الجواب قبل الاختيار غلط")
    p.js(f"[...document.querySelectorAll('{A} .qz-o')].find((b) => b.textContent.includes('Trial case wrong')).click(); 1")
    p.wait(f"document.querySelector('{A} .qz-x')", 6, "الجواب ما بيّن بعد الاختيار")
    if "Trial handout line" not in p.text(f"{A} .qz-x") or "Trial why" not in p.text(f"{A} .px-mq") or "Trial story" not in p.text(f"{A} .pk-cs"): raise TrialError("بعد الجواب: سطر الملزمة أو الشرح أو القصة ناقص")
    p.shot("cs_q")
    if not p.js("(async () => { const m = await import('/js/mistakes.js').catch(() => null); if (!m) return true; const L = (m.list ? await m.list() : []) || []; return !L.length || L.some((x) => String(x.q || '').includes('Trial story')); })()"): raise TrialError("الغلط بدفتر أغلاطي بلا قصته")
    p.click(f"{A} #mq-n", "التالي"); p.wait(f"document.querySelector('{A} .pk-cs') && document.querySelector('{A} .qz-q').textContent.includes('two')", 6, "السؤال الثاني ما بيه القصة")


@journey("radar", "📡 «رادار الامتحان» (النظري، أصغر تجربة: الأدوية): صف بالرئيسية و«ادرس» وصفحة القسم ← التقرير (الأولى مفتوحة + «جرّب أمثلتها») ← خريطة الحرارة (نقطة لكل امتحان، «ماكو دليل») ← صفحة المحاضرة: الخلاصة حرفياً من البطاقة (سطر تبدّل ما يطلع) ويا 🔁/🎯 وسببها، «خبّي الأسطر» ← زوايا السؤال (الخلية تفتح أسطر حقلها وأسئلتها و«حلّها») ← شلون انسألت (الجواب مغبّش) ← جولة المحاضرة (السنوات أول) ← المرشحات وجولتها ← رادار القسم ← القسم المقفول 🔒 (مثل الزبدة: مرشحاته وجولته ما تطلع) ← 360px بلا خروج عن الشاشة")
def j_radar(B, ctx):
    t0 = datetime.now(BG); d1, d2, d5 = (t0.strftime("%Y-%m-%d"), (t0 + timedelta(days=1)).strftime("%Y-%m-%d"), (t0 + timedelta(days=5)).strftime("%Y-%m-%d"))
    X = {"title": "Trial exams", "note": "", "exams": [{"week": 1, "title": "Trial Theory Exam", "start": d5, "end": d5, "all": True, "s": 9, "e": 11}]}
    p = Page(B, ctx); B.cdp.call("Page.addScriptToEvaluateOnNewDocument", {"source": FETCH_EXAMS_JS % json.dumps(X, ensure_ascii=False)}, p.sid)
    login(p, "student"); D0 = th_trial(d1, d2); A = "#pxapp"
    D0["mcq"] = [{"id": f"m{k}{n}", "t": t, "q": f"Trial MCQ {k}{n}?", "o": [f"Trial right {k}{n}", f"Trial wrong {k}{n}", "Trial other"], "a": 0, "src": "ty", "n": str(n)} for k, t in (("a", "ta"), ("b", "tb")) for n in range(1, 4)]
    D0["mps"] = {"ty": {"n": "Trial file Y", "d": "Trial Y"}}
    # أسطر البطاقة (d · moa · u×2 · x · tr): 3 = «Trial use a1 one» · 4 = «Trial use a2 two» · 2 = «Trial MoA b1.» — والسطر «Trial WRONG» ما يطابق بطاقته فما يطلع
    D0["an"] = {"v": 1, "ord": ["ty", "tz"], "src": {"ty": "Trial exam Y", "tz": "Trial exam Z", "zs": "Trial files"}, "n": {"all": 9, "real": 6, "oos": 1, "files": 3, "a": 5, "b": 3},
        "sec": {"ta": {"p": 40, "q": 2}, "tb": {"p": 60, "q": 3}},
        "rep": [{"i": "🧭", "t": "Trial finding one", "d": "Trial detail one."}, {"i": "🔥", "t": "Trial finding two", "d": "Trial detail two.", "ex": ["ma1", "mb2"]}, {"i": "🕳️", "t": "Trial cold", "d": "Trial cold detail.", "go": ["l3"]}],
        "L": [{"k": "l1", "s": "ta", "t": "Trial lecture one", "a": "Trial محاضرة 1", "q": 2, "b": 1, "e": ["ty", "tz"], "g": {"use": 2},
               "ln": [["a1", 3, "Trial use a1 one", "q", ["ty", "zs"]], ["a2", 4, "Trial use a2 two", "c", "aw"], ["a3", 2, "Trial WRONG", "c", "w"]],
               "mx": {"c": ["d", "moa", "u", "x"], "r": [["a1", [1, 1, 3, 1], {"2": ["ma1"]}], ["a2", [1, 1, 1, 0]]]}, "pq": [["ma1", "ty"]], "zq": ["ma2"], "mq": ["ma1", "ma2", "ma3"]},
              {"k": "l2", "s": "tb", "t": "Trial lecture two", "a": "Trial محاضرة 2", "q": 3, "b": 2, "e": ["ty"], "g": {"moa": 1}, "ln": [["b1", 2, "Trial MoA b1", "c", "h"]], "mx": {"c": [], "r": []}, "pq": [["mb1", "ty"]], "zq": [], "mq": ["mb1", "mb2"]},
              {"k": "l3", "s": "tb", "t": "Trial lecture three", "a": "Trial محاضرة 3", "q": 0, "b": 0, "e": [], "g": {}, "ln": [], "mx": {"c": [], "r": []}, "pq": [], "zq": [], "mq": []}],
        "C": [["l1", "a2", 4, "Trial use a2 two", "aw"], ["l2", "b1", 2, "Trial MoA b1", "h"], ["l1", "a3", 2, "Trial WRONG", "w"]], "cq": ["ma2", "mb1"]}
    seed(p, "qbank/_px_th1", D0); sc = {"scopes": {f"{d5}|Trial Theory Exam": {"secs": [], "note": "", "px": "th1"}}}   # الامتحان الفعّال = الخطة والقفل (مثل pxth)
    seed(p, "site/examScope", sc); p.js(f"(async () => {{ (await import('/js/state.js')).cSet('doc.site_examScope', {json.dumps(sc)}); return 1; }})()")
    p.js("(async () => { (await import('/js/pathx.js')).open('th1'); return 1; })()"); p.wait(f"document.querySelector('{A} [data-p=\"pa\"]')", 12, "«شلون تريد تدرس؟» ما طلعت")
    p.click(f'{A} [data-p="pa"]', "«Trial plan A»"); p.wait(f"document.querySelector('{A} [data-go=\"hub\"]')", 12, "صف «📌 المهم للامتحان» ما طلع بالرئيسية")
    go = lambda g: p.js(f"(async () => {{ (await import('/js/pathx.js')).open('th1', '{g}'); return 1; }})()")
    go("study"); p.wait(f"document.querySelector('{A} #pk-labs') && document.querySelector('{A} .pa-list [data-go=\"hub\"]')", 8, "صف «📌 المهم للامتحان» ما طلع بـ«ادرس»")
    p.click(f'{A} .pa-list [data-go="hub"]', "«📌 المهم للامتحان»"); p.wait(f"document.querySelector('{A} [data-go=\"anat\"]')", 8, "«رادار الامتحان» مو بـ«المهم للامتحان»")
    p.click(f'{A} .pa-list [data-go="anat"]', "«رادار الامتحان»"); p.wait(f"document.querySelectorAll('{A} .an-r').length === 3", 8, "التقرير ما طلع (3 نتائج)")
    if p.js(f"document.querySelectorAll('{A} .an-r[open]').length") != 2: raise TrialError("أول نتيجتين لازم مفتوحات")
    if p.js(f"document.querySelectorAll('{A} .an-sec').length") != 2 or p.js(f"document.querySelectorAll('{A} .an-ht').length") != 3: raise TrialError("خريطة الحرارة ناقصة (قسمين، 3 محاضرات)")
    h = p.js(f"(() => {{ const r = document.querySelector('{A} .an-ht[data-go=\"anl:l1\"]'), c = document.querySelector('{A} .an-ht[data-go=\"anl:l3\"]'); return {{ on: r.querySelectorAll('.an-dots i.on').length, n: r.querySelectorAll('.an-dots i').length, cold: c.classList.contains('cold'), t: c.textContent }}; }})()")
    if h["on"] != 2 or h["n"] != 2 or not h["cold"] or "ماكو دليل" not in h["t"]: raise TrialError(f"نقاط الامتحانات أو «ماكو دليل» غلط: {h}")
    p.shot("an_home"); p.click(f'{A} [data-go="anr:1"]', "«جرّب أمثلتها»"); p.wait(f"document.querySelector('{A} .px-mq .qz-q')", 8, "أمثلة النتيجة ما انفتحت جولة")
    if "Trial MCQ a1" not in p.text(f"{A} .qz-q") or "1/2" not in p.text(f"{A} .stn-bar"): raise TrialError("أمثلة النتيجة مو بترتيبها")
    p.js(f"document.querySelector('{A} .stn-back').click(); 1"); p.wait(f"document.querySelector('{A} .an-ht[data-go=\"anl:l1\"]')", 8, "الرجوع من الأمثلة ما رجّع للرادار")
    p.click(f'{A} .an-ht[data-go="anl:l1"]', "Trial محاضرة 1"); p.wait(f"document.querySelector('{A} .an-lh') && document.querySelector('{A} .an-l')", 8, "صفحة المحاضرة ما انفتحت")
    L = p.js(f"[...document.querySelectorAll('{A} .an-l > li')].map((li) => [li.className, li.textContent])")
    if len(L) != 2 or any("Trial WRONG" in t for _, t in L): raise TrialError(f"الخلاصة لازم سطرين حرفيين بس (السطر المتبدّل ما يطلع): {L}")
    if L[0][0] != "q" or "Trial use a1 one" not in L[0][1] or "Trial exam Y" not in L[0][1] or "Trial files" not in L[0][1]: raise TrialError(f"سطر 🔁 ومصادره غلط: {L[0]}")
    if L[1][0] != "c" or "نفس البطاقة انسألت من زاوية ثانية" not in L[1][1] or "كلمة قوية بالملزمة" not in L[1][1]: raise TrialError(f"سطر 🎯 وسببه غلط: {L[1]}")
    p.js(f"document.querySelector('{A} #an-hd').click(); 1"); p.pump(0.2)
    if not p.js(f"!!document.querySelector('{A} .an-l.px-hide')"): raise TrialError("«خبّي الأسطر» ما خبّى")
    if p.js(f"document.querySelectorAll('{A} .an-mr').length") != 2 or not p.js(f"!!document.querySelector('{A} .an-c.s3[data-f=\"u\"]')"): raise TrialError("زوايا السؤال ناقصة (صفين، ● بالاستعمال)")
    p.click(f'{A} .an-c.s3', "خلية ● الاستعمال"); p.wait(f"!document.querySelector('{A} #an-cx').hidden", 6, "الخلية ما فتحت تفاصيلها")
    cx = p.text(f"{A} #an-cx")
    if "Trial use a1 one" not in cx or "Trial use a1 two" not in cx or "Trial MCQ a1" not in cx: raise TrialError(f"تفاصيل الخلية ناقصة: {cx[:120]}")
    p.click(f"{A} #an-cxr", "«حلّها»"); p.wait(f"document.querySelector('{A} .px-mq .qz-q')", 8, "«حلّها» ما فتح الجولة")
    if "Trial MCQ a1" not in p.text(f"{A} .qz-q"): raise TrialError("«حلّها» مو على سؤال الخلية")
    p.js(f"document.querySelector('{A} .stn-back').click(); 1"); p.wait(f"document.querySelector('{A} .an-pq')", 8, "الرجوع من «حلّها» ما رجّع للمحاضرة")
    if p.js(f"document.querySelectorAll('{A} .an-pq .an-q').length") != 2 or "Trial exam Y" not in p.text(f"{A} .an-pq") or "Trial files" not in p.text(f"{A} .an-pq"): raise TrialError("«شلون انسألت» ناقص أو بلا اسم الامتحان")
    if "blur" not in p.js(f"getComputedStyle(document.querySelector('{A} .an-qa')).filter"): raise TrialError("جواب «شلون انسألت» مكشوف قبل الضغط")
    p.js(f"document.querySelector('{A} .an-qa').click(); 1"); p.pump(0.3)
    if "blur" in p.js(f"getComputedStyle(document.querySelector('{A} .an-qa')).filter"): raise TrialError("الضغط ما كشف الجواب")
    p.shot("an_lec"); p.click(f'{A} [data-go="anq:l1"]', "«امتحنّي على هالمحاضرة»"); p.wait(f"document.querySelector('{A} .px-mq .qz-q')", 8, "جولة المحاضرة ما انفتحت")
    if "Trial MCQ a1" not in p.text(f"{A} .qz-q") or "1/3" not in p.text(f"{A} .stn-bar"): raise TrialError("جولة المحاضرة لازم تبدي بأسئلة السنوات")
    p.js(f"document.querySelector('{A} .stn-back').click(); 1"); p.wait(f"document.querySelector('{A} .an-lh')", 8, "الرجوع من الجولة ما رجّع للمحاضرة")
    go("anc"); p.wait(f"document.querySelector('{A} .an-l') && document.querySelector('{A} .an-lk')", 8, "صفحة المرشحات ما انفتحت")
    C = p.js(f"[...document.querySelectorAll('{A} .an-l > li')].map((li) => li.textContent)")
    if len(C) != 2 or any("Trial WRONG" in t for t in C) or not any("Trial use a2 two" in t for t in C) or not any("Trial MoA b1" in t for t in C): raise TrialError(f"المرشحات غلط (حرفية، والسطر المتبدّل ما يطلع، وكل الأقسام بلا قفل): {C}")
    p.click(f'{A} [data-go="ancq"]', "«امتحنّي على المرشحات»"); p.wait(f"document.querySelector('{A} .px-mq .qz-q')", 8, "جولة المرشحات ما انفتحت")
    if not re.search(r"Trial MCQ (a2|b1)", p.text(f"{A} .qz-q") or ""): raise TrialError("جولة المرشحات لازم من أسئلة المرشحات")
    go("anl:l2"); p.wait(f"document.querySelector('{A} .an-lh')", 8, "محاضرة القسم الثاني لازم تنفتح (بلا قفل)")
    go("hub:ta"); p.wait(f"document.querySelector('{A} [data-go=\"anx:ta\"]')", 8, "«رادار القسم» ما طلع بـ«المهم» القسم")
    if "قسم" not in p.text(f"{A} [data-go=\"anx:ta\"]"): raise TrialError("«رادار القسم» لازم يقول قسم بالنظري")
    p.click(f'{A} [data-go="anx:ta"]', "«رادار القسم»"); p.wait(f"document.querySelector('{A} .an-sec .an-ht')", 8, "رادار القسم ما انفتح")
    if p.js(f"document.querySelectorAll('{A} .an-ht').length") != 1 or "Trial use a2 two" not in p.text(f"{A} .an-l"): raise TrialError("رادار القسم مو بمحاضراته ومرشحاته")
    for w in (360, 390):
        B.cdp.call("Emulation.setDeviceMetricsOverride", {"width": w, "height": H, "deviceScaleFactor": 2, "mobile": True}, p.sid); p.pump(0.6)
        go("anl:l1"); p.wait(f"document.querySelector('{A} .an-mx')", 8, "صفحة المحاضرة ما رجعت")
        o = p.js(f"(() => {{ const m = document.querySelector('{A} .an-mx'), r = document.querySelector('{A}'); return [m.scrollWidth - m.clientWidth, r.scrollWidth - r.clientWidth]; }})()")
        if o[0] > 1 or o[1] > 1: raise TrialError(f"زوايا السؤال تطلع برّا الشاشة بـ{w}px: {o}")
    p.shot("an_390"); B.cdp.call("Emulation.setDeviceMetricsOverride", {"width": W, "height": H, "deviceScaleFactor": 2, "mobile": True}, p.sid); p.pump(0.4)
    p.js("(async () => { (await import('/js/pathx.js')).close(); return 1; })()"); p.wait("!document.querySelector('#pxapp')", 6, "الخانة ما انسدت")
    p.errors("رادار الامتحان")

@journey("night", "🌙 «ليلة الامتحان» (النظري، أصغر تجربة: الأدوية): صف بالرئيسية و«ادرس» ← الصفحة: المحطات بترتيب وزن القسم (الأثقل أول) والتقدّم ← المحطة: 🔁 اللي انسأل و🎯 المرشحات (حرفية — السطر المتبدّل ما يطلع) و🔑 المفاتيح ← أسئلة سريعة (السنوات + «بنمط المصادر العالمية» ويا شرحه من الملزمة) ← «✓ خلصت» تودّي للجاية وتنحسب ← «راجع غلطك» ← ⚡ High yield (حرفي + فلتر النوع) ← الامتحان الأخير بوقت ← 360px")
def j_night(B, ctx):
    t0 = datetime.now(BG); d1, d2, d5 = (t0.strftime("%Y-%m-%d"), (t0 + timedelta(days=1)).strftime("%Y-%m-%d"), (t0 + timedelta(days=5)).strftime("%Y-%m-%d"))
    X = {"title": "Trial exams", "note": "", "exams": [{"week": 1, "title": "Trial Theory Exam", "start": d5, "end": d5, "all": True, "s": 9, "e": 11}]}
    p = Page(B, ctx); B.cdp.call("Page.addScriptToEvaluateOnNewDocument", {"source": FETCH_EXAMS_JS % json.dumps(X, ensure_ascii=False)}, p.sid)
    login(p, "student"); D0 = th_trial(d1, d2); A = "#pxapp"
    D0["mcq"] = [{"id": "pa1", "t": "ta", "q": "Trial past A1?", "o": ["Trial right A1", "Trial wrong A1"], "a": 0, "src": "ty", "n": "1"},
                 {"id": "pb1", "t": "tb", "q": "Trial past B1?", "o": ["Trial right B1", "Trial wrong B1"], "a": 0, "src": "ty", "n": "2"},
                 {"id": "in001", "t": "ta", "q": "Trial global A1?", "o": ["Trial right G1", "Trial wrong G1"], "a": 0, "x": 'Handout: "Trial use a1 one"', "src": "in", "n": "1"}]
    D0["mps"] = {"ty": {"n": "Trial exam Y"}, "in": {"n": "بنمط المصادر العالمية"}}
    D0["an"] = {"v": 1, "ord": ["ty"], "src": {"ty": "Trial exam Y"}, "n": {}, "sec": {"ta": {"p": 30, "q": 1}, "tb": {"p": 70, "q": 1}}, "rep": [],
        "L": [{"k": "l1", "s": "ta", "t": "Trial lecture one", "a": "Trial محاضرة 1", "q": 1, "b": 0, "e": ["ty"], "g": {}, "ln": [["a1", 3, "Trial use a1 one", "q", ["ty"]], ["a1", 4, "Trial WRONG", "q", ["ty"]]], "mx": {"c": [], "r": []}, "pq": [], "zq": [], "mq": ["pa1"]},
              {"k": "l2", "s": "tb", "t": "Trial lecture two", "a": "Trial محاضرة 2", "q": 1, "b": 0, "e": ["ty"], "g": {}, "ln": [], "mx": {"c": [], "r": []}, "pq": [], "zq": [], "mq": ["pb1"]}],
        "C": [["l1", "a2", 4, "Trial use a2 two", "gw"], ["l2", "b1", 2, "Trial MoA b1", "g"]], "cq": ["in001"]}
    D0["ik"] = {"v": 1, "L": {"l1": [{"c": "Trial cue one?", "p": "use a1 one", "l": ["a1", 3, "Trial use a1 one"], "m": "تجربة تذكّر"}]}}
    D0["nt"] = {"v": 1, "q": {"l1": ["in001"]}, "hy": {"l1": [["a1", 3, "Trial use a1 one", "qd"], ["a1", 4, "Trial WRONG", "x"], ["a2", 4, "Trial use a2 two", "a"]], "l2": [["b1", 2, "Trial MoA b1", "o"]]}}
    seed(p, "qbank/_px_th1", D0); sc = {"scopes": {f"{d5}|Trial Theory Exam": {"secs": [], "note": "", "px": "th1"}}}
    seed(p, "site/examScope", sc); p.js(f"(async () => {{ (await import('/js/state.js')).cSet('doc.site_examScope', {json.dumps(sc)}); return 1; }})()")
    p.js("(async () => { (await import('/js/pathx.js')).open('th1'); return 1; })()"); p.wait(f"document.querySelector('{A} [data-p=\"pa\"]')", 12, "«شلون تريد تدرس؟» ما طلعت")
    p.click(f'{A} [data-p="pa"]', "«Trial plan A»"); p.wait(f"document.querySelector('{A} [data-go=\"hub\"]')", 12, "صف «📌 المهم للامتحان» ما طلع بالرئيسية")
    go = lambda g: p.js(f"(async () => {{ (await import('/js/pathx.js')).open('th1', '{g}'); return 1; }})()")
    go("study"); p.wait(f"document.querySelector('{A} .pa-list [data-go=\"hub\"]')", 8, "صف «📌 المهم للامتحان» ما طلع بـ«ادرس»")
    p.click(f'{A} .pa-list [data-go="hub"]', "«📌 المهم للامتحان»"); p.wait(f"document.querySelector('{A} .pa-list [data-go=\"nt\"]')", 8, "«ليلة الامتحان» مو بـ«المهم للامتحان»")
    p.click(f'{A} .pa-list [data-go="nt"]', "«ليلة الامتحان»"); p.wait(f"document.querySelector('{A} .nt-hero')", 8, "صفحة «ليلة الامتحان» ما انفتحت")
    o = p.js(f"[...document.querySelectorAll('{A} [data-go^=\"nts:\"]')].map((b) => b.dataset.go)")
    if o[0] != "nts:l2" or "nts:l1" not in o: raise TrialError(f"المحطات لازم بترتيب وزن القسم (tb 70% أول): {o}")
    if "0/2" not in p.text(f"{A} .nt-n"): raise TrialError("عدّاد المحطات غلط")
    p.shot("nt_home"); go("nts:l1"); p.wait(f"document.querySelector('{A} .an-lh')", 8, "المحطة ما انفتحت")
    t = p.text(A)
    if "Trial WRONG" in t or "Trial use a1 one" not in t or "Trial use a2 two" not in t or "🎯 المرشحات" not in t or "🔁 اللي انسأل" not in t or "🔑" not in t: raise TrialError("المحطة: اللي انسأل والمرشحات والمفاتيح ناقصة، أو السطر المتبدّل طلع")
    if "المصادر العالمية" not in t: raise TrialError("سبب المرشح «المصادر العالمية» ما طلع")
    p.shot("nt_st"); p.click(f"{A} #nt-q", "أسئلة سريعة"); p.wait(f"document.querySelector('{A} .px-mq .qz-q')", 8, "الأسئلة السريعة ما انفتحت")
    seen = set()
    for _ in range(2):
        q = p.text(f"{A} .qz-q"); seen.add(q)
        p.js(f"[...document.querySelectorAll('{A} .qz-o')].find((b) => /wrong/.test(b.textContent)).click(); 1"); p.wait(f"document.querySelector('{A} .qz-x')", 6, "الجواب ما انكشف")
        if "global" in q and ("Handout" not in p.text(f"{A} .px-mq") or "بنمط المصادر العالمية" not in p.text(f"{A} .px-mq")): raise TrialError("سؤال «بنمط المصادر العالمية» لازم وياه اسمه وسطر الملزمة")
        nb = p.js(f"(() => {{ const b = [...document.querySelectorAll('{A} .px-mq button')].find((x) => /التالي|النتيجة/.test(x.textContent)); if (b) {{ b.click(); return 1; }} return 0; }})()"); p.pump(0.4)
    if seen != {"Trial past A1?", "Trial global A1?"}: raise TrialError(f"الأسئلة السريعة لازم السنوات + «بنمط المصادر العالمية» مال المحاضرة: {seen}")
    go("nts:l1"); p.wait(f"document.querySelector('{A} #nt-ok')", 8, "رجوع للمحطة"); p.click(f"{A} #nt-ok", "✓ خلصت")
    p.wait(f"document.querySelector('{A} #nt-ok') && /🏁/.test(document.querySelector('{A} #nt-ok').textContent) === false || true", 2, "")
    go("nt"); p.wait(f"document.querySelector('{A} .nt-n')", 8, "الصفحة ما رجعت")
    if "1/2" not in p.text(f"{A} .nt-n") or "✓" not in p.text(f'{A} [data-go="nts:l1"]'): raise TrialError("«✓ خلصت» ما انحسبت")
    if not p.js(f"!!document.querySelector('{A} [data-go=\"ntw\"]')"): raise TrialError("«راجع غلطك من المحطات» ما طلع بعد الغلط")
    p.click(f'{A} [data-go="ntw"]', "راجع غلطك"); p.wait(f"document.querySelector('{A} .px-mq .qz-q')", 8, "«راجع غلطك» ما انفتح")
    # ⚡ High yield MCQ points: حرفي (السطر المتبدّل ما يطلع) ومقسّم حسب النوع، وفلتر النوع يخبّي الباقي
    go("nt"); p.wait(f"document.querySelector('{A} [data-go=\"nthy\"]')", 8, "صف «High yield» ما طلع")
    p.click(f'{A} [data-go="nthy"]', "High yield"); p.wait(f"document.querySelector('{A} .hy-l')", 8, "صفحة High yield ما انفتحت")
    hy = p.js(f"[...document.querySelectorAll('{A} .hy-i')].map((li) => [li.dataset.y, li.textContent])")
    if len(hy) != 3 or any("Trial WRONG" in t for _, t in hy) or not any("💊" in t for _, t in hy): raise TrialError(f"High yield غلط: {hy}")
    p.js(f"document.querySelector('{A} [data-hy=\"a\"]').click(); 1"); p.pump(0.2)
    vis = p.js(f"[...document.querySelectorAll('{A} .hy-i')].filter((li) => !li.hidden).map((li) => li.dataset.y)")
    if vis != ["a"]: raise TrialError(f"فلتر النوع ما اشتغل: {vis}")
    p.shot("nt_hy")
    go("ntf"); p.wait(f"document.querySelector('{A} .px-mq .qz-q') && document.querySelector('{A} .pxm-t')", 8, "الامتحان الأخير ما انفتح بوقته")
    if p.js(f"document.querySelectorAll('{A} .qz-o').length") < 2: raise TrialError("الامتحان الأخير بلا خيارات")
    for w in (360, 390):
        B.cdp.call("Emulation.setDeviceMetricsOverride", {"width": w, "height": H, "deviceScaleFactor": 2, "mobile": True}, p.sid); p.pump(0.5)
        go("nts:l1"); p.wait(f"document.querySelector('{A} .an-lh')", 8, "المحطة ما رجعت")
        x = p.js(f"(() => {{ const r = document.querySelector('{A}'); return r.scrollWidth - r.clientWidth; }})()")
        if x > 1: raise TrialError(f"المحطة تطلع برّا الشاشة بـ{w}px: {x}")
    B.cdp.call("Emulation.setDeviceMetricsOverride", {"width": W, "height": H, "deviceScaleFactor": 2, "mobile": True}, p.sid); p.pump(0.4)
    p.js("(async () => { (await import('/js/pathx.js')).close(); return 1; })()"); p.wait("!document.querySelector('#pxapp')", 6, "الخانة ما انسدت")
    p.errors("ليلة الامتحان")

@journey("ikx", "🔑 «إذا إجاك… شنو تختار» (النظري، أصغر تجربة: الأدوية): صف بالرئيسية و«ادرس» وزر بصفحة محاضرة الرادار ← الصفحة: عدد القواعد والأقسام ← المحاضرة: «إذا إجاك» إنگليزي و«اختار» حرفي من سطر البطاقة (سطر تبدّل أو اختيار مو منه ما يطلع) و«شلون تحفظها» عربي بلا حرف إنگليزي، الجواب مغبّش لحد الضغط و«اكشف كل الأجوبة» ← الجولة (الدلالة ← اختار، والتذكّر بعد الجواب) ← القسم الثاني مفتوح (بلا قفل) ← 360px بلا خروج عن الشاشة")
def j_ikx(B, ctx):
    t0 = datetime.now(BG); d1, d2, d5 = (t0.strftime("%Y-%m-%d"), (t0 + timedelta(days=1)).strftime("%Y-%m-%d"), (t0 + timedelta(days=5)).strftime("%Y-%m-%d"))
    X = {"title": "Trial exams", "note": "", "exams": [{"week": 1, "title": "Trial Theory Exam", "start": d5, "end": d5, "all": True, "s": 9, "e": 11}]}
    p = Page(B, ctx); B.cdp.call("Page.addScriptToEvaluateOnNewDocument", {"source": FETCH_EXAMS_JS % json.dumps(X, ensure_ascii=False)}, p.sid)
    login(p, "student"); D0 = th_trial(d1, d2); A = "#pxapp"
    D0["an"] = {"v": 1, "ord": ["ty"], "src": {"ty": "Trial exam Y"}, "n": {}, "sec": {"ta": {"p": 50, "q": 1}, "tb": {"p": 50, "q": 1}}, "rep": [],
        "L": [{"k": "l1", "s": "ta", "t": "Trial lecture one", "a": "Trial محاضرة 1", "q": 1, "b": 0, "e": ["ty"], "g": {}, "ln": [["a1", 3, "Trial use a1 one", "q", ["ty"]]], "mx": {"c": [], "r": []}, "pq": [], "zq": [], "mq": []},
              {"k": "l2", "s": "tb", "t": "Trial lecture two", "a": "Trial محاضرة 2", "q": 1, "b": 0, "e": ["ty"], "g": {}, "ln": [], "mx": {"c": [], "r": []}, "pq": [], "zq": [], "mq": []}], "C": [], "cq": []}
    # a1: سطر 3 = «Trial use a1 one» · a2: سطر 4 = «Trial use a2 two» · b1: سطر 2 = «Trial MoA b1.» — قاعدة بسطر متبدّل وقاعدة اختيارها مو من السطر ما يطلعون
    D0["ik"] = {"v": 1, "L": {"l1": [{"c": "Trial cue one?", "p": "use a1 one", "l": ["a1", 3, "Trial use a1 one"], "m": "تجربة تذكّر الأولى"},
                                     {"c": "Trial cue two?", "p": "use a2 two", "l": ["a2", 4, "Trial use a2 two"], "m": "تجربة تذكّر الثانية", "h": 1},
                                     {"c": "Trial cue WRONG", "p": "use a1 one", "l": ["a1", 3, "Trial WRONG"], "m": "غلط"},
                                     {"c": "Trial cue NOPICK", "p": "not in line", "l": ["a1", 4, "Trial use a1 two"], "m": "غلط"}],
                              "l2": [{"c": "Trial cue beta?", "p": "MoA b1", "l": ["b1", 2, "Trial MoA b1"], "m": "تجربة تذكّر بيتا"}]}}
    seed(p, "qbank/_px_th1", D0); sc = {"scopes": {f"{d5}|Trial Theory Exam": {"secs": [], "note": "", "px": "th1"}}}
    seed(p, "site/examScope", sc); p.js(f"(async () => {{ (await import('/js/state.js')).cSet('doc.site_examScope', {json.dumps(sc)}); return 1; }})()")
    p.js("(async () => { (await import('/js/pathx.js')).open('th1'); return 1; })()"); p.wait(f"document.querySelector('{A} [data-p=\"pa\"]')", 12, "«شلون تريد تدرس؟» ما طلعت")
    p.click(f'{A} [data-p="pa"]', "«Trial plan A»"); p.wait(f"document.querySelector('{A} [data-go=\"hub\"]')", 12, "صف «📌 المهم للامتحان» ما طلع بالرئيسية")
    p.click(f'{A} [data-go="hub"]', "«📌 المهم للامتحان»"); p.wait(f"document.querySelector('{A} [data-go=\"ikh\"]')", 8, "صف «إذا إجاك» ما طلع بـ«المهم للامتحان»")
    if not re.search(r"\b3 (قاعدة|قواعد)", p.text(f'{A} [data-go="ikh"]') or ""): raise TrialError(f"عدد القواعد بالرئيسية غلط (المتبدّل ما ينحسب، وبلا قفل): {p.text(f'{A} [data-go=\"ikh\"]')}")
    go = lambda g: p.js(f"(async () => {{ (await import('/js/pathx.js')).open('th1', '{g}'); return 1; }})()")
    go("study"); p.wait(f"document.querySelector('{A} #pk-labs') && document.querySelector('{A} .pa-list [data-go=\"hub\"]')", 8, "صف «📌 المهم للامتحان» ما طلع بـ«ادرس»")
    p.click(f'{A} .pa-list [data-go="hub"]', "«📌 المهم للامتحان»"); p.wait(f"document.querySelector('{A} .pa-list [data-go=\"ikh\"]')", 8, "«إذا إجاك» مو بـ«المهم للامتحان»")
    p.click(f'{A} .pa-list [data-go="ikh"]', "«إذا إجاك… شنو تختار»"); p.wait(f"document.querySelector('{A} .ik-top')", 8, "صفحة «إذا إجاك» ما انفتحت")
    if p.js(f"document.querySelectorAll('{A} .an-sec').length") != 2 or "🔒" in p.text(A): raise TrialError("الأقسام ناقصة أو طلع 🔒 (القفل انشال)")
    p.shot("ik_home"); p.click(f'{A} [data-go="ikl:l1"]', "Trial محاضرة 1"); p.wait(f"document.querySelector('{A} .ik-l')", 8, "صفحة المحاضرة ما انفتحت")
    R = p.js(f"[...document.querySelectorAll('{A} .ik-r')].map((li) => [li.className, li.querySelector('.ik-c').textContent, li.querySelector('.ik-p').textContent, li.querySelector('.ik-t').textContent, li.querySelector('.ik-m').textContent])")
    if len(R) != 2 or any("WRONG" in r[1] or "NOPICK" in r[1] for r in R): raise TrialError(f"لازم قاعدتين بس (السطر المتبدّل والاختيار اللي مو منه ما يطلعون): {R}")
    if R[0][2] != "use a1 one" or "Trial use a1 one" not in R[0][3] or "q" in R[0][0].split() or "q" not in R[1][0].split(): raise TrialError(f"«اختار» أو السطر الحرفي أو 🔁 غلط: {R}")
    if not all(re.search(r"[\u0600-\u06FF]", r[4].split(":", 1)[-1]) for r in R): raise TrialError("«شلون تحفظها» فارغة أو بلا كلام عراقي")   # المصطلح إنگليزي (حسن 27/12: «التعريب مرفوض»)
    if p.js(f"getComputedStyle(document.querySelector('{A} .ik-c')).direction") != "ltr" or p.js(f"getComputedStyle(document.querySelector('{A} .ik-m')).direction") != "rtl": raise TrialError("الدلالة لازم LTR والتذكّر RTL (بلا خلط)")
    if "blur" not in p.js(f"getComputedStyle(document.querySelector('{A} .ik-a')).filter"): raise TrialError("الجواب مكشوف قبل الضغط")
    p.js(f"document.querySelector('{A} .ik-a').click(); 1"); p.pump(0.3)
    if "blur" in p.js(f"getComputedStyle(document.querySelector('{A} .ik-a')).filter"): raise TrialError("الضغط ما كشف الجواب")
    p.js(f"document.querySelector('{A} #ik-sh').click(); 1"); p.pump(0.3)
    if p.js(f"!!document.querySelector('{A} .ik-l.px-hide')"): raise TrialError("«اكشف كل الأجوبة» ما كشف")
    p.shot("ik_lec"); p.click(f'{A} [data-go="ikr:l1"]', "جولة المحاضرة"); p.wait(f"document.querySelector('{A} .px-mq .qz-q')", 8, "جولة «إذا إجاك» ما انفتحت")
    q = p.text(f"{A} .qz-q"); o = p.js(f"[...document.querySelectorAll('{A} .qz-o')].map((b) => b.textContent.trim())")
    if "Trial cue" not in q or len(o) != 3: raise TrialError(f"سؤال الجولة لازم الدلالة وخيارات من «اختار»: {q} {o}")
    ans = "use a1 one" if "one" in q else "use a2 two"
    p.js(f"[...document.querySelectorAll('{A} .qz-o')].find((b) => b.textContent.includes({json.dumps(ans)})).click(); 1"); p.wait(f"document.querySelector('{A} .qz-x')", 6, "الجواب ما انكشف بالجولة")
    if "✓ صح" not in p.text(f"{A} .qz-x") or "شلون تحفظها" not in p.text(f"{A} .px-mq") or "⚠️ 🧠" in p.text(f"{A} .px-mq"): raise TrialError("بعد الجواب لازم «✓ صح» و«شلون تحفظها» (بلا ⚠️)")
    go("ikl:l2"); p.wait(f"document.querySelectorAll('{A} .ik-r').length === 1", 8, "محاضرة القسم الثاني لازم تنفتح (بلا قفل)")
    go("anl:l1"); p.wait(f"document.querySelector('{A} [data-go=\"ikl:l1\"]')", 8, "زر «إذا إجاك» ما طلع بصفحة محاضرة الرادار")
    for w in (360, 390):
        B.cdp.call("Emulation.setDeviceMetricsOverride", {"width": w, "height": H, "deviceScaleFactor": 2, "mobile": True}, p.sid); p.pump(0.6)
        go("ikl:l1"); p.wait(f"document.querySelector('{A} .ik-l')", 8, "صفحة المحاضرة ما رجعت")
        x = p.js(f"(() => {{ const r = document.querySelector('{A}'); return r.scrollWidth - r.clientWidth; }})()")
        if x > 1: raise TrialError(f"«إذا إجاك» تطلع برّا الشاشة بـ{w}px: {x}")
    p.shot("ik_390"); B.cdp.call("Emulation.setDeviceMetricsOverride", {"width": W, "height": H, "deviceScaleFactor": 2, "mobile": True}, p.sid); p.pump(0.4)
    p.js("(async () => { (await import('/js/pathx.js')).close(); return 1; })()"); p.wait("!document.querySelector('#pxapp')", 6, "الخانة ما انسدت")
    p.errors("إذا إجاك")

@journey("fs", "⛶ الشاشة الكاملة (أصغر تجربة: أماكن القراءة): خانة الامتحان ← الزر بالشريط ← الشريط والتبويبات تختفي والزر الصغير يطلع (✏️ منه يفتح الورقة) ← خروج يرجّعها · سد الخانة وهي كاملة يطلّع منها · وضع الدراسة ← الشريط يختفي ← خروج · «دفتري» ← الشريط يختفي والأدوات تبقى والزر الصغير تحت ← خروج")
def j_fs(B, ctx):
    p = Page(B, ctx); login(p, "student"); seed(p, "qbank/_px_tr1", PX_TRIAL); A = "#pxapp"
    vis = lambda sel: p.js(f"(() => {{ const e = document.querySelector({json.dumps(sel)}); return !!(e && e.getClientRects().length); }})()")
    p.js("(async () => { (await import('/js/pathx.js')).open('tr1', 'learn:cell'); return 1; })()")
    p.wait(f"document.querySelector('{A} .stn-bar .pa-fs')", 12, "زر الشاشة الكاملة ما طلع بشريط الخانة")
    p.click(f"{A} .stn-bar .pa-fs", "⛶ بالخانة")
    p.wait(f"document.querySelector('{A}[data-fs]') && document.querySelector('#fs-pill [data-f=out]')", 6, "الخانة ما صارت شاشة كاملة")
    if vis(f"{A} .stn-bar") or vis(f"{A} .pa-tabs"): raise TrialError("بالشاشة الكاملة شريط الخانة والتبويبات لازم يختفون")
    if not vis(f"{A} .pk-it"): raise TrialError("بالشاشة الكاملة الشرح لازم يبقى")
    p.pump(0.4); p.shot("fs_px")
    p.click("#fs-pill [data-f=pen]", "✏️ من الزر الصغير"); p.wait("document.querySelector('#npad') && !document.querySelector('#npad').hidden", 8, "✏️ من الزر الصغير ما فتح الورقة")
    p.click("#fs-pill [data-f=pen]", "✏️ مرة ثانية"); p.wait("!document.querySelector('#npad') || document.querySelector('#npad').hidden", 8, "✏️ مرة ثانية لازم يسد الورقة")
    p.click("#fs-pill [data-f=out]", "اطلع من الشاشة الكاملة")
    p.wait(f"!document.querySelector('{A}[data-fs]') && !document.querySelector('#fs-pill') && !document.documentElement.classList.contains('fs-on')", 6, "الخروج ما رجّع الخانة")
    if not (vis(f"{A} .stn-bar") and vis(f"{A} .pa-tabs")): raise TrialError("بعد الخروج الشريط والتبويبات لازم يرجعون")
    p.click(f"{A} .stn-bar .pa-fs", "⛶ مرة ثانية"); p.wait("document.querySelector('#fs-pill')", 6, "الشاشة الكاملة ما رجعت")
    p.js("(async () => { (await import('/js/pathx.js')).close(); return 1; })()")
    p.wait("!document.querySelector('#pxapp') && !document.querySelector('#fs-pill') && !document.documentElement.classList.contains('fs-on')", 6, "سد الخانة وهي كاملة لازم يطلّع من الشاشة الكاملة")
    p.js("(async () => { await (await import('/js/studymode.js')).openStudy(); return 1; })()")
    p.wait("document.querySelector('#study #sm-fs')", 12, "زر الشاشة الكاملة ما طلع بوضع الدراسة")
    p.click("#study #sm-fs", "⛶ بوضع الدراسة"); p.wait("document.querySelector('#study[data-fs]') && document.querySelector('#fs-pill [data-f=pen]')", 6, "وضع الدراسة ما صار شاشة كاملة")
    if vis("#study .sm-top"): raise TrialError("بالشاشة الكاملة شريط وضع الدراسة لازم يختفي")
    p.click("#fs-pill [data-f=out]", "اطلع"); p.wait("!document.querySelector('#study[data-fs]') && !document.querySelector('#fs-pill')", 6, "الخروج ما رجّع وضع الدراسة")
    if not vis("#study .sm-top"): raise TrialError("بعد الخروج شريط وضع الدراسة لازم يرجع")
    p.click("#study #sm-x", "سد وضع الدراسة"); p.wait("!document.querySelector('#study')", 8, "وضع الدراسة ما انسد")
    p.js("(async () => { const X = await import('/js/inkpdf.js'), Rd = await import('/js/reader.js'); const b = X.papersPdf([{ t: 'lined', w: 595, h: 842 }, { t: 'blank', w: 595, h: 842 }]); Rd.openPdf({ key: 'trial:fs', title: 'Trial notes', sub: '', subj: 'Trial', load: async () => b }); return 1; })()")
    p.wait("document.querySelector('.rdr [data-a=fs]') && document.querySelector('.rdr canvas')", 20, "«دفتري» ما انفتح بزر الشاشة الكاملة")
    p.click(".rdr [data-a=fs]", "⛶ بدفتري"); p.wait("document.querySelector('.rdr[data-fs]') && document.querySelector('#fs-pill.bottom [data-f=undo]')", 6, "«دفتري» ما صار شاشة كاملة")
    if vis(".rdr .rd-top") or not vis(".rdr .rd-tools"): raise TrialError("بدفتري: الشريط يختفي والأدوات تبقى")
    p.pump(0.4); p.shot("fs_rdr")
    p.click("#fs-pill [data-f=out]", "اطلع"); p.wait("!document.querySelector('.rdr[data-fs]') && !document.querySelector('#fs-pill')", 6, "الخروج ما رجّع دفتري")
    if not vis(".rdr .rd-top"): raise TrialError("بعد الخروج شريط دفتري لازم يرجع")

@journey("land", "📐 بالعرض على امتداد الشاشة: وضع الامتحان (التابلت واللابتوب: التبويبات عمود جانبي · العمود يملي العرض · الحالة بصورة = الكلام جنب الصورة · القوائم عمودين · Spot الجواب والأزرار جنب الصورة وكلها بالشاشة) · التلفون بالعرض الخط 18px · بالطول مثل ما چان · وضع الدراسة (فروع الطفيلي عمودين)")
def j_land(B, ctx):
    p = Page(B, ctx); login(p, "student"); seed(p, "qbank/_px_tr1", PX_TRIAL); A = "#pxapp"
    def dm(w, h): B.cdp.call("Emulation.setDeviceMetricsOverride", {"width": w, "height": h, "deviceScaleFactor": 2, "mobile": True}, p.sid); p.pump(0.6)
    rect = lambda sel: p.js(f"(() => {{ const e = document.querySelector({json.dumps(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }})()")
    px = lambda to: p.js(f"(async () => {{ (await import('/js/pathx.js')).open('tr1', '{to}'); return 1; }})()")
    dm(1180, 820); px("learn:cell")
    p.wait(f"document.querySelector('{A} .pk-it > .stn-fig')", 12, "«اقرأ المختبر» ما طلعت بحالة بصورة"); p.pump(0.4)
    c, f, k = rect(f"{A} .pk-it"), rect(f"{A} .pk-it > .stn-fig"), rect(f"{A} .pk-it:has(> .stn-fig) > .pk-f")
    if not c or c[2] - c[0] < 1000: raise TrialError(f"بالعرض العمود لازم يملي الشاشة: {c}")
    if not (f and k and k[2] <= f[0] + 1 and k[1] < f[3]): raise TrialError(f"الحالة بصورة: الكلام لازم جنب الصورة: صورة {f} كلام {k}")
    p.shot("land_learn")
    px("lab:cell"); p.wait(f"document.querySelectorAll('{A} .px-sts > *').length >= 2", 8, "صفحة المختبر ما طلعت")
    t = rect(f"{A} .pa-tabs")   # التابلت واللابتوب بالعرض: التبويبات عمود جانبي يمين (حسن 26/12)
    if not t or t[2] - t[0] > 120 or t[3] - t[1] < 600 or t[0] < 1000: raise TrialError(f"بالعرض التبويبات لازم عمود جانبي يمين: {t}")
    if not p.js(f"(() => {{ const a = [...document.querySelectorAll('{A} .px-sts > *')].slice(0, 2).map((e) => e.getBoundingClientRect()); return Math.abs(a[0].top - a[1].top) < 2 && Math.abs(a[0].left - a[1].left) > 100; }})()"): raise TrialError("القوائم بالعرض لازم عمودين")
    px("spot:cell"); p.wait(f"document.querySelector('{A} .pk-sp > .stn-fig') && document.querySelector('{A} .pk-sp #pk-show')", 8, "Spot ما طلع"); p.pump(0.3)
    f, o = rect(f"{A} .pk-sp > .stn-fig"), rect(f"{A} .pk-sp #pk-act")
    if not (o[2] <= f[0] + 1 and o[3] <= 820): raise TrialError(f"Spot بالعرض: الجواب والأزرار لازم جنب الصورة وبالشاشة: صورة {f} أزرار {o}")
    if f[3] > 820: raise TrialError(f"صورة Spot أطول من الشاشة: {f}")
    p.shot("land_spot")
    dm(844, 390)
    if p.js("getComputedStyle(document.documentElement).fontSize") != "18px": raise TrialError(f"التلفون بالعرض الخط لازم 18px: {p.js('getComputedStyle(document.documentElement).fontSize')}")
    f = rect(f"{A} .pk-sp > .stn-fig")
    if f[3] - f[1] > 330: raise TrialError(f"التلفون بالعرض: الصورة أطول من الشاشة: {f}")
    p.shot("land_phone")
    dm(W, H)
    if p.js(f"getComputedStyle(document.querySelector('{A} .pk-sp > .stn-fig')).float") != "none": raise TrialError("بالطول الصورة لازم ترجع فوگ الكلام")
    p.js("(async () => { (await import('/js/pathx.js')).close(); return 1; })()"); p.wait("!document.querySelector('#pxapp')", 6, "الخانة ما انسدت")
    dm(1180, 820); p.js("(async () => { await (await import('/js/studymode.js')).openStudy(); return 1; })()")
    p.wait("document.querySelector('#study #sm-st [data-rd]')", 8, "وضع الدراسة ما انفتح")
    p.js("document.querySelector('#study #sm-st [data-rd]').click(); 1"); p.wait("document.querySelector('#study .sm-brs')", 6, "الطفيلي ما انفتح"); p.pump(0.4)
    cc, w = p.js("getComputedStyle(document.querySelector('#study .sm-brs')).columnCount"), rect("#study .sm-rd")
    if cc != "2" or w[2] - w[0] < 1000: raise TrialError(f"وضع الدراسة بالعرض: فروع الطفيلي عمودين والعرض كامل: {cc} {w}")
    p.shot("land_study"); dm(W, H)

@journey("wide", "📐 بالعرض على امتداد الشاشة — كل المنصة (آيباد وتلفون مايل، باللمس): العمود يملي العرض · التبليغات عمودين · المحاضرات عمودين · دراستي: الجدول جنب أقرب امتحان · التلفون بالعرض: الهيدر بسطر واحد والشريط أنحف · بالطول والحاسبة ما يتغيّرون")
def j_wide(B, ctx):
    p = Page(B, ctx); login(p, "student")
    def dm(w, h, touch=True):
        B.cdp.call("Emulation.setDeviceMetricsOverride", {"width": w, "height": h, "deviceScaleFactor": 2 if touch else 1, "mobile": touch}, p.sid)
        B.cdp.call("Emulation.setTouchEmulationEnabled", {"enabled": touch, "maxTouchPoints": 5 if touch else 1}, p.sid); p.pump(0.6)
    rect = lambda sel: p.js(f"(() => {{ const e = document.querySelector({json.dumps(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }})()")
    two = lambda sel: p.js(f"(() => [...document.querySelectorAll({json.dumps(sel)})].slice(0, 2).map((e) => {{ const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }}))()")
    row = lambda a, b: abs(a[1] - b[1]) < 2 and (a[2] <= b[0] + 1 or b[2] <= a[0] + 1)   # جنب بعض بنفس السطر
    p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية")
    p.wait("document.querySelectorAll('#list > .card').length >= 2", 10, "ماكو تبليغين بالرئيسية")
    dm(W, H); a, b = two("#list > .card")
    if row(a, b) or rect(".shell")[2] - rect(".shell")[0] > W: raise TrialError(f"بالطول لازم يبقى عمود واحد: {a} {b}")
    dm(1180, 820); s = rect(".shell"); a, b = two("#list > .card")
    if s[2] - s[0] < 1100: raise TrialError(f"الآيباد بالعرض: العمود لازم يملي الشاشة: {s}")
    if not row(a, b): raise TrialError(f"الآيباد بالعرض: التبليغات لازم عمودين: {a} {b}")
    p.shot("wide_feed")
    p.click('[data-tab="lectures"]'); p.wait("document.querySelector('#view .lk-sub')", 10, "المحاضرات ما طلعت"); p.click("#view .lk-sub", "أول مادة")
    p.wait("document.querySelectorAll('.lk-sec.open .lk-group > .lk-row').length >= 2", 10, "صفحة المادة ما بيها محاضرتين مفتوحة")
    a, b = two(".lk-sec.open .lk-group > .lk-row")
    if not row(a, b): raise TrialError(f"الآيباد بالعرض: المحاضرات لازم عمودين: {a} {b}")
    p.click('[data-tab="info"]'); view_ready(p, "دراستي")
    if p.js("!!document.querySelector('#count > *')"):
        p.wait("document.querySelector('#tt-today > :not(.skel)')", 10, "جدول اليوم ما طلع")
        if not row(rect("#tt-today"), rect("#count")): raise TrialError(f"دراستي بالعرض: الجدول لازم جنب أقرب امتحان: {rect('#tt-today')} {rect('#count')}")
    p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية")
    dm(844, 390)
    if p.js("getComputedStyle(document.querySelector('.top2 .top-center')).display") != "none": raise TrialError("التلفون بالعرض: الشعار الكبير لازم يختفي (الهيدر بسطر واحد)")
    h, t, st = rect(".top2 .top-side"), rect(".top-tools"), rect(".top2 .top-start")
    if not (h and t and st) or max(h[1], t[1], st[1]) > min(h[3], t[3], st[3]): raise TrialError(f"التلفون بالعرض: الحساب والأدوات والروابط لازم بسطر واحد: {h} {t} {st}")
    tp, tb = rect(".top.top2"), rect(".tabs")
    if tp[3] - tp[1] > 80 or tb[3] - tb[1] > 60: raise TrialError(f"التلفون بالعرض: الهيدر ≤ 80 والشريط ≤ 60: {tp} {tb}")
    p.shot("wide_phone")
    dm(1280, 800, touch=False); a, b = two("#list > .card")
    if row(a, b): raise TrialError(f"الحاسبة (ماوس) إلها نسختها — التبليغات عمود واحد بالنص: {a} {b}")
    dm(W, H, touch=False)

@journey("speak", "🔊 «اقرالي» بوضع الامتحان: قبل كل 🧒 وبنفس سطره ← يقرا جملة جملة ويضوّي الجملة ← يرجع وحده ← «⏹ وگّف» ← الرموز تنقرا كلام ← يختفي ويا «خبّي الأجوبة» · برّا الخانة ماكو")
def j_speak(B, ctx):
    p = Page(B, ctx); login(p, "student"); seed(p, "qbank/_px_tr1", PX_TRIAL); A = "#pxapp"
    p.js("""(() => { if (!('speechSynthesis' in window)) window.speechSynthesis = {}; if (typeof SpeechSynthesisUtterance !== 'function') window.SpeechSynthesisUtterance = function (t) { this.text = t; };
      const S = window.speechSynthesis, Q = []; let busy = false; window.__spk = []; window.__hold = false;
      const run = () => { if (busy || !Q.length) return; busy = true; const u = Q.shift(); setTimeout(() => { u.onstart && u.onstart(); const fin = () => { if (window.__hold) return setTimeout(fin, 50); busy = false; u.onend && u.onend(); run(); }; setTimeout(fin, 400); }, 20); };
      S.getVoices = () => []; S.speak = (u) => { __spk.push(u.text); Q.push(u); run(); }; S.cancel = () => { __spk.push('⏹'); Q.length = 0; }; return 1; })()""")
    p.js("(async () => { (await import('/js/pathx.js')).open('tr1', 'learn:cell'); return 1; })()")
    G = f"{A} .pk-big .spk-go"
    p.wait(f"document.querySelector('{G}')", 12, "زر 🔊 ما طلع جنب 🧒")
    bad = p.js(f"""[...document.querySelectorAll('{A} .eli-go')].filter((g) => g.offsetParent).map((g) => {{ const s = g.parentElement.firstElementChild; if (!g.parentElement.classList.contains('eli-row') || !s || !s.classList.contains('spk-go')) return 'ماكو 🔊'; const a = s.getBoundingClientRect(), b = g.getBoundingClientRect(); return Math.abs(a.top - b.top) > 4 ? 'مو بنفس السطر' : ''; }}).filter(Boolean)""")
    if bad: raise TrialError(f"🔊 جنب 🧒: {bad}")
    p.no_scroll("🔊"); p.shot("spk_row")
    p.js("(() => { window.__hold = true; return 1; })()"); p.click(G, "🔊 اقرالي")
    p.wait(f"document.querySelector('{G}').textContent.includes('وگّف') && window.CSS && CSS.highlights && CSS.highlights.has('spk')", 3, "ما بدا يقرا أو ما ضوّى الجملة")
    p.shot("spk_on")
    p.js("(() => { window.__hold = false; return 1; })()")
    p.wait(f"document.querySelector('{G}').textContent.includes('اقرالي') && !CSS.highlights.has('spk')", 6, "الزر ما رجع بعد ما خلص")
    said = p.js("window.__spk.slice()")
    if "Trial overview of cell." not in (said or []): raise TrialError(f"شنو قرا: {said}")
    p.js("(() => { window.__hold = true; return 1; })()"); p.click(G, "🔊 مرة ثانية")
    p.wait(f"document.querySelector('{G}').textContent.includes('وگّف')", 3, "ما رجع يقرا")
    p.click(G, "⏹ وگّف"); p.wait(f"document.querySelector('{G}').textContent.includes('اقرالي') && window.__spk.includes('⏹') && !CSS.highlights.has('spk')", 3, "«وگّف» ما وگّف")
    p.js("(() => { window.__hold = false; return 1; })()")
    s = p.js("(async () => (await import('/js/speak.js')).clean('Stress / injury → cell death · e.g. ↑ Hb 120 mg/dL, 2–3 cm ~5% ≥ 7 ℹ️ عربي «x»'))()") or ""
    for w in ("Stress or injury leads to cell death", "for example", "increased", "120 mg per dL", "2 to 3 cm", "about 5 percent", "more than or equal to 7"):
        if w not in s: raise TrialError(f"الرموز ما انقرت كلام («{w}»): {s}")
    if re.search(r"[→↑·~≥ℹ«»\u0600-\u06FF]", s): raise TrialError(f"بقت رموز أو عربي: {s}")
    # الصوت: أمريكي شاب (ولد أول ثم بنية)، البريطاني بس إذا ماكو غيره، والغريب ينشال (حسن: «اما ولد او بنية وما اريده British»)
    v = p.js("""(async () => { const { pick } = await import('/js/speak.js'), n = (V) => (pick(V) || {}).name || '';
      return [n([{ name: 'Daniel', lang: 'en-GB', localService: true }, { name: 'Grandpa (English (US))', lang: 'en-US', localService: true }, { name: 'Samantha', lang: 'en-US', localService: true }, { name: 'Albert', lang: 'en-US' }, { name: 'Aaron', lang: 'en-US', localService: true }]),
        n([{ name: 'English United Kingdom', lang: 'en-GB' }, { name: 'English United States', lang: 'en-US' }]),
        n([{ name: 'Rocko (English (UK))', lang: 'en-GB' }, { name: 'Arthur', lang: 'en-GB' }]), n([{ name: 'Bubbles', lang: 'en-US' }, { name: 'Majed', lang: 'ar-001' }])]; })()""")
    if v != ["Aaron", "English United States", "Arthur", ""]: raise TrialError(f"اختيار الصوت غلط: {v}")
    p.js("(() => { const c = document.querySelector('#pxapp #pk-hd'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); return 1; })()")
    if p.js(f"[...document.querySelectorAll('{A} #pk-lrn .spk-go')].some((b) => b.offsetParent)"): raise TrialError("🔊 بان ويا «خبّي الأجوبة»")
    p.js("(async () => { (await import('/js/pathx.js')).close(); return 1; })()"); p.wait("!document.querySelector('#pxapp')", 6, "الخانة ما انسدت")
    p.js("(() => { document.body.insertAdjacentHTML('beforeend', '<p data-eli id=\"spkx\">Trial outside text.</p>'); return 1; })()")
    p.wait("document.querySelector('#spkx .eli-go')", 6, "🧒 ما طلع برّا الخانة"); p.pump(0.3)
    if p.js("!!document.querySelector('#spkx .spk-go')"): raise TrialError("🔊 طلع برّا وضع الامتحان (أصغر تجربة = الخانة بس)")
    p.errors("اقرالي")

# 🧒×3 «ثلاث شروحات جاهزة» (📚 27/12، م26 أصغر تجربة: الأدوية): محتوى مخترع
def e3_shard(k):
    h = 0
    for ch in k: h = (h * 31 + ord(ch)) % 1000003
    return h % 6
@journey("e3", "🧒×3 ثلاث شروحات جاهزة لكل فقرة: ما انراجعت = الشرح الواحد وولا قراءة ← بعد المراجعة: ١ نقطة نقطة · ٢ بالتشبيه · ٣ بعين الامتحان فوراً بلا ذكاء اصطناعي ← كل نقطة سطر إنگليزي حرفي لحاله وتحته عراقي والمصطلح إنگليزي معزول ← الاختيار ينحفظ ← «🔄» الواحد بعده ← 360px")
def j_e3(B, ctx):
    p = Page(B, ctx); login(p, "student"); A = "#pxapp"
    t0 = datetime.now(BG); D0 = th_trial(t0.strftime("%Y-%m-%d"), (t0 + timedelta(days=1)).strftime("%Y-%m-%d")); D0["id"] = "e37"; D0.pop("plans")
    D0["items"] = [{"t": "ta", "id": "a1", "n": "Trialolol", "moa": "Trialolol blocks trialase", "u": ["Trial attack", "Not given with trialmycin"]}]; D0["topics"][0]["sec"] = [["Trial part", ["a1"]]]
    seed(p, "qbank/_px_e37", D0)
    X = {"a": "1\tblocks trialase\tيسد هالشي فيوگف شغله\n2\tTrial attack\tينطونه وقت النوبة حتى تهدى\n3\tNot given\tممنوع يجتمع ويا الـ trialmycin",
         "b": "1\tblocks trialase\tمثل قفل على الباب ما يخلي أحد يفوت\n2\tTrial attack\tمثل مطفاية وقت الحريق\n3\tNot given with trialmycin\tمثل دوائين يتعاركون",
         "c": "1\tTrialolol blocks trialase\tإذا السؤال يگول شنو يسد، اختار هذا\n2\tTrial attack\tالفخ: يحطون نوبة ثانية\n3\tNot given with trialmycin\tإذا الخيار يگول يجتمع وياه = غلط", "h": "x", "g": 1, "m": "trial"}
    s = e3_shard("i:a1"); seed(p, f"qbank/_eli_x3.px.e37.{s}", {"v": 5, "ok": 1, "items": {"i:a1": X}})
    seed(p, "qbank/_eli_px.e37", {"v": 5, "items": {"i:a1": {"t": "💡 الفكرة: شرح واحد قديم", "h": "x"}}})
    p.js("(async () => { const { S } = await import('/js/state.js'), g = S.api.get.bind(S.api); window.__rd = []; S.api.get = (x) => { __rd.push(x); return g(x); }; return 1; })()")
    pub(p, {"eliq": {"px~e37": 5}})
    p.js("(async () => { (await import('/js/pathx.js')).open('e37', 'learn:ta'); return 1; })()")
    C = f"{A} #pk-lrn [data-id=a1]"
    p.wait(f"!!document.querySelector('{C} .eli-go')", 12, "زر 🧒 ما طلع")
    p.click(C + " .eli-go", "🧒 قبل المراجعة"); p.wait(f"(document.querySelector('{C} .eli-card') || {{}}).textContent?.includes('شرح واحد قديم')", 5, "قبل المراجعة لازم الشرح الواحد")
    if p.js(f"!!document.querySelector('{C} .e3-tabs')") or p.js("__rd.some((x) => x.includes('_eli_x3'))"): raise TrialError("الثلاث طلعت (أو انقرت) قبل المراجعة")
    p.click(C + " .eli-go", "سد 🧒")
    pub(p, {"eliq": {"px~e37": 5, f"x3~px~e37~{s}": 5}}); n0 = len(p.ai_calls)
    p.click(C + " .eli-go", "🧒 بعد المراجعة"); p.wait(f"document.querySelectorAll('{C} .e3-t').length === 3", 5, "الثلاث شروحات ما طلعت")
    if len(p.ai_calls) != n0: raise TrialError("الشرح الجاهز راح للذكاء الاصطناعي")
    if p.js("__rd.filter((x) => x.includes('_eli_x3')).length") != 1: raise TrialError("لازم قراءة وحدة للجزء")
    R = p.js(f"[...document.querySelectorAll('{C} .e3-p')].map((x) => [x.querySelector('.e3-en').textContent, getComputedStyle(x.querySelector('.e3-en')).direction, x.querySelector('.e3-ar').textContent])")
    if len(R) != 3 or any(r[1] != "ltr" for r in R) or R[0][0] != "blocks trialase": raise TrialError(f"شكل النقاط غلط: {R}")
    if not p.js(f"[...document.querySelectorAll('{C} .e3-ar')].some((x) => [...x.querySelectorAll('bdi[dir=ltr]')].some((b) => b.textContent.includes('trialmycin')))"): raise TrialError("المصطلح الإنگليزي داخل الشرح العراقي مو معزول")
    if "⚡ ثلاث شروحات" not in (p.text(C + " .eli-ft") or ""): raise TrialError("سطر «إذا يختلف ويا الملزمة» ناقص")
    p.click(f"{C} .e3-t[data-k=c]", "٣ بعين الامتحان"); p.wait(f"(document.querySelector('{C} .e3-b') || {{}}).textContent?.includes('الفخ')", 3, "التبويب ٣ ما تبدّل")
    if p.js(f"document.querySelector('{C} .e3-t[data-k=c]').getAttribute('aria-selected')") != "true": raise TrialError("التبويب المختار ما تأشّر")
    p.click(C + " .eli-go", "سد"); p.click(C + " .eli-go", "فتح ثاني")
    p.wait(f"(document.querySelector('{C} .e3-b') || {{}}).textContent?.includes('الفخ')", 3, "الاختيار ما انحفظ")
    p.B.cdp.call("Emulation.setDeviceMetricsOverride", {"width": 360, "height": H, "deviceScaleFactor": 2, "mobile": True}, p.sid); p.pump(0.3); p.no_scroll("🧒×3 360px")
    p.shot("e3")

# 🌐 «ترجملي» (🏛️ المنصة 23/12، م26): محتوى مخترع — «trialolol/trialase» مو أدوية
TRL_G = "Trialolol usually decreases trialase in platelets by 25%"
TRL_OK = {TRL_G: "الـ Trialolol عادةً يقلل الـ trialase بالـ platelets بنسبة 25%", "Not given with trialmycin": "ما ينطي ويا trialmycin",
          "The effect lasts 7–10 days": "التأثير يبقى 7–10 أيام", "May cause trialemia in children": "ممكن يسبب trialemia عند الأطفال",
          "Which drug is given first?": "يا دوا ينطي أول؟", "It is given before surgery": "ينطي قبل العملية", "It stops the trial attack": "يوگّف الـ trial attack", "Blocks trialase in the liver → low trialemia": "يحجب الـ trialase بالكبد → trialemia قليلة"}
TRL_BAD = {"The effect lasts 7–10 days": "التأثير يبقى 7–12 يوم", "May cause trialemia in children": "ممكن يسبب trialosis عند الأطفال"}   # رقم غلط · مصطلح متبدّل
TRL_NEVER = {"Contraindicated in trialosis with low trialase": "ينطي بالحالات الشديدة"}   # غلط بالمرتين ← السطر يبقى إنگليزي
def fake_trl(txt):
    again = "rejected by the automatic CHECK" in txt; out = {}
    for n, l in re.findall(r"^(\d+)\. (?:\[[^\]]*\] )?(.*)$", txt, re.M):
        l = l.replace("*", "").strip(); out[n] = TRL_NEVER.get(l) or (None if again else TRL_BAD.get(l)) or TRL_OK.get(l, "تجربة")
    return json.dumps({"x": out}, ensure_ascii=False)
@journey("trl", "🌐 «ترجملي» بوضع الامتحان: 🔊 🌐 🧒 بسطر واحد (360/390) ← بطاقة جاهزة تطلع فوراً (قراءة وحدة، ولا ذكاء اصطناعي) والمصطلحات إنگليزي ← بطاقة مو جاهزة: مصطلح متبدّل ورقم غلط ينرفضون وينعادون، وتنحفظ ← سطر ما يعبر يبقى إنگليزي ← 🧒 و🌐 سوا وكل وحدة تنسد لحالها ← «خبّي الأجوبة» ← جدول وMCQ ← بدون نت ← برّا الخانة ماكو ← فحص المصطلحات (trcheck)")
def j_trl(B, ctx):
    p = Page(B, ctx); login(p, "student"); A = "#pxapp"
    t0 = datetime.now(BG); D0 = th_trial(t0.strftime("%Y-%m-%d"), (t0 + timedelta(days=1)).strftime("%Y-%m-%d")); D0["id"] = "tr7"; D0.pop("plans")
    I = [{"id": "a1", "n": "Trialolol", "moa": TRL_G, "u": ["Trialemia", "Not given with trialmycin"]}, {"id": "a2", "n": "Trialcillin", "moa": "The effect lasts 7–10 days", "u": ["May cause trialemia in children"]},
         {"id": "a3", "n": "Trialazole", "moa": ["It is given before surgery", "Blocks trialase in the liver → low trialemia"], "u": ["It stops the trial attack", "Contraindicated in trialosis with low trialase"]}, {"id": "a4", "n": "Trialidine", "u": ["Trialemia", "Trialosis"]}]
    D0["items"] = [{"t": "ta", "i": "Trial clue that is not on the card.", **x} for x in I]; D0["topics"][0]["sec"] = [["Trial part", ["a1", "a2", "a3", "a4"]]]
    D0["mcq"] = [{"id": "q1", "t": "ta", "q": "Which drug is given first?", "o": ["Trialolol", "Trialcillin"], "a": 0, "x": "It is given before surgery", "src": "ty"}]; D0["mps"] = {"ty": {"n": "Trial file Y", "d": "Trial Y"}}
    seed(p, "qbank/_px_tr7", D0)
    seed(p, "qbank/_eli_tr.px.tr7", {"v": 5, "items": {"i:a1": {"t": ["", TRL_OK[TRL_G], "", TRL_OK["Not given with trialmycin"]], "h": "x", "m": "trial", "g": 3, "r": 1}}})
    pub(p, {"eliq": {"tr~px~tr7": 5}})
    p.js("(async () => { const { S } = await import('/js/state.js'), g = S.api.get.bind(S.api); window.__rd = []; S.api.get = (x) => { __rd.push(x); return g(x); }; (await import('/js/pathx.js')).open('tr7', 'learn:ta'); return 1; })()")
    C = lambda i: f"{A} #pk-lrn [data-id={i}]"
    p.wait(f"document.querySelectorAll('{A} #pk-lrn .pk-it .trl-go').length === 4", 12, "زر 🌐 ما طلع بالبطاقات")
    for w in (360, 390):   # الصف سطر واحد بترتيبه: 🔊 🌐 🧒
        p.B.cdp.call("Emulation.setDeviceMetricsOverride", {"width": w, "height": H, "deviceScaleFactor": 2, "mobile": True}, p.sid); p.pump(0.3); p.no_scroll(f"صف 🌐 {w}px")
        bad = p.js(f"""[...document.querySelectorAll('{A} .eli-row')].filter((r) => r.offsetParent).map((r) => {{ const k = [...r.children].map((x) => x.className.split(' ')[0]).join(' '), y = [...r.children].filter((x) => !x.classList.contains('pt-go')).map((x) => Math.round(x.getBoundingClientRect().top));   // 🎯 يجوز ينزل لسطر ثاني بالتلفون الضيق
            return k !== 'spk-go trl-go eli-go pt-go' ? k : Math.max(...y) - Math.min(...y) > 3 ? 'سطرين ' + y : ''; }}).filter(Boolean)[0] || ''""")
        if bad: raise TrialError(f"صف 🔊 🌐 🧒 بعرض {w}: {bad}")
    p.shot("trl_row"); n0 = len(p.ai_calls)
    # جاهزة للدفعة: فوراً، بلا ذكاء اصطناعي، وقراءة وحدة
    p.click(C("a1") + " .trl-go", "🌐 ترجملي"); p.wait(f"(document.querySelector('{C('a1')} .trl-b') || {{}}).textContent.includes('عادةً يقلل')", 3, "الترجمة الجاهزة ما طلعت")
    t = p.text(C("a1") + " .trl-card") or ""
    if "Trialemia" not in t or "ما ينطي ويا trialmycin" not in t or "مثل ما بالنص" not in t or "جاهزة" not in t or "Trial clue" in t: raise TrialError(f"بطاقة الترجمة الجاهزة ناقصة: {t[:200]}")
    if not p.js(f"[...document.querySelectorAll('{C('a1')} .trl-b bdi[dir=ltr]')].some((b) => b.textContent.includes('trialase')) && !!document.querySelector('{C('a1')} .trl-card .eli-flag')"): raise TrialError("المصطلحات مو معزولة أو ماكو «👎 غلط؟»")
    if len(p.ai_calls) != n0: raise TrialError("الترجمة الجاهزة راحت للذكاء الاصطناعي")
    p.no_scroll("بطاقة 🌐"); p.shot("trl_ready")
    # مو جاهزة: الغلط ينرفض وينعاد
    p.click(C("a2") + " .trl-go", "🌐 (مو جاهزة)"); p.wait(f"(document.querySelector('{C('a2')} .trl-b') || {{}}).textContent.includes('7–10 أيام')", 12, "الترجمة الجديدة ما طلعت مضبوطة")
    t = p.text(C("a2") + " .trl-card") or ""
    if "trialosis" in t or "7–12" in t or "trialemia" not in t: raise TrialError(f"مصطلح متبدّل أو رقم غلط عبر الفحص: {t[:200]}")
    if len(p.ai_calls) != n0 + 2: raise TrialError(f"المرفوض ما انعاد مرة وحدة ({len(p.ai_calls) - n0} طلب)")
    if not all("Trialcillin" in x and "real medical and scientific terms stay in English" in x for x in p.ai_posts[-2:]) or "Trial clue" in p.ai_posts[-2]: raise TrialError("طلب الترجمة: التعليمات أو النص غلط")
    p.shot("trl_new"); p.click(C("a2") + " .trl-x", "✕")
    if p.js(f"!!document.querySelector('{C('a2')} .trl-card') || document.querySelector('{C('a2')} .trl-go').classList.contains('on')"): raise TrialError("✕ ما سد الترجمة")
    p.click(C("a2") + " .trl-go", "🌐 مرة ثانية"); p.wait(f"(document.querySelector('{C('a2')} .trl-b') || {{}}).textContent.includes('7–10 أيام')", 4, "المحفوظ ما فتح")
    if len(p.ai_calls) != n0 + 2: raise TrialError("اللي انترجم قبل انطلب مرة ثانية")
    # سطر ما يعبر بالمرتين ← إنگليزي، والباقي مترجم
    p.click(C("a3") + " .trl-go", "🌐 (سطر ما يعبر)"); p.wait(f"document.querySelector('{C('a3')} .trl-en')", 12, "السطر اللي ما عبر ما بقى إنگليزي")
    t = p.text(C("a3") + " .trl-card") or ""
    if "Contraindicated in trialosis" not in t or "الشديدة" in t or "قبل العملية" not in t or "بقى بالإنگليزي" not in t: raise TrialError(f"السطر المرفوض: {t[:240]}")
    if "بالكبد ← trialemia" not in t: raise TrialError(f"سهم «يؤدي إلى» لازم ينقلب بالسطر العربي (وإلا يقرا بالعكس): {t[:240]}")
    p.shot("trl_line"); n1 = len(p.ai_calls)
    p.click(C("a4") + " .trl-go", "🌐 (كله مصطلحات)"); p.wait(f"(document.querySelector('{C('a4')} .trl-b') || {{}}).textContent.includes('مصطلحات')", 4, "كارت كله مصطلحات بلا رسالة")
    if len(p.ai_calls) != n1: raise TrialError("كارت كله مصطلحات راح للذكاء الاصطناعي")
    # 🧒 و🌐 سوا، وكل وحدة تنسد لحالها
    p.click(C("a1") + " .eli-go", "🧒"); p.wait(f"document.querySelector('{C('a1')} .eli-card') && document.querySelector('{C('a1')} .trl-card')", 6, "🧒 سد الترجمة أو ما فتح")
    p.shot("trl_both"); p.click(C("a1") + " .eli-card .eli-x", "✕ الشرح")
    if p.js(f"!!document.querySelector('{C('a1')} .eli-card') || document.querySelector('{C('a1')} .eli-go').classList.contains('on') || !document.querySelector('{C('a1')} .trl-card')"): raise TrialError("✕ الشرح لازم يسد الشرح بس")
    p.click(C("a1") + " .trl-go", "🌐 يسد")
    if p.js(f"!!document.querySelector('{C('a1')} .trl-card')"): raise TrialError("الدوسة الثانية ما سدت الترجمة")
    rd = [x for x in p.js("window.__rd") if "_eli_tr." in x]
    if rd != ["qbank/_eli_tr.px.tr7"]: raise TrialError(f"قراءات الترجمة الجاهزة لازم وحدة: {rd}")
    p.js("(() => { const c = document.querySelector('#pxapp #pk-hd'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); return 1; })()")
    if p.js(f"[...document.querySelectorAll('{A} #pk-lrn .trl-go, {A} #pk-lrn .trl-card')].some((b) => b.offsetParent)"): raise TrialError("🌐 بان ويا «خبّي الأجوبة»")
    p.js("(() => { const c = document.querySelector('#pxapp #pk-hd'); c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); return 1; })()")
    # MCQ: الجواب ما ينكشف قبل، وبعده السؤال ينترجم
    p.js("(async () => { (await import('/js/pathx.js')).open('tr7', 'mcq:ta'); return 1; })()"); p.wait(f"document.querySelector('{A} .px-mq .qz-o')", 8, "سؤال MCQ ما طلع")
    # 🌐 قبل الجواب (حسن 30/12 — DECODE): ترجمة السؤال والخيارات بس (بلا الجواب ولا الشرح)
    if p.js(f"[...document.querySelectorAll('{A} .trl-go')].some((b) => !b.closest('.qz-qs'))"): raise TrialError("🌐 قبل جواب الـ MCQ لازم على السؤال بس")
    if "Correct" in (p.js(f"(document.querySelector('{A} .qz-qs') || {{dataset: {{}}}}).dataset.eliText || ''") or ""): raise TrialError("ترجمة ما قبل الجواب بيها الجواب")
    p.js(f"document.querySelector('{A} .qz-o').click(); 1"); p.wait(f"document.querySelector('{A} .qz-x .trl-go')", 6, "🌐 ما طلع بعد الجواب"); p.click(f"{A} .qz-x .trl-go", "🌐 السؤال")
    p.wait(f"(document.querySelector('{A} .qz-x .trl-b') || {{}}).textContent.includes('يا دوا ينطي أول؟')", 12, "ترجمة السؤال ما طلعت"); p.shot("trl_mcq")
    # بدون نت: الجاهز والمحفوظ يفتحون، والجديد يگول ليش
    p.js("(async () => { (await import('/js/pathx.js')).open('tr7', 'learn:ta'); return 1; })()"); p.wait(f"document.querySelector('{C('a1')} .trl-go')", 8, "القسم ما انفتح مرة ثانية")
    p.offline(True); p.js("window.dispatchEvent(new Event('offline')); 1"); p.pump(0.3)
    p.click(C("a1") + " .trl-go", "🌐 بدون نت"); p.wait(f"(document.querySelector('{C('a1')} .trl-b') || {{}}).textContent.includes('عادةً يقلل')", 4, "الجاهز ما فتح بدون نت")
    p.click(f"{A} .pk-big .trl-go", "🌐 مو محفوظ بدون نت"); p.wait(f"/نت|مصطلحات/.test((document.querySelector('{A} .pk-big .trl-b') || {{}}).textContent)", 5, "بدون نت بلا رسالة")
    p.offline(False); p.js("window.dispatchEvent(new Event('online')); 1")
    p.js("(async () => { (await import('/js/pathx.js')).close(); return 1; })()"); p.wait("!document.querySelector('#pxapp')", 6, "الخانة ما انسدت")
    p.js("(() => { document.body.insertAdjacentHTML('beforeend', '<p data-eli id=\"trlx\">Trial outside text.</p>'); return 1; })()"); p.wait("document.querySelector('#trlx .eli-go')", 6, "🧒 ما طلع برّا الخانة"); p.pump(0.3)
    if p.js("!!document.querySelector('#trlx .trl-go')"): raise TrialError("🌐 طلع برّا وضع الامتحان (أصغر تجربة = الخانة بس)")
    # 🔒 م16: الفحص نفسه — [السطر، الترجمة، المتوقع]
    V = [[TRL_G, TRL_OK[TRL_G], ""], ["1. Trial factor: trialase in the platelets", "1. Trial factor: الـ trialase بالـ platelets", ""], ["2. Trial factor: trialase in the platelets", "الـ trialase بالـ platelets", ""], ["Blood flow: the trial intestine receives more blood flow than the stomach", "جريان الدم (Blood flow): الأمعاء يوصلها دم أكثر من المعدة", ""], ["The intestine has about 1000-fold the surface area", "الأمعاء مساحتها تقريباً 1000 مرة", ""], [TRL_G, "الـ Trialolol يقلل الـ trialase بالـ platelets بنسبة 25%", "q"], [TRL_G, "الـ Trialolol عادةً يزيد الـ trialase بالـ platelets بنسبة 25%", "q"], [TRL_G, "الـ Trialolol عادةً يقلل الـ trialase بالـ platelets بنسبة 20%", "num"],
         [TRL_G, "الـ Trialolol عادةً يقلل الـ trialose بالـ platelets بنسبة 25%", "alien"], [TRL_G, "الدوا عادةً يقلل الإنزيم بالصفيحات بنسبة 25%", "keep"], ["Not given with trialmycin", "ينطي ويا trialmycin", "q"],
         ["The basic trial stain colours trialase red", "الـ basic stain يلوّن الـ trialase بالأحمر", "phrase"], ["Given to trial patients except with trialemia", "ينطي للـ trial patients ويا trialemia", "q"], ["It is only given before surgery", "ينطي بعد العملية", "q"], ["It relaxes the trial muscle", "يسوي ارترخاء بالـ trial muscle", "slip"], ["It relaxes the trial muscle", "يرخي الـ trial muscle", ""]]
    bad = p.js(f"(async () => {{ const T = await import('/js/trcheck.js'); return {json.dumps(V, ensure_ascii=False)}.map(([a, b, w]) => {{ const c = T.line({{ v: a }}, b).code.map((x) => x.replace(/[+-]$/, '')); return (w ? c.includes(w) : !c.length) ? '' : `${{w || 'ok'}} ← ${{c.join('+') || 'ok'}}: ${{b}}`; }}).filter(Boolean); }})()")
    if bad: raise TrialError(f"فحص الترجمة: {bad}")
    p.errors("ترجملي")

@journey("ptx", "🎯 «أشّر واشرح» بخانة الامتحان: زر 🎯 بصف 🧒 ← الدائرة تطلع ← تحريكها لكلمة (السهم فوگ الإصبع) = الكلمة تتأشّر ← سحبها لكلمة ثانية = الجزء كله ← شرح 🧒 للجزء بالذات ويا جملته (طلب واحد) ← ✕ يطلّع ← تنسد ويا الخانة ← 360px")
def j_ptx(B, ctx):
    p = Page(B, ctx); login(p, "student"); A = "#pxapp"
    t0 = datetime.now(BG); D0 = th_trial(t0.strftime("%Y-%m-%d"), (t0 + timedelta(days=1)).strftime("%Y-%m-%d")); D0["id"] = "pt1"; D0.pop("plans", None)
    D0["items"][0]["moa"] = "Trial drug a1 blocks the trialase pump in the trial cells"
    seed(p, "qbank/_px_pt1", D0)
    p.js("(async () => { (await import('/js/pathx.js')).open('pt1', 'learn:ta'); return 1; })()")
    C = f"{A} #pk-lrn [data-id=a1]"
    p.wait(f"document.querySelector('{C} .pt-go')", 12, "زر 🎯 ما طلع بصف 🧒")
    for w in (360, 390):
        B.cdp.call("Emulation.setDeviceMetricsOverride", {"width": w, "height": H, "deviceScaleFactor": 2, "mobile": True}, p.sid); p.pump(0.3); p.no_scroll(f"صف 🎯 {w}px")
    p.js(f"document.querySelector('{C}').scrollIntoView({{block: 'start'}}); document.querySelector('{A} #pxk').scrollTop -= 70; 1"); p.pump(0.3)
    p.click(f"{C} .pt-go", "🎯 أشّر"); p.wait("document.querySelector('#ptx.on .pt-mk') && document.querySelector('#ptx .pt-msg').textContent.includes('أول كلمة')", 4, "الدائرة ما طلعت")
    def wpos(word):   # مركز كلمة بالشاشة
        return p.js(f"""(() => {{ const w = {json.dumps(word)}, it = document.createTreeWalker(document.querySelector('{C}'), NodeFilter.SHOW_TEXT); let n;
            while ((n = it.nextNode())) {{ const i = n.data.indexOf(w); if (i >= 0) {{ const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + w.length); const q = r.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }} }} return null; }})()""")
    def drag(to):
        mk = p.js("(() => { const m = document.querySelector('#ptx .pt-mk').getBoundingClientRect(); return [m.left, m.top]; })()")
        x, y = mk; tx, ty = to[0], to[1] + 46
        mv = lambda t, a, b: B.cdp.call("Input.dispatchMouseEvent", {"type": t, "x": a, "y": b, "button": "left", "buttons": 1 if t != "mouseReleased" else 0, "clickCount": 1}, p.sid)
        mv("mousePressed", x, y)
        for k in range(1, 9): mv("mouseMoved", x + (tx - x) * k / 8, y + (ty - y) * k / 8); p.pump(0.03)
        mv("mouseReleased", tx, ty); p.pump(0.3)
    a = wpos("trialase"); p.js(f"document.querySelector('{A} #pxk').scrollTop += {a[1] if a else 0} - innerHeight / 2; 1"); p.pump(0.3); a = wpos("trialase"); b = wpos("pump")
    if not a or not b: raise TrialError("كلمات التجربة ما بانت بالبطاقة")
    drag(a)
    if not p.js("document.querySelectorAll('#ptx .pt-hl i').length >= 1 && !document.querySelector('#ptx .pt-ex').hidden"): raise TrialError("الكلمة ما تأشّرت بعد ما شلت الدائرة عليها")
    p.shot("ptx_word"); n0 = len(p.ai_calls)
    drag(b)
    p.wait("document.querySelector('#eli-pop .eli-src') && !document.querySelector('#ptx')", 6, "الشرح ما انفتح بعد التأشير")
    src = p.text("#eli-pop .eli-src") or ""
    if "trialase pump" not in src or "Trial drug a1 blocks" in src: raise TrialError(f"فوگ الشرح لازم الجزء المأشّر بس: {src}")
    p.wait(f"{len(p.ai_calls)} > {n0}", 8, "الشرح ما انطلب")
    if len(p.ai_calls) - n0 != 1 or "does not understand it: «trialase pump»" not in p.ai_posts[-1] or "Sentence: Trial drug a1 blocks the trialase pump" not in p.ai_posts[-1]: raise TrialError("طلب الشرح لازم واحد، بالجزء وجملته")
    p.shot("ptx_pop"); p.js("document.querySelector('#eli-pop .eli-scr').click(); 1"); p.pump(0.4)
    p.click(f"{C} .pt-go", "🎯 مرة ثانية"); p.wait("document.querySelector('#ptx.on')", 4, "الدائرة ما طلعت مرة ثانية")
    p.click("#ptx .pt-x", "✕"); p.wait("!document.querySelector('#ptx')", 4, "✕ ما طلّع من التأشير")
    p.click(f"{C} .pt-go", "🎯 وبعدين تنسد الخانة"); p.wait("document.querySelector('#ptx.on')", 4, "الدائرة ما طلعت")
    p.js("(async () => { (await import('/js/pathx.js')).close(); return 1; })()"); p.wait("!document.querySelector('#pxapp') && !document.querySelector('#ptx')", 6, "الدائرة بقت بعد ما انسدت الخانة")
    p.errors("أشّر واشرح")

# 🧈 «الزبدة» (🏛️ المنصة 23/12، م26): محتوى مخترع — الأسطر من البطاقة حرفياً، والجملة من الجاهز
def zb_trial():
    d = lambda n: (datetime.now(BG) + timedelta(days=n)).strftime("%Y-%m-%d")
    D0 = th_trial(d(0), d(1)); D0["id"] = "tz1"; D0["plan"] = [[d(0), ["ta"]], [d(1), ["tb"]]]; D0.pop("plans"); D0["topics"] = D0["topics"][:2]; D0["topics"][0]["n"] = "Trial alpha long section name"
    for t in D0["topics"]: t.pop("more", None); t.pop("sq", None)
    D0["mcq"] = [{"id": "zq1", "t": "ta", "q": "Trial past question one?", "o": ["Trial right one", "Trial wrong one"], "a": 0, "src": "ty", "n": "1"}]; D0["mps"] = {"ty": {"n": "Trial exam Y"}}
    k = lambda n, p, h=0: json.dumps([n, p] + ([h] if h else []))
    Z = {"v": 5, "ok": 1, "items": {
        "a1": {"z": "الـ Trial drug a1 يسد الـ Trial MoA، ويا Trial trap.", "k": [k(3, "Trial use a1 one", 2), k(2, "Trial MoA a1."), k(5, "An old line that changed")], "q": {"zq1": 3, "gone9": 3}},
        "a2": {"k": [k(4, "Trial use a2 two", 1)]}, "a3": {"z": "الـ Trial point a3 هو الأساس هنا.", "k": [k(0, "Trial drug a3", 3), k(1, "Trial definition a3.")]}, "b1": {"z": "الـ Trial MoA b1 أول شي.", "k": [k(2, "Trial MoA b1.")]}},
        "top": {"ta": [json.dumps(x) for x in (["a2", 4, "Trial use a2 two", 3], ["a1", 2, "Trial MoA a1."], ["a1", 6, "Changed line"], ["a4", 5, "Trial point a4"], ["a3", 0, "Trial drug a3", 2])], "tb": [json.dumps(["b1", 2, "Trial MoA b1."])]}}
    return D0, Z
@journey("zbda", "🧈 «الزبدة» بوضع الامتحان النظري (+ 🎯 أسئلة ممكنة من البطاقة): مادة ما تجهّزت = لا زر ولا قراءة ← الزر بصف 🔊 🌐 🧒 وبطاقته تحته (360/390) ← جملة + أسطر من البطاقة حرفياً ويا «🔁 إجت بأسئلة السنوات»، والسطر اللي تبدّل ما يطلع ← دوسة ثانية تسد ← «خبّي الأجوبة» ← زبدة القسم: الأول اللي إجا، الإخفاء، اسم البطاقة يفتحها والرجوع لنفس المكان ← كل الأقسام مفتوحة (بلا قفل) وليلة الامتحان ← قراءة وحدة وبدون نت ← العملي ما بيه ← فحص الجملة (gist)")
def j_zbda(B, ctx):
    A = "#pxapp"; D0, Z = zb_trial(); t0 = datetime.now(BG)
    def page(days):
        e = (t0 + timedelta(days=days)).strftime("%Y-%m-%d"); X = {"title": "Trial exams", "note": "", "exams": [{"week": 1, "title": "Trial Zb Exam", "start": e, "end": e, "all": True, "s": 9, "e": 11}]}
        p = Page(B, ctx); B.cdp.call("Page.addScriptToEvaluateOnNewDocument", {"source": FETCH_EXAMS_JS % json.dumps(X, ensure_ascii=False)}, p.sid); login(p, "student")
        seed(p, "qbank/_px_tz1", D0); seed(p, "qbank/_eli_zb.px.tz1", Z); sc = {"scopes": {f"{e}|Trial Zb Exam": {"secs": [], "note": "", "px": "tz1"}}}
        seed(p, "site/examScope", sc); p.js(f"(async () => {{ (await import('/js/state.js')).cSet('doc.site_examScope', {json.dumps(sc)}); return 1; }})()")
        p.js("(async () => { const { S } = await import('/js/state.js'), g = S.api.get.bind(S.api); window.__rd = []; S.api.get = (x) => { __rd.push(x); return g(x); }; return 1; })()"); return p
    go = lambda p, to: p.js(f"(async () => {{ (await import('/js/pathx.js')).open('tz1', '{to}'); return 1; }})()")
    p = page(4); C = lambda i: f"{A} #pk-lrn [data-id={i}]"; rd = lambda: [x for x in p.js("window.__rd") if "_eli_zb." in x]
    # مادة ما تجهّزت: لا زر ولا صف ولا قراءة
    go(p, "learn:ta"); p.wait(f"document.querySelector('{C('a1')}')", 12, "القسم ما انفتح"); p.pump(0.4)
    if p.js(f"!!document.querySelector('{A} .zb-go')") or rd(): raise TrialError(f"زر الزبدة أو قراءته طلعوا قبل ما تتجهّز المادة ({rd()})")
    go(p, "lab:ta"); p.wait(f"document.querySelector('{A} .pa-labh')", 8, "صفحة القسم"); 
    if p.js(f"!!document.querySelector('{A} #pk-hub') && document.querySelector('{A} #pk-hub').textContent.includes('الزبدة')"): raise TrialError("«زبدة القسم» طلعت قبل ما تتجهّز")
    zs = (lambda k: __import__("functools").reduce(lambda h, ch: (h * 31 + ord(ch)) % 1000003, k, 0) % 6)("a1")
    seed(p, f"qbank/_eli_zq.px.tz1.{zs}", {"v": 7, "ok": 1, "items": {"a1": {"qs": [{"q": "Trial possible question?", "o": ["Trial zq wrong", "Trial zq right", "Trial zq other"], "a": 1, "ln": 1}]}}})
    pub(p, {"eliq": {"zb~px~tz1": 5, f"zq~px~tz1~{zs}": 7}}); n0 = len(p.ai_calls)
    go(p, "learn:ta"); p.wait(f"document.querySelector('{C('a1')} .zb-go')", 8, "زر 🧈 ما طلع بالبطاقة"); p.wait("window.__rd.some((x) => x.includes('_eli_zb.'))", 6, "الجاهز ما انقرا")
    for w in (360, 390):
        p.B.cdp.call("Emulation.setDeviceMetricsOverride", {"width": w, "height": H, "deviceScaleFactor": 2, "mobile": True}, p.sid); p.pump(0.25); p.no_scroll(f"زر 🧈 {w}px")
        if p.js(f"[...document.querySelectorAll('{A} .zb-go')].some((b) => {{ const r = b.getBoundingClientRect(); return r.height > 40 || r.left < 0 || r.right > innerWidth; }})"): raise TrialError(f"زر 🧈 مكسور أو برّا الشاشة بعرض {w}")
    k = p.js(f"[...document.querySelector('{C('a1')} > .eli-row').children].map((x) => x.className.split(' ')[0]).join(' ')")
    if k != "spk-go trl-go eli-go zb-go pt-go": raise TrialError(f"🧈 مو بصف 🔊 🌐 🧒: {k}")
    p.click(C("a1") + " .zb-go", "🧈 الزبدة"); p.wait(f"document.querySelectorAll('{C('a1')} .zb .zb-l > li').length === 2", 4, "بطاقة الزبدة: سطرين (الثالث تبدّل نصه بالمحتوى فما يطلع)")
    t = p.text(C("a1") + " .zb") or ""
    if [x for x in ("من الأخير", "Trial use a1 one", "Trial MoA a1.", "×2", "حرفياً", "غلط؟") if x not in t] or "old line" in t or t.index("Trial use a1 one") > t.index("Trial MoA a1."): raise TrialError(f"بطاقة الزبدة ناقصة أو مو بترتيبها: {t[:220]}")
    if not p.js(f"[...document.querySelectorAll('{C('a1')} .zb-v')].every((v) => document.querySelector('{C('a1')} .pk-f:not(.zb *)') && [...document.querySelectorAll('{C('a1')} .pk-f')].some((f) => f.textContent.includes(v.textContent))) && !document.querySelector('{C('a1')} .zb-z')"): raise TrialError("أسطر الزبدة مو نفس أسطر البطاقة، أو رجعت الجملة المخلوطة")
    if p.js(f"(async () => (await import('/js/speak.js')).parts(document.querySelector('{C('a1')}')).some((x) => x.r && x.r.startContainer.parentElement.closest('.zb')))()"): raise TrialError("🔊 دا يقرا الزبدة ويا البطاقة (تنقرا مرتين)")
    # 🔁 السؤال نفسه تحت «إجت بأسئلة السنوات» (حسن 27/12): مسكّر أول، وينفتح بدوسة، حرفي ويا جوابه ومصدره (والسؤال اللي مو بالمحتوى ما يطلع)
    qd = p.js(f"(() => {{ const d = document.querySelectorAll('{C('a1')} .zb .zb-qd'); if (d.length !== 1 || d[0].open) return null; d[0].querySelector('summary').click(); return [d[0].open, d[0].querySelectorAll('.zb-qs > li').length, d[0].textContent, d[0].querySelectorAll('.zb-qo > li').length, d[0].querySelectorAll('.zb-qo > .zb-qa').length]; }})()")
    if not qd or not qd[0] or qd[1] != 1 or qd[3] < 2 or qd[4] != 1 or not all(w in qd[2] for w in ("Trial past question one?", "Trial right one ✓", "Trial exam Y", "شوف السؤال")): raise TrialError(f"السؤال تحت «إجت بأسئلة السنوات» ما طلع صح: {qd}")
    zq = p.js(f"(() => {{ const z = document.querySelector('{C('a1')} .zb .zb-zq'); if (!z) return null; const d = z.querySelector('.zb-za'); const hid = !d.open; d.querySelector('summary').click(); return [hid, z.querySelectorAll('.zb-qo > li').length, z.textContent, d.open]; }})()")
    if not zq or not zq[0] or zq[1] != 3 or not zq[3] or not all(w in zq[2] for w in ("Trial possible question?", "b. Trial zq right ✓", "مو أسئلة سنوات")) or "راح تجي" in zq[2]: raise TrialError(f"🎯 «أسئلة ممكنة» بالزبدة ما طلعت صح (الجواب لازم يبقى مخفي لحد «اكشف»): {zq}")
    p.no_scroll("بطاقة 🧈"); p.shot("zb_card"); p.js(f"document.querySelector('{C('a1')} .zb .zb-zq').scrollIntoView({{block: 'center'}})"); p.shot("zb_zq"); p.click(C("a1") + " .zb-go", "🧈 يسد")
    if p.js(f"!!document.querySelector('{C('a1')} .zb') || document.querySelector('{C('a1')} .zb-go').classList.contains('on')"): raise TrialError("الدوسة الثانية ما سدت الزبدة")
    p.click(C("a1") + " .zb-go", "🧈"); p.wait(f"(document.querySelector('{C('a1')} > .eli-row') || {{}}).nextElementSibling.classList.contains('zb')", 4, "بطاقة 🧈 مو تحت الصف"); p.click(C("a1") + " .zb-x", "✕")
    if p.js(f"!!document.querySelector('{C('a1')} .zb') || document.querySelector('{C('a1')} .zb-go').classList.contains('on')"): raise TrialError("✕ ما سد الزبدة")
    p.click(C("a2") + " .zb-go", "🧈 (بلا جملة)"); p.wait(f"document.querySelectorAll('{C('a2')} .zb li').length === 1 && !document.querySelector('{C('a2')} .zb-z')", 4, "بطاقة بلا جملة: السطر وحده")
    p.click(C("a3") + " .zb-go", "🧈 (العنوان جواب)"); p.wait(f"document.querySelectorAll('{C('a3')} .zb li').length === 2", 4, "بطاقة عنوانها جواب سؤال")
    if "العنوان نفسه جواب" not in p.text(C("a3") + " .zb li"): raise TrialError("سؤال جوابه عنوان البطاقة ما انكتب عليه")
    hide = lambda v: p.js(f"(() => {{ const c = document.querySelector('{A} #pk-hd'); c.checked = {v}; c.dispatchEvent(new Event('change', {{ bubbles: true }})); return 1; }})()")
    blur = lambda q: p.js(f"getComputedStyle(document.querySelector(`{q}`)).filter")
    hide("true"); p.pump(0.3)
    if p.js(f"[...document.querySelectorAll('{A} #pk-lrn .zb-go, {A} #pk-lrn .zb')].some((b) => b.offsetParent)"): raise TrialError("🧈 بان ويا «خبّي الأجوبة» (لازم يختفي مثل 🧒 و🌐)")
    hide("false")
    # 📄 زبدة القسم
    go(p, "lab:ta"); p.wait(f"document.querySelector('{A} #pk-hub')", 8, "«📌 المهم للامتحان» مو بصفحة القسم"); p.click(f"{A} #pk-hub", "📌 المهم · القسم"); p.wait(f"document.querySelector('{A} [data-go=\"zb:ta\"]')", 8, "«الزبدة» مو بـ«المهم» القسم"); p.click(f'{A} [data-go="zb:ta"]', "🧈 زبدة القسم"); p.wait(f"document.querySelectorAll('{A} .zb-p > li').length === 4", 8, "زبدة القسم: 4 أسطر (الخامس تبدّل)")
    t = p.text(f"{A} #pxk") or ""
    if [x for x in ("شنو أحفظ من الأخير", "Trial use a2 two", "×3", "الملزمة كلها", "Trial drug a4") if x not in t] or "مختبر" in t or "راح تجي" in t or not (t.index("Trial use a2 two") < t.index("Trial MoA a1.") < t.index("Trial point a4")): raise TrialError(f"صفحة زبدة القسم: {t[:260]}")
    p.no_scroll("زبدة القسم"); p.shot("zb_sec"); hide("true"); p.pump(0.3)
    if p.js(f"document.querySelectorAll('{A} .zb-p > li:nth-child(4) .zb-v').length"): raise TrialError("سطر العنوان انكتب مرتين بزبدة القسم")
    if "blur" not in blur(f"{A} .zb-p .zb-v") or "blur" in blur(f"{A} .zb-p .zb-n"): raise TrialError("الإخفاء: السطر يختفي واسم البطاقة يبقى")
    p.shot("zb_hide"); hide("false")
    p.js(f"document.querySelector('{A} .zb-p > li:nth-child(3) .zb-n').scrollIntoView({{ block: 'center' }}); 1"); p.pump(0.2); y0 = p.js(f"document.querySelector('{A} #pxk').scrollTop")
    p.click(f"{A} .zb-p > li:nth-child(3) .zb-n", "اسم البطاقة"); p.wait(f"document.querySelector('{C('a4')}')", 6, "البطاقة ما انفتحت"); p.pump(0.5)
    r = p.js(f"(() => {{ const r = document.querySelector('{C('a4')}').getBoundingClientRect(); return [Math.round(r.top), innerHeight]; }})()")
    if not -5 <= r[0] <= r[1] * 0.6: raise TrialError(f"البطاقة انفتحت بس مو بمكانها ({r})")
    p.click(f"{A} .stn-back", "رجوع"); p.wait(f"document.querySelectorAll('{A} .zb-p > li').length === 4", 6, "الرجوع ما رجع للزبدة"); p.pump(0.4)
    if abs(p.js(f"document.querySelector('{A} #pxk').scrollTop") - y0) > 8: raise TrialError("الرجوع من البطاقة ما رجع لنفس المكان")
    # 🔓 بلا قفل (حسن 27/12): القسم الثاني ينفتح بيوم الدراسة هم
    if "🔒" in (p.text(f"{A} .zb-tabs") or ""): raise TrialError("القفل انشال: ولا 🔒 بأقسام الزبدة")
    p.click(f"{A} .zb-tabs [data-zk=tb]", "القسم الثاني"); p.wait(f"(document.querySelector('{A} .zb-p') || {{}}).textContent && document.querySelector('{A} .zb-p').textContent.includes('Trial MoA b1.')", 8, "زبدة القسم الثاني لازم تنفتح (بلا قفل)")
    if rd() != ["qbank/_eli_zb.px.tz1"]: raise TrialError(f"قراءات الزبدة لازم وحدة: {rd()}")
    if len(p.ai_calls) != n0: raise TrialError("الزبدة راحت للذكاء الاصطناعي من التلفون")
    # بدون نت: الذاكرة تنمسح (تحديث الصفحة) والمحفوظ بالتلفون يفتح
    p.offline(True); p.js("window.dispatchEvent(new Event('offline')); 1"); p.js("(async () => { (await import('/js/trl.js')).forget(); return 1; })()"); go(p, "zb:ta"); p.wait(f"document.querySelectorAll('{A} .zb-p > li').length === 4", 8, "الزبدة ما فتحت بدون نت")
    p.offline(False); p.js("window.dispatchEvent(new Event('online')); 1")
    # العملي (مو mcq): ولا زر
    seed(p, "qbank/_px_tr9", {**PX_TRIAL, "id": "tr9"}); pub(p, {"eliq": {"zb~px~tz1": 5, "zb~px~tr9": 5}}); p.js("(async () => { (await import('/js/pathx.js')).open('tr9', 'learn:' + 'cell'); return 1; })()"); p.wait(f"document.querySelector('{A} .pk-it')", 10, "خانة العملي ما انفتحت")
    if p.js(f"!!document.querySelector('{A} .zb-go')"): raise TrialError("🧈 طلع بالعملي (أصغر تجربة = النظري بس)")
    p.errors("الزبدة")
    # ليلة الامتحان: نفس الشي
    p = page(1); pub(p, {"eliq": {"zb~px~tz1": 5}}); go(p, "zb:tb"); p.wait(f"(document.querySelector('{A} .zb-p') || {{}}).textContent && document.querySelector('{A} .zb-p').textContent.includes('Trial MoA b1.')", 12, "ليلة الامتحان: زبدة القسم الثاني لازم مفتوحة"); p.shot("zb_eve"); p.errors("الزبدة ليلة الامتحان")
    # 🔒 م16: فحص الجملة — [الجملة، المتوقع]
    L = ["Trialolol usually reduces trialase in platelets by 25%", "Not given with trialmycin", "Trialemia"]
    V = [["الـ Trialolol عادةً يقلل الـ trialase بالـ platelets بنسبة 25%", ""], ["الـ Trialolol يزيد الـ trialase بالـ platelets بكل الحالات", "dir"], ["الـ Trialolol يقلل الـ trialase بالـ platelets بنسبة 40%", "num"], ["الـ Trialolol يقلل الـ aspirinase بالـ platelets كلها", "alien"], ["الـ platelets trialase تتأثر بهالدوا بشكل واضح", "phrase"], ["Trialolol reduces trialase", "ar"], ["الـ Trialolol أحسن دوا للـ Trialemia بكل المرضى", "dir"], ["", "empty"]]
    bad = p.js(f"(async () => {{ const T = await import('/js/trcheck.js'); return {json.dumps(V, ensure_ascii=False)}.map(([z, w]) => {{ const c = T.gist('Trialolol', {json.dumps(L)}, z).code; return (w ? c.includes(w) : !c.length) ? '' : `${{w || 'ok'}} ← ${{c.join('+') || 'ok'}}: ${{z}}`; }}).filter(Boolean); }})()")
    if bad: raise TrialError(f"فحص جملة الزبدة: {bad}")

# 🔁 «راجع قبل ما تكمل» (📚 الدراسة 17/12، م26): خانة بيها cr: 1 — نفس محتوى tr1 المخترع
@journey("px", "🔬 خانة امتحان الأمراض العملي: بطاقة «مهم هسة» والزون ← الخانة (الجاهزية والخطوة الجاية) ← المختبر ← «اقرأ المختبر» (الفكرة الكبيرة، الحالات بترتيبها، الجداول، فهمتها، خبّي الأجوبة) ← Spot (الغلط يرجع) ← البطاقات ← قارن وميّز و«هاي لو هاي؟» ← المهم بس ← جولة سريعة ← الخطة ← تفاصيل الامتحان ← Short essay (← دفتر أغلاطي) ← اللي ما عرفتها ← ⭐ Commons (أسئلة السنوات: تمرين، اقرأها كلها، الحالة وأسئلتها، الورقة بالقاعة · الحالات الشائعة) ← تمارين سريعة ← راجع أغلاطك ← 🏛️ قاعة الامتحان (12 سؤال على الداتا شو: 8 Histo + 4 Hemato، تتبدّل وحدها، طلعة ورجعة، تسليم) ويا «🤖 صحّحلي» و«على راحتي» والنسخة البسيطة ← من «مادة الامتحان»، والبطاقة تختفي 2 الظهر")
def j_px(B, ctx):
    t0 = datetime.now(BG); d3 = (t0 + timedelta(days=3)).strftime("%Y-%m-%d")
    X = {"title": "Trial exams", "note": "", "exams": [{"week": 1, "title": "Trial Path Practical", "start": d3, "end": d3, "all": True, "s": 9, "e": 14, "t": "Trial: 9:00 (مبدئي)", "ts": "Trial 9:00"}]}
    p = Page(B, ctx); B.cdp.call("Page.addScriptToEvaluateOnNewDocument", {"source": FETCH_EXAMS_JS % json.dumps(X, ensure_ascii=False)}, p.sid)
    login(p, "student"); seed(p, "qbank/_px_tr1", PX_TRIAL)
    sc = {"scopes": {f"{d3}|Trial Path Practical": {"secs": [], "note": "Trial note", "fmt": [{"i": "✍️", "t": "Trial format line"}], "px": "tr1"}}}
    seed(p, "site/examScope", sc); p.js(f"(async () => {{ (await import('/js/state.js')).cSet('doc.site_examScope', {json.dumps(sc)}); return 1; }})()")
    p.click('[data-tab="info"]'); view_ready(p, "دراستي"); p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية")
    p.wait("document.querySelector('#pxcard .pk-card') && document.querySelectorAll('#pxcard .pk-cl i').length === 7", 12, "بطاقة «خانة امتحان الأمراض» ما طلعت بالرئيسية (ويا المختبرات السبعة)")
    p.js("(() => { document.getElementById('pxcard').scrollIntoView({ block: 'center' }); return 1; })()"); p.pump(0.3); p.no_scroll("بطاقة الأمراض"); p.shot("px_card")
    # ⚡ بالزون: بطاقة «اليوم» + غرفة «المختبر» تفتح نفس الخانة
    p.click('[data-tab="study"]'); view_ready(p, "الزون")
    p.wait("document.querySelector('#zx-pxb')", 12, "بطاقة خانة الأمراض ما طلعت بالزون («اليوم»)")
    def close_px():
        p.js("(async () => { (await import('/js/pathx.js')).close(); return 1; })()"); p.wait("!document.querySelector('#pxapp')", 6, "الخانة ما انسدت")
    HUB = "document.querySelector('#pxapp.on #pxk .pa-mast') && !document.querySelector('#sheet-root.open .sheet #pxk')"
    p.click('#zx-pxb', "بطاقة الزون"); p.wait(HUB, 10, "الخانة ما انفتحت من الزون"); close_px()
    p.click('[data-zt="review"]', "قسم «راجع» بالزون"); p.wait("document.querySelector('#zx-rv [data-room=\"lab\"]')", 10, "صف «المختبر» ما طلع بـ«راجع»")
    p.click('#zx-rv [data-room="lab"]', "«المختبر»"); p.wait("document.querySelector('#sheet-root.open [data-l=\"px\"]')", 8, "خانة الأمراض ما طلعت بغرفة «المختبر»")
    p.click('[data-l="px"]', "خانة الأمراض بالمختبر"); p.wait(HUB, 10, "الخانة ما انفتحت من غرفة المختبر"); close_px(); close_sheet(p)
    p.click('[data-zt="today"]', "«اليوم»")
    p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية"); p.wait("document.querySelector('#pxcard .pk-card')", 12, "بطاقة الأمراض بعد الرجعة")
    # 🏠 الخانة: الجاهزية والخطوة الجاية والطرق والمختبرات السبعة
    p.click('#pk-card', "بطاقة الخانة"); p.wait(HUB + " && document.querySelectorAll('#pxapp .pa-tabs [data-pt]').length === 4 && document.querySelector('#pxk .pa-link[data-go=\"study\"]') && document.querySelector('#pxk [data-go=\"hub\"]')", 10, "الخانة ما انفتحت (الترويسة، التبويبات الأربعة، «📌 المهم للامتحان»، «كل المختبرات»)")
    if p.count("#sheet-root.open"): raise TrialError("الخانة لازم تملي الشاشة — مو ورقة منبثقة")
    if p.js("(() => { const r = document.querySelector('#pxapp').getBoundingClientRect(); return Math.round(r.width) === innerWidth && Math.round(r.height) === innerHeight; })()") is not True: raise TrialError("الخانة ما تملي الشاشة")
    if "0" not in (p.text("#pxk .pa-pct") or ""): raise TrialError("الجاهزية ما طلعت")
    if not p.count("#pxk .pa-next"): raise TrialError("«الخطوة الجاية» ما طلعت")
    p.no_scroll("خانة الأمراض"); p.shot("px_hub")
    def tab(k, cond, what):
        p.click(f'#pxapp .pa-tabs [data-pt="{k}"]', what); p.wait(f"document.querySelector('#pxapp .pa-tabs [data-pt=\"{k}\"].on') && ({cond})", 6, what + " ناقص")
    # 📱 التبويبات: ادرس (7 مختبرات + أدوات القراءة) · اختبر (Spot + الطرق + المراجعة) · امتحن (التجريبي + الخطة + التفاصيل)
    tab("study", "document.querySelectorAll('#pxk .pa-lab').length === 7 && document.querySelectorAll('#pxk .pa-row').length === 3", "تبويب «ادرس» (Commons · قارن · الملازم)"); p.no_scroll("تبويب ادرس"); p.shot("px_study")
    # 🎨 (حسن 16/12: «الخانة صايرة كلها لون واحد»): كل مختبر بلونه وكل طريقة بلونها
    if p.js("(() => new Set([...document.querySelectorAll('#pxk .pa-lab .pa-no')].map((e) => getComputedStyle(e).color)).size)()") != 7: raise TrialError("أرقام المختبرات السبعة لازم كل وحدة بلون مختبرها")
    tab("test", "document.querySelector('#pxk .pa-feat[data-go=\"tk\"]') && document.querySelectorAll('#pxk .pa-row').length === 1", "تبويب «اختبر» («ابدي جولة» + راجع أغلاطك)"); p.shot("px_test")
    p.click("#pk-tkgo", "«ابدي جولة»"); p.wait("document.querySelectorAll('#pxk [data-tk]').length === 8 && document.querySelector('#pxk [data-go=\"essay\"]') && document.querySelector('#pxk [data-go=\"com\"]')", 6, "«اختبرني» (الكل + 7 مختبرات · Spot · Short essay · Commons…)")
    if p.js("(() => new Set([...document.querySelectorAll('#pxk .pa-row>i')].map((e) => getComputedStyle(e).color)).size)()") < 4: raise TrialError("أيقونات الطرق بـ«اختبرني» لازم كل طريقة بلونها")
    tab("exam", "document.querySelector('#pxk .pa-cta[data-go=\"mock\"]') && document.querySelector('#pxk [data-go=\"info:fmt\"]')", "تبويب «امتحن»"); p.shot("px_exam")
    tab("home", "document.querySelector('#pxk .pa-ready')", "تبويب «الرئيسية»")
    # ↩️ زر الرجوع بالتلفون يرجع صفحة وحدة (ما يسد الخانة)، وبتبويب ثاني يرجّع للرئيسية
    p.click('#pxk .pa-link[data-go="study"]', "«كل المختبرات»"); p.wait("document.querySelector('#pxk #pk-labs')", 6, "«كل المختبرات» ما فتحت «ادرس»")
    p.click('#pxk #pk-labs [data-go="lab:cell"]', "Lab 1"); p.wait("document.querySelector('#pxk .pa-labh')", 6, "صفحة Lab 1")
    if p.count("#pxapp.focus"): raise TrialError("صفحة المختبر لازم بيها التبويبات")
    p.js("history.back()"); p.wait("document.querySelector('#pxapp.on #pxk #pk-labs')", 6, "زر الرجوع ما رجّع لـ«ادرس» (أو سدّ الخانة)")
    p.js("history.back()"); p.wait("document.querySelector('#pxapp.on #pxk .pa-ready')", 6, "زر الرجوع ما رجّع لرئيسية الخانة (أو سدّها)")
    tab("exam", "document.querySelector('#pxk .pa-cta')", "تبويب «امتحن» (مرة ثانية)")
    p.js("history.back()"); p.wait("document.querySelector('#pxapp.on #pxk .pa-ready') && document.querySelector('#pxapp .pa-tabs [data-pt=\"home\"].on')", 6, "الرجوع من تبويب «امتحن» ما رجّع للرئيسية")
    H = "(() => document.querySelector('#pxk'))()"
    HS0 = "(async () => (await import('/js/pxhall.js')).state())()"
    LEAK = "[...document.querySelectorAll('#pxk [hidden], .pxhall [hidden]')].filter((e) => getComputedStyle(e).display !== 'none').map((e) => e.className || e.id || e.tagName).join(', ')"
    def no_leak(where):
        v = p.js(LEAK)
        if v: raise TrialError(f"{where}: شي مخفي طالع على الشاشة ({v}) — يكشف الجواب قبل وقته")
    no_leak("الخانة")
    def go(g, cond, what):
        p.click(f'#pxk [data-go="{g}"]', what); p.wait(cond, 8, what + " ما انفتحت")
    # 🧪 المختبر ← 📖 اقرأ المختبر
    tab("study", "document.querySelector('#pxk #pk-labs')", "تبويب «ادرس»")
    go("lab:cell", "document.querySelector('#pxk .px-lh') && document.querySelectorAll('#pxk .px-st').length === 3", "صفحة Lab 1 (3 طرق: اقرأ · المهم للامتحان · اختبرني)")
    go("learn:cell", "document.querySelector('#pxk .pk-big') && document.querySelectorAll('#pxk .pk-it').length === 2 && document.querySelector('#pxk .pk-tb')", "«اقرأ المختبر»")
    if p.count("#pxk .pk-it[data-eli]") != 2 or not p.count("#pxk .pk-tbo[data-eli]") or not p.count("#pxk .pk-big[data-eli]"): raise TrialError("«اقرأ المختبر»: الحالات/الجداول/الفكرة الكبيرة بدون 🧒")
    # ⚡ 🧒 الجاهز للدفعة (aiprep.py ← qbank/_eli_px.tr1، «AI المنصة» 17/12): الحالة و«الفكرة الكبيرة» مربوطات بيه، ويطلع فوري بلا ذكاء اصطناعي
    if not p.count('#pxk .pk-it[data-id="c1"][data-eli-id="px.tr1:i:c1"]') or not p.count('#pxk .pk-big[data-eli-id="px.tr1:t:cell"]'): raise TrialError("«اقرأ المختبر»: 🧒 الجاهز (data-eli-id) ناقص")
    seed(p, "qbank/_eli_px.tr1", {"v": 9, "items": {"i:c1": {"t": ELI_TXT.replace("Trial item", "Trial ready px"), "h": "x", "m": "trial", "r": 1}}}); pub(p, {"eliq": {"px~tr1": 9}})
    n0 = len(p.ai_calls); p.click('#pxk .pk-it[data-id="c1"] .eli-go', "🧒 الحالة (الجاهز)")
    p.wait("[...document.querySelectorAll('#pxk .eli-card .eli-b')].some((e) => e.textContent.includes('Trial ready px'))", 8, "🧒 الجاهز للحالة ما طلع")
    if len(p.ai_calls) != n0: raise TrialError("🧒 الجاهز للحالة صرف طلب ذكاء اصطناعي")
    # 🗣️ (حسن 30/12 — DECODE): 💡 ظاهر، والتفصيل (🔎 🍎 ℹ️) وراء «اشرح لي أكثر»
    if not p.js("(() => { const c = document.querySelector('#pxk .eli-card'), x = c && c.querySelector('.eli-mx'); return !!(c && c.querySelector('.eli-mo') && x && x.hidden && x.textContent.includes('اشرح لي أكثر')); })()"): raise TrialError("🧒: التفصيل لازم يكون مخفي وراء «اشرح لي أكثر»")
    p.click('#pxk .eli-card .eli-mo', "«اشرح لي أكثر»"); p.wait("!document.querySelector('#pxk .eli-card .eli-mx').hidden", 4, "«اشرح لي أكثر» ما بيّن التفصيل")
    p.js("(() => { const x = document.querySelector('#pxk .eli-card .eli-x'); if (x) x.click(); return 1; })()"); p.pump(0.3)
    if p.count("#pxk .pk-it .pk-f.tr") != 2: raise TrialError("«الفخ» ما طلع بالحالات")
    if p.js("(() => { const L = [...document.querySelectorAll('#pxk .pk-it[data-id=\"c1\"] .pk-f[data-f]>span')].map((e) => getComputedStyle(e)); return L.length >= 5 && new Set(L.map((c) => c.color)).size >= 5 && L.every((c) => c.backgroundColor !== 'rgba(0, 0, 0, 0)'); })()") is not True: raise TrialError("حقول الحالة (Gross · Microscopic · Cause · ليش؟ · الفخ) لازم كل وحدة بشارة بلونها")
    p.click('#pxk [data-u="c1"]', "«فهمتها؟»"); p.wait("document.querySelector('#pxk [data-u=\"c1\"]').classList.contains('on')", 4, "«فهمتها» ما انحفظت")
    p.js("(() => { const c = document.querySelector('#pk-hd'); c.checked = true; c.dispatchEvent(new Event('change')); return 1; })()")
    p.wait("document.querySelector('#pk-lrn.px-hide')", 4, "«خبّي الأجوبة» ما اشتغل")
    # 📷 بالقراية: الصورة + 🧒 مربوط بيها، والوصف بالكلام ما يتكرر (الحالة بيها Gross/Microscopic)
    if not p.js("(() => { const c = document.querySelector('#pxk .pk-it[data-id=\"c1\"]'); return !!(c && c.querySelector('figure.stn-fig img') && c.hasAttribute('data-eli-img') && !c.querySelector('.pk-img')); })()"):
        raise TrialError("«اقرأ المختبر»: صورة الحالة ما طلعت (أو 🧒 ما مربوط بيها، أو وصفها يتكرر)")
    # الجدول العريض بالتلفون = بطاقة لكل صف (والخانة الفاضية «—» ما تطلع)
    WIDE = "(() => { const w = document.querySelector('#pxk .pk-tbo.wide'); if (!w) return 'none'; const r = w.querySelector('.pk-rw'), t = w.querySelector('.pk-tbw'); return getComputedStyle(r).display !== 'none' && getComputedStyle(t).display === 'none' && r.querySelectorAll('.pk-rc').length === 2 && !r.textContent.includes('—') ? 'ok' : 'bad'; })()"
    if p.js(WIDE) != "ok": raise TrialError("الجدول العريض (4 أعمدة) ما طلع بطاقات بالتلفون")
    # 🧭 شريط القفز: الأقسام + الجداول
    if p.count("#pxk .pk-jump [data-j]") < 2: raise TrialError("«اقرأ المختبر»: شريط القفز للأقسام ما طلع")
    p.click('#pxk .pk-jump [data-j="pk-stb"]', "«⚖️ الجداول»")
    p.wait("(() => { const r = document.querySelector('#pk-stb').getBoundingClientRect(); return r.top >= -4 && r.bottom <= innerHeight; })()", 4, "شريط القفز ما وداني للجداول")
    no_leak("اقرأ المختبر"); p.no_scroll("اقرأ المختبر"); p.shot("px_learn")
    p.click('#pk-rv', "«✓ خلصت قراءة»"); p.wait("document.querySelector('#pk-lrnf .px-ok')", 4, "«خلصت قراءة» ما انحفظت")
    # 🔬 Spot: الغلط يرجع بنفس الجلسة
    p.click('#pk-lrnf [data-go="spot:cell"]', "«اختبرني بصوره»"); p.wait("document.querySelector('#pxk .pk-sp') && document.querySelector('#pk-show')", 6, "Spot ما انفتح")
    n0 = int(p.js("document.querySelector('#pxk .stn-bar b').textContent.split('/')[1]"))
    # 📷 Histo بصورة: قبل الجواب الصورة بس (الوصف بالكلام يكشف الجواب)، وبعده «وصف الصورة»
    PIC = "(() => { const a = document.querySelector('#pxk .pk-sp'); if (!a || !a.querySelector(':scope > figure.stn-fig')) return 'none'; return a.querySelector(':scope > .pk-img') ? 'leak' : 'ok'; })()"
    seen_pic = False
    for _ in range(8):
        st_ = p.js(PIC)
        if st_ == "leak": raise TrialError("Spot: وصف الصورة طالع قبل الجواب (يكشفه)")
        if st_ == "ok":
            seen_pic = True; p.click('#pk-show', "«شوف الجواب»"); p.wait("!document.querySelector('#pk-a').hidden", 4, "جواب Spot ما انكشف")
            if not p.count("#pk-a .stn-a"): raise TrialError("Spot: الجواب ما طلع تحت الصورة")
            break
        p.click('#pxk #pk-skip', "«التالي»"); p.pump(0.3)
        if not p.count("#pk-show"): break
    if not seen_pic: raise TrialError("Spot: الحالة اللي بيها صورة ما طلعت")
    p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk .pk-big') || document.querySelector('#pxk .px-lh')", 6)
    p.click('#pk-lrnf [data-go="spot:cell"]', "«اختبرني بصوره»") if p.count('#pk-lrnf [data-go="spot:cell"]') else (go("tk:cell", "document.querySelector('#pxk [data-go=\"spot:cell\"]')", "«اختبرني» Lab 1"), go("spot:cell", "document.querySelector('#pxk .pk-sp')", "Spot"))
    p.wait("document.querySelector('#pxk .pk-sp') && document.querySelector('#pk-show')", 6, "Spot ما انفتح (مرة ثانية)"); no_leak("Spot قبل «شوف الجواب»")
    if not p.count("#pxapp.focus"): raise TrialError("Spot لازم ياخذ الشاشة كلها (التبويبات تختفي)")
    n0 = int(p.js("document.querySelector('#pxk .stn-bar b').textContent.split('/')[1]"))
    p.click('#pk-show', "«شوف الجواب»"); p.wait("!document.querySelector('#pk-a').hidden && !document.querySelector('#pk-a [data-eli-wait]')", 4, "جواب Spot ما انكشف")
    p.no_scroll("Spot"); p.shot("px_spot")
    p.click('#pxk [data-g="0"]', "«✗ ما عرفتها»"); p.pump(0.3)
    n1 = int(p.js("document.querySelector('#pxk .stn-bar b').textContent.split('/')[1]"))
    if n1 != n0 + 1: raise TrialError(f"اللي ما عرفته ما رجع بنفس الجلسة ({n0} ← {n1})")
    for _ in range(6):
        if not p.count("#pk-show"): break
        p.click('#pk-show'); p.click('#pxk [data-g="1"]'); p.pump(0.2)
    p.wait("document.querySelector('#pxk .stn-big')", 6, "نهاية Spot ما طلعت")
    if not p.js("(async () => (await import('/js/mistakes.js')).list().some((x) => x.src === 'px' && /Lab 1/.test(x.tag || '')))()"): raise TrialError("غلط Spot ما راح لدفتر الأغلاط (ويا المختبر)")
    p.click('#pk-out'); p.wait("document.querySelector('#pxk .px-lh') || document.querySelector('#pxk [data-tk]')", 6, "الرجوع من Spot ما رجّع للمختبر (أو «اختبرني» اللي إجه منه)")
    # 🃏 البطاقات (من «اختبرني» Lab 1)
    go("cards:cell", "document.querySelector('#pxk .pk-sp .pk-n.big')", "البطاقات"); no_leak("البطاقة قبل ما تنقلب")
    p.click('#pk-show', "«اقلب البطاقة»"); p.wait("!document.querySelector('#pk-a').hidden", 4, "البطاقة ما انقلبت"); p.shot("px_cards")
    p.click('#pxk [data-g="1"]'); p.pump(0.2)
    p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk [data-tk]')", 6, "الرجوع من البطاقات ما رجّع لـ«اختبرني»")
    # 🎯 هاي لو هاي؟
    go("lk:cell", "document.querySelectorAll('#pxk .pk-opt').length === 2", "«هاي لو هاي؟»"); no_leak("«هاي لو هاي؟» قبل الاختيار")
    p.click('#pxk .pk-opt'); p.wait("document.querySelector('#pxk .pk-opt.ok') && !document.querySelector('#pk-a').hidden", 4, "«هاي لو هاي؟» ما بيّن الجواب")
    p.shot("px_lk")
    p.click('#pxk .stn-back'); p.pump(0.2); p.wait("document.querySelector('#pxk [data-tk]')", 6, "الرجوع من «هاي لو هاي؟» ما رجّع لـ«اختبرني»")
    p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk .px-lh')", 6, "الرجوع من «اختبرني» ما رجّع للمختبر")
    p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk .pa-index') && document.querySelector('#pxapp .pa-tabs [data-pt=\"study\"].on')", 6, "الرجوع من صفحة المختبر لفهرس «ادرس» ما اشتغل")
    # ⚖️ قارن وميّز (من «ادرس»)
    go("cmp", "document.querySelectorAll('#pxk .pk-tb').length >= 1", "«قارن وميّز»")
    p.no_scroll("قارن وميّز"); p.shot("px_cmp")
    p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk .pa-index')", 6, "الرجوع من «قارن» ما رجّع لـ«ادرس»")
    # ⭐ Commons ← الحالات الشائعة (⭐ الملزمة + 🔁 اللي نزلت قبل) — من «📌 المهم للامتحان»
    go("hub", "document.querySelector('#pxk [data-go=\"com\"]')", "«📌 المهم للامتحان» من «ادرس»")
    go("com", "document.querySelector('#pxk [data-go=\"imp\"]')", "«⭐ Commons» من «المهم للامتحان»")
    go("imp", "document.querySelectorAll('#pxk .pk-it').length === 7", "«الحالات الشائعة» (7 شائعة)")
    if p.count("#pxk .pk-it[data-eli]") != 7: raise TrialError("«الحالات الشائعة» بدون 🧒")
    p.no_scroll("الحالات الشائعة"); p.shot("px_imp")
    p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk [data-go=\"imp\"]')", 6, "الرجوع من «الحالات الشائعة» لـ Commons")
    p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk [data-go=\"com\"]')", 6, "الرجوع من Commons لـ«المهم للامتحان»")
    p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk .pa-index')", 6, "الرجوع من «المهم للامتحان» لتبويب «ادرس»")
    tab("test", "document.querySelector('#pxk .pa-feat')", "تبويب «اختبر»")
    go("tk", "document.querySelector('#pxk [data-go=\"quick\"]')", "«ابدي جولة» (ويا «جولة سريعة»)")
    go("quick", "document.querySelector('#pxk .pk-tm') && document.querySelector('#pxk .pk-sp')", "«جولة سريعة» (ويا الوقت)")
    p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk [data-go=\"quick\"]')", 6, "الرجوع من «جولة سريعة» لـ«اختبرني»")
    p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk .pa-feat')", 6, "الرجوع من «اختبرني» لتبويب «اختبر»")
    # 📕 دفتر أغلاطي: من «راجع أغلاطك»، يترسم جوّا الخانة (صفحة كاملة) — ولا ورقة منبثقة
    go("wrong", "document.querySelector('#pxk [data-go=\"book\"]')", "«🔁 راجع أغلاطك»")
    go("book", "document.querySelector('#pxk #pa-mbk .mbk-t') && !document.querySelector('#sheet-root.open')", "«📕 دفتر أغلاطي» جوّا الخانة")
    p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk [data-go=\"book\"]')", 6, "الرجوع من دفتر الأغلاط")
    p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk .pa-feat')", 6, "الرجوع من «راجع أغلاطك»")
    tab("exam", "document.querySelector('#pxk .pa-cta')", "تبويب «امتحن»")
    go("plan", "document.querySelectorAll('#pxk .px-day').length >= 2", "«خطتي لحد الامتحان»")
    p.no_scroll("الخطة"); p.shot("px_plan")
    p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk .pa-cta')", 6, "الرجوع من الخطة لتبويب «امتحن»")
    go("info:fmt", "document.querySelectorAll('#pxk .pk-sec').length >= 3 && (document.querySelector('#pk-fmt') || {}).innerText.includes('Trial format line')", "«شكل الامتحان»")
    p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk .pa-cta')", 6)
    tab("study", "document.querySelector('#pxk .pa-index')", "تبويب «ادرس»")
    # 🔎 دوّر (جوّا «📄 الملازم»): كلمة ← الحالة كاملة (ويا 🧒)، وكلمة مو موجودة ← «ماكو»
    go("hand", "document.querySelector('#pxk [data-go=\"find\"]')", "«📄 الملازم» (ويا البحث)")
    go("find", "document.querySelector('#pk-q')", "«🔎 دوّر»")
    p.js("(() => { const i = document.querySelector('#pk-q'); i.value = 'cell lesion 2'; i.dispatchEvent(new Event('input')); return 1; })()")
    p.wait("document.querySelector('#pk-qr .pk-it[data-eli] h4') && document.querySelector('#pk-qr .pk-it h4').textContent.includes('Trial cell lesion 2')", 4, "«دوّر» ما لگه الحالة")
    p.no_scroll("دوّر"); p.shot("px_find")
    p.js("(() => { const i = document.querySelector('#pk-q'); i.value = 'zzqx'; i.dispatchEvent(new Event('input')); return 1; })()")
    p.wait("!document.querySelector('#pk-qr .pk-it') && document.querySelector('#pk-qn').textContent.includes('ماكو')", 4, "«دوّر» بكلمة مو موجودة")
    p.js("(() => { const i = document.querySelector('#pk-q'); i.value = ''; i.dispatchEvent(new Event('input')); return 1; })()"); p.pump(0.3)
    p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk [data-go=\"find\"]')", 6, "الرجوع من «دوّر» لـ«الملازم»")
    p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk .pa-index')", 6)
    tab("test", "document.querySelector('#pxk .pa-feat')", "تبويب «اختبر»")
    # ✍️ Short essay: اكشف ← ❌ ← دفتر أغلاطي
    go("tk", "document.querySelector('#pxk [data-tk]')", "«ابدي جولة»"); go("essay", "document.querySelector('#pxk .pxd .pxq')", "«Short essay»"); no_leak("Short essay قبل «اكشف الجواب»")
    p.click('#pxk [data-rev]', "«اكشف الجواب»"); p.wait("!document.querySelector('#pxk .pxq-a').hidden && !document.querySelector('#pxk .pxq-a [data-eli-wait]')", 6, "الجواب ما انكشف")
    p.no_scroll("Short essay"); p.shot("px_drill")
    p.click('#pxk [data-g="0"]', "«❌ ما عرفته»"); p.wait("document.querySelector('#pxk .pxd-s').textContent.includes('0 من 1')", 6, "التقييم ما انحسب")
    if not p.js("(async () => (await import('/js/mistakes.js')).list().some((x) => x.src === 'px' && /^px:/.test(x.id) && x.tag))()"): raise TrialError("غلط Short essay ما راح لدفتر الأغلاط")
    # 🔁 اللي ما عرفتها
    p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk [data-tk]')", 6, "الرجوع من Short essay لـ«اختبرني»"); p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk .pa-feat')", 6)
    go("wrong", "document.querySelector('#pxk [data-w=\"es\"]:not([disabled])')", "«اللي ما عرفتها»")
    p.click('#pxk [data-w="es"]'); p.wait("document.querySelector('#pxk .pxd .pxq')", 6, "«اللي ما عرفتها» ما طلّع سؤال Short essay")
    p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk [data-w]')", 6); p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk .pa-feat')", 6)
    # ⭐ Commons ← 📜 أسئلة السنوات: تمرين (الجواب مخفي لحد «اكشف»، الغلط يرجع ويروح للدفتر) ← اقرأها كلها ← الحالة وأسئلتها (🔁 ×2) ← ورقة b1 بالقاعة
    go("tk", "document.querySelector('#pxk [data-tk]')", "«ابدي جولة»"); go("com", "document.querySelector('#pxk .pa-feat[data-go=\"pqr\"]') && document.querySelectorAll('#pxk .pk-chips .chip').length === 8 && document.querySelectorAll('#pxk .pq-srcs li').length === 2 && document.querySelector('#pxk [data-go=\"pqp:b1\"]') && document.querySelector('#pxk [data-go=\"imp\"]')", "«⭐ Commons» من «اختبر»")
    p.no_scroll("Commons"); p.shot("px_past")
    go("pqr", "document.querySelector('#pxk .pq-q') && document.querySelector('#pq-show') && document.querySelector('#pq-a').hidden", "تمرين أسئلة السنوات"); no_leak("أسئلة السنوات قبل «اكشف الجواب»")
    p.click('#pq-show', "«اكشف الجواب»"); p.wait("!document.querySelector('#pq-a').hidden && document.querySelectorAll('#pxk .pq-al dd').length >= 1 && !document.querySelector('#pq-a [data-eli-wait]')", 6, "جواب سؤال السنوات ما انكشف")
    p.no_scroll("سؤال السنوات (الجواب)"); p.shot("px_past_a")
    p.click('#pxk [data-g="0"]', "«✗ ما عرفته»"); p.wait("document.querySelector('#pxk .stn-bar b').textContent === '2/4'", 6, "سؤال السنوات الغلط ما رجع بنفس الجلسة (2/4)")
    if not p.js("(async () => (await import('/js/mistakes.js')).list().some((x) => x.src === 'px' && /^pxp:/.test(x.id) && x.tag))()"): raise TrialError("غلط سؤال السنوات ما راح لدفتر الأغلاط")
    p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk .pa-feat[data-go=\"pqr\"]')", 6)
    go("pql", "document.querySelectorAll('#pxk .pq-it').length === 3 && document.querySelectorAll('#pxk .pq-a').length === 3", "«اقرأها كلها»")
    p.js("(() => { const c = document.querySelector('#pq-hd'); c.checked = true; c.dispatchEvent(new Event('change')); return 1; })()"); p.wait("document.querySelector('#pq-lrn.px-hide')", 4, "«خبّي الأجوبة» بأسئلة السنوات ما اشتغل")
    no_leak("اقرأها كلها"); p.no_scroll("اقرأها كلها")
    p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk [data-go=\"imp\"]')", 6)
    go("imp", "document.querySelector('#pxk .pk-it[data-id=\"c1\"] .stn-tag.rep') && document.querySelector('#pxk [data-go=\"pqi:c1\"]')", "«الحالات الشائعة» (c1 🔁 ×2)")
    go("pqi:c1", "document.querySelector('#pxk .pk-it[data-id=\"c1\"] .stn-tag.rep') && document.querySelectorAll('#pxk .pq-it').length === 2", "«الحالة وأسئلتها» (c1)")
    p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk .pk-it[data-id=\"c1\"]')", 6); p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk .pa-feat[data-go=\"pqr\"]')", 6)
    p.click('#pxk [data-go="pqp:b1"]', "ورقة b1 بالقاعة"); p.wait("document.querySelector('.pxhall .pxh-scr .sl-0') && document.querySelector('.pxhall [data-list]')", 12, "ورقة السنوات ما فتحت القاعة")
    if len(p.js(HS0)["kinds"]) != 2: raise TrialError("ورقة b1 بالقاعة لازم سؤالين")
    p.click('.pxhall [data-list]', "«📄 النسخة البسيطة»"); p.wait("!document.querySelector('.pxhall') && document.querySelectorAll('#pxapp .pxm-q').length === 2 && document.querySelectorAll('#pxapp .pxm-s').length === 4", 8, "ورقة السنوات البسيطة ناقصة")
    p.click('#pxapp [data-end]', "«سلّم الورقة»"); p.wait("document.querySelectorAll('#pxapp .pxm-s .pxq-a').length === 4 && document.querySelectorAll('#pxapp .pxm-q > .pq-a').length === 2", 8, "أجوبة ورقة السنوات ما طلعت بعد التسليم")
    p.js("(() => { document.querySelectorAll('#pxapp .pxm-s [data-m=\"1\"]').forEach((b) => b.click()); return 1; })()"); p.wait("(document.querySelector('#pxapp .pxm-sc b') || {}).textContent === '4 / 4'", 6, "درجة ورقة السنوات ما انحسبت")
    p.no_scroll("ورقة السنوات"); p.shot("px_past_paper"); p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk .pa-feat[data-go=\"pqr\"]')", 6)
    p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk .pa-ready')", 6, "الرجوع من «أسئلة السنوات» (بعد الورقة) للرئيسية")
    # الجاهزية تحركت بعد الشغل
    tab("home", "document.querySelector('#pxk .pa-pct')", "تبويب «الرئيسية»")
    if p.js("parseInt(document.querySelector('#pxk .pa-pct').textContent)") < 1: raise TrialError("الجاهزية ما تحركت بعد القراءة وSpot")
    p.errors("خانة الأمراض")
    # 🏛️ الامتحان التجريبي = «قاعة الامتحان»: الأسئلة على الداتا شو (3D، أو مسطّحة بدون WebGL) والجواب بورقة الإجابة
    HS = "(async () => (await import('/js/pxhall.js')).state())()"
    tab("exam", "document.querySelector('#pxk .pa-cta')", "تبويب «امتحن»")
    p.click('#pxk [data-go="mock"]', "«🏛️ امتحان تجريبي»")
    p.wait("document.querySelector('.pxhall .pxh-scr .sl-0') && document.querySelector('.pxhall [data-go]')", 12, "قاعة الامتحان ما انفتحت (شريحة العنوان + «ابدأ»)")
    st = p.js(HS)
    if [st["kinds"].count("H"), st["kinds"].count("B")] != [8, 4]: raise TrialError(f"أسئلة القاعة مو 8 Histo + 4 Hemato: {st['kinds']}")
    # 3D (بـ GitHub بيه WebGL): الشريحة مركّبة على شاشة العرض بالمنظور؛ بدونه: القاعة المسطّحة
    p.wait("document.querySelector('.pxhall.flat') || /matrix3d/.test(document.querySelector('.pxhall .pxh-scr').style.transform)", 12, "القاعة 3D بس الشريحة مو مركّبة على شاشة العرض (matrix3d)")
    p.pump(0.6); p.no_scroll("قاعة الامتحان"); p.shot("px_hall_intro")
    # 📄 النسخة البسيطة (بدون قاعة): نفس الامتحان كورقة، والوقت يبدي
    p.click('.pxhall [data-list]', "«📄 النسخة البسيطة»"); p.wait("!document.querySelector('.pxhall') && document.querySelectorAll('#pxapp .pxm-q').length === 12", 8, "«النسخة البسيطة» ما فتحت الورقة (12 سؤال)")
    hh = p.js("(() => { const L = [...document.querySelectorAll('#pxapp .pxm-q .pxq-h small')].map((x) => x.textContent); return [L.filter((t) => t.includes('Histo')).length, L.filter((t) => t.includes('Hemato')).length]; })()")
    if hh != [8, 4]: raise TrialError(f"توزيع الامتحان التجريبي مو 8 Histo + 4 Hemato: {hh}")
    if not p.text("#pxapp .pxm-t"): raise TrialError("عدّاد نص الساعة ما طلع بالورقة")
    # 🔁 يرجع للقاعة بنفس الامتحان (بدأ = بدون مقدمة، على السؤال الحالي)
    p.click('#pxk .stn-back'); p.wait("document.querySelector('#pxk .pa-cta')", 8, "الرجوع من الورقة لتبويب «امتحن»")
    p.click('#pxk [data-go="mock"]'); p.wait("(document.querySelector('.pxhall .sl-h b') || {}).textContent === 'Q1' && document.querySelectorAll('.pxhall .pxh-q').length === 12", 10, "القاعة ما رجعت على Q1 بعد ما بدأ الامتحان")
    if p.js("document.querySelector('.pxhall .pxh-q[data-i=\"1\"] textarea').disabled") is not True: raise TrialError("«مثل الحقيقي»: السؤال الجاي لازم مقفول لحد ما يطلع على الشاشة")
    if not p.text(".pxhall .pxh-tt") or "1/12" not in (p.text(".pxhall .pxh-st") or ""): raise TrialError("عدّاد القاعة (الكلي + الشريحة) ما طلع")
    p.js("(() => { document.querySelectorAll('.pxhall .pxh-q[data-i=\"0\"] textarea').forEach((t) => { t.value = 'Trial student answer'; t.dispatchEvent(new Event('input')); }); return 1; })()")
    p.pump(0.4); p.no_scroll("قاعة الامتحان (Q1)"); p.shot("px_hall_q1")
    p.click('.pxhall .pxh-rd', "«🔍 كبّر»"); p.wait("document.querySelector('.pxhall.read') && getComputedStyle(document.querySelector('.pxhall .pxh-scr')).visibility === 'visible'", 6, "«🔍 كبّر» ما كبّر الشريحة")
    p.pump(0.3); p.shot("px_hall_read"); p.click('.pxhall .pxh-rd'); p.wait("!document.querySelector('.pxhall.read')", 6, "التكبير ما رجع")
    # ⏰ بعد دقيقتين ونص الشريحة تتبدّل وحدها (ساعة وهمية)، والسؤال الثاني ينفتح بالورقة
    T0 = int(time.time() * 1000); p.clock(T0 + 152000)
    p.wait("(document.querySelector('.pxhall .sl-h b') || {}).textContent === 'Q2' && !document.querySelector('.pxhall .pxh-q[data-i=\"1\"] textarea').disabled", 8, "الشريحة ما تبدّلت وحدها بعد دقيقتين ونص")
    # ✕ (دوستين) يطلّع، والرجعة على نفس السؤال ويا الجواب المكتوب
    p.click('.pxhall .pxh-x'); p.click('.pxhall .pxh-x', "✕ (الدوسة الثانية)"); p.wait("!document.querySelector('.pxhall') && document.querySelector('#pxapp.on #pxk .pa-cta')", 8, "✕ ما طلّع من القاعة للخانة")
    p.click('#pxk [data-go="mock"]'); p.wait("(document.querySelector('.pxhall .sl-h b') || {}).textContent === 'Q2'", 10, "الرجعة للقاعة ما كملت من نفس السؤال")
    if p.js("document.querySelector('.pxhall .pxh-q[data-i=\"0\"] textarea').value") != "Trial student answer": raise TrialError("جواب الورقة ضاع بعد الطلعة والرجعة")
    # سلّم الورقة (دوستين) ← الأجوبة النموذجية ← «🤖 صحّحلي»
    p.click('.pxhall .pxh-end'); p.click('.pxhall .pxh-end', "«سلّم الورقة» (الدوسة الثانية)")
    p.wait("!document.querySelector('.pxhall') && document.querySelectorAll('#pxapp .pxm-s .pxq-a').length === document.querySelectorAll('#pxapp .pxm-s').length && document.querySelectorAll('#pxapp .pxm-s').length > 12", 10, "الأجوبة النموذجية ما طلعت بعد التسليم من القاعة")
    c0 = len(p.ai_calls); p.click('#pxapp [data-ai]', "«🤖 صحّحلي»")
    p.wait("[...document.querySelectorAll('#pxapp .pxm-why')].some((x) => x.textContent.includes('Trial'))", 25, "«🤖 صحّحلي» ما رجّع تصحيح")
    if len(p.ai_calls) - c0 != 1: raise TrialError(f"«صحّحلي» صرف {len(p.ai_calls) - c0} طلب (المفروض 1)")
    if "/" not in (p.text("#pxapp .pxm-sc b") or ""): raise TrialError("الدرجة ما طلعت")
    p.shot("px_result")
    # 🔁 امتحان جديد ← «🧘 على راحتي»: تتنقل بنفسك، وبنهاية نص الساعة تنسلم وحدها
    p.click('#pxapp [data-again]', "«🔁 امتحان جديد»"); p.wait("document.querySelector('.pxhall [data-go]')", 10, "«امتحان جديد» ما فتح القاعة من جديد")
    p.js("(() => { document.querySelector('.pxhall input[name=pxm][value=free]').checked = true; return 1; })()"); p.click('.pxhall [data-go]', "«ابدأ» (على راحتي)")
    p.wait("(document.querySelector('.pxhall .sl-h b') || {}).textContent === 'Q1' && !document.querySelector('.pxhall .pxh-nav').hidden", 8, "«على راحتي»: أسهم التنقل ما طلعت")
    if p.count(".pxhall .pxh-q textarea:disabled"): raise TrialError("«على راحتي»: كل الأسئلة لازم مفتوحة")
    p.click('.pxhall [data-nav="1"]'); p.wait("document.querySelector('.pxhall .sl-h b').textContent === 'Q2'", 6, "سهم «التالي» ما بدّل الشريحة")
    p.click('.pxhall [data-nav="-1"]'); p.wait("document.querySelector('.pxhall .sl-h b').textContent === 'Q1'", 6, "سهم «السابق» ما رجّع الشريحة")
    p.clock(T0 + 152000 + 31 * 60000)
    p.wait("!document.querySelector('.pxhall') && document.querySelector('#pxapp .pxm-s .pxq-a')", 10, "نص الساعة خلصت والورقة ما انسلمت وحدها")
    p.errors("قاعة الامتحان"); close_px()
    # 🔬 القائمة الطويلة بجولات (20 بالجولة): العدّاد من 20، النتيجة من أول مرة، «راجعها» + «▶ الجولة 2»
    TR2 = {"id": "tr2", "title": "Trial rounds", "v": 1, "topics": [{"k": "cell", "n": "Trial cell", "h": 1, "re": "trial", "lab": 1}],
           "items": [{"id": f"z{n}", "t": "cell", "n": f"Trial round lesion {n}", "i": f"Trial round image {n}.", "g": "Trial gross.", "m": "Trial micro."} for n in range(30)]}
    seed(p, "qbank/_px_tr2", TR2)
    p.js("(async () => { (await import('/js/pathx.js')).open('tr2', 'spot'); return 1; })()")
    p.wait("document.querySelector('#pxk .pk-sp') && /جولة 1/.test(document.querySelector('#pxk .stn-bar span').textContent) && document.querySelector('#pxk .stn-bar b').textContent === '1/20'", 10, "Spot الطويل ما انقسم جولات (جولة 1 · 1/20)")
    no_leak("Spot بجولات")
    for k in range(40):
        if p.count("#pxk .stn-big"): break
        p.click('#pk-show'); p.click(f'#pxk [data-g="{0 if k == 0 else 1}"]'); p.pump(0.1)
    p.wait("document.querySelector('#pxk .stn-big') && document.querySelector('#pk-nxr') && document.querySelectorAll('#pxk .pk-miss span').length === 1", 6, "آخر الجولة: «راجعها» أو «▶ الجولة 2» ما طلعت")
    if p.text("#pxk .stn-big") != "19/20": raise TrialError(f"نتيجة الجولة لازم من أول مرة (19/20): {p.text('#pxk .stn-big')}")
    p.no_scroll("آخر الجولة"); p.shot("px_round_end")
    p.click('#pk-nxr', "«▶ الجولة 2»"); p.wait("/جولة 2/.test(document.querySelector('#pxk .stn-bar span').textContent) && document.querySelector('#pxk .stn-bar b').textContent === '1/10'", 6, "الجولة 2 ما بدت بالباقي (10)")
    p.errors("Spot بجولات"); close_px()
    # 📚 من «مادة الامتحان»: زر التمرين يطلع حتى لو المحاضرات بعدها ما تحددت
    p.js("(async () => { const T = await import('/js/timetable.js'); const x = (await T.examsFor()).find((e) => e.title === 'Trial Path Practical'); (await import('/js/examscope.js')).openExamScope(x, T.fmtExamWhen); return 1; })()")
    p.wait("document.querySelector('#sheet-root.open #es-px')", 10, "زر «🔬 تمرين الامتحان العملي» ما طلع بمادة الامتحان")
    p.click('#sheet-root #es-px'); p.wait(HUB, 8, "زر مادة الامتحان ما فتح الخانة"); close_px(); close_sheet(p)
    # ⏰ 2 الظهر من يوم الامتحان: البطاقة تختفي
    y, m, dd = map(int, d3.split("-"))
    p.clock(int(datetime(y, m, dd, 13, 55, tzinfo=BG).timestamp() * 1000)); p.click('[data-tab="info"]'); view_ready(p, "دراستي"); p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية")
    p.wait("document.querySelector('#pxcard .pk-card')", 10, "بطاقة الأمراض اختفت قبل 2 الظهر من يوم الامتحان")
    p.clock(int(datetime(y, m, dd, 14, 5, tzinfo=BG).timestamp() * 1000)); p.click('[data-tab="info"]'); view_ready(p, "دراستي"); p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية"); p.pump(1)
    if p.count("#pxcard .pk-card"): raise TrialError("بطاقة الأمراض بقت بعد 2 الظهر من يوم الامتحان")
    p.errors("تمرين الأمراض العملي")

@journey("xmas", "🎄 الأعياد بالرئيسية: «مهم هسة» (خانة الامتحان) فوق بالشاشة الأولى، وتحته كارت الأعياد بسطر واحد (العد التنازلي + باب اليوم + «افتح») ويا شارة Santa بس وقت يحتاج شي ← صفحة الأعياد الكاملة (البطاقة، الشجرة، الباب، الألعاب، Santa أول، رأس السنة) والأوراق فوقها والرجوع خطوة خطوة ← الشارة تتحدّث بعد الظرف ← مفاتيح المتحكم (xmas · santa) كل وحدة وحدها ← ليلة 31/12 شارة «الليلة»")
def j_xmas(B, ctx):
    now = datetime.now(BG); Y = now.year if now.month == 12 else now.year - 1
    T0 = datetime(Y, 12, 17, 10, 0, tzinfo=BG)   # ساعة وهمية بنص الموسم: 8 أيام للكريسماس وباب 17
    ms = lambda t: int(t.timestamp() * 1000)
    d4 = (T0 + timedelta(days=4)).strftime("%Y-%m-%d")
    X = {"title": "Trial exams", "note": "", "exams": [{"week": 1, "title": "Trial Path Practical", "start": d4, "end": d4, "all": True, "s": 9, "e": 14, "t": "Trial: 9:00 (مبدئي)", "ts": "Trial 9:00"}]}
    p = Page(B, ctx); p.clock(ms(T0)); B.cdp.call("Page.addScriptToEvaluateOnNewDocument", {"source": FETCH_EXAMS_JS % json.dumps(X, ensure_ascii=False)}, p.sid)
    login(p, "student"); seed(p, "qbank/_px_tr1", PX_TRIAL)
    sc = {"scopes": {f"{d4}|Trial Path Practical": {"secs": [], "note": "Trial note", "fmt": [{"i": "✍️", "t": "Trial format line"}], "px": "tr1"}}}
    seed(p, "site/examScope", sc); p.js(f"(async () => {{ (await import('/js/state.js')).cSet('doc.site_examScope', {json.dumps(sc)}); return 1; }})()")
    # 🎅 السحب صار، والظرف بعده ما انفتح
    seed(p, "santa/main", {"on": True, "title": "Secret Santa 🎅", "budget": "Trial", "drawAt": ms(T0 - timedelta(days=2)), "revealAt": ms(T0 + timedelta(days=4)), "drawn": True})
    seed(p, "santa/main/p/me", {"n": "Trial Student", "g": "A3"}); seed(p, "santa/main/a/me", {"n": "Trial Friend", "g": "A3", "mg": "A3", "to": "u1"})
    p.js("(() => { Object.keys(localStorage).filter((k) => k.startsWith('mucom50.santa.')).forEach((k) => localStorage.removeItem(k)); return 1; })()")
    def feed(): p.click('[data-tab="info"]'); view_ready(p, "دراستي"); p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية")
    feed()
    p.wait("document.querySelector('#pxcard .pk-card') && document.querySelector('#season #xm-card') && document.querySelector('#xm-card #xm-sn')", 15, "الرئيسية: خانة الامتحان وكارت الأعياد وشارة Santa ما طلعوا")
    r = p.js("""(() => { const top = (s) => document.querySelector(s).getBoundingClientRect().top + scrollY, F = Node.DOCUMENT_POSITION_FOLLOWING, b = document.querySelector('#xm-card .xm-mb');
      const st = document.querySelector('#nowstrip'), se = document.querySelector('#season'), an = document.querySelector('#annsec');
      return { order: !!(st.compareDocumentPosition(se) & F) && !!(se.compareDocumentPosition(an) & F), px: top('#pxcard'), xm: top('#xm-card'), H: innerHeight,
        h: Math.round(b.getBoundingClientRect().height), t: b.innerText.replace(/\\s+/g, ' '), bdg: document.querySelector('#xm-sn').innerText,
        sn: document.querySelectorAll('#sn-card, #view #xf-santa, #view .xf-row').length }; })()""")
    if not r["order"] or r["px"] >= r["xm"]: raise TrialError(f"«مهم هسة» لازم فوق كارت الأعياد: {r}")
    if r["px"] >= r["H"]: raise TrialError(f"خانة امتحان الأمراض ضايعة تحت الشاشة الأولى: {r}")
    if r["h"] > 64: raise TrialError(f"كارت الأعياد لازم سطر واحد (طوله {r['h']}px)")
    if not all(w in r["t"] for w in ("الكريسماس بعد 8", "باب 17", "افتح")): raise TrialError(f"سطر الكارت (العد التنازلي + باب اليوم + افتح) ناقص: {r['t']}")
    if "ظرفك وصل" not in r["bdg"]: raise TrialError(f"شارة Santa لازم «ظرفك وصل»: {r['bdg']}")
    if r["sn"]: raise TrialError("Secret Santa طلع أكثر من مرة بالرئيسية (الشريط الأحمر أو سطره)")
    p.no_scroll("الرئيسية ويا كارت الأعياد"); p.shot("xmas_home")
    # 📄 صفحة الأعياد: كلشي بيها، وSanta أول (يحتاج منك شي)
    HUB = "document.querySelector('#xmhub.on #xm-page')"
    p.click('#xm-open', "كارت الأعياد")
    p.wait(HUB + " && document.querySelector('#xm-page #xm-make') && ['#xf-tree', '#xf-door', '#xf-games', '#xf-santa', '#xf-fw'].every((s) => document.querySelector('#xm-page ' + s))", 12, "صفحة الأعياد ناقصة (البطاقة، الشجرة، الباب، الألعاب، Santa، رأس السنة)")
    if p.js("document.querySelector('#xm-page .xf-row').firstElementChild.id") != "xf-santa": raise TrialError("Santa يحتاج منك شي ← لازم أول زر بصفحة الأعياد")
    if "ظرفك وصل" not in (p.text("#xf-santa .xf-new") or ""): raise TrialError("زر Santa بالصفحة بلا كلمة الشارة")
    p.no_scroll("صفحة الأعياد"); p.shot("xmas_hub")
    # الأوراق تنفتح فوق الصفحة، وزر الرجوع: الورقة أول وبعدها الصفحة
    p.click('#xf-tree', "🎄 شجرة الدفعة"); p.wait("document.querySelector('#sheet-root.open .xf-tp') && " + HUB, 10, "الشجرة ما انفتحت فوق صفحة الأعياد")
    p.js("history.back(); 1"); p.wait("!document.querySelector('#sheet-root.open') && " + HUB, 8, "الرجوع لازم يسد الشجرة بس ويرجّعك لصفحة الأعياد")
    p.js("history.back(); 1"); p.wait("!document.querySelector('#xmhub') && document.querySelector('#season #xm-card')", 8, "الرجوع الثاني لازم يسد صفحة الأعياد ويرجّعك للرئيسية")
    # 🎅 الشارة ← Santa ← الظرف ← الشارة تتحدّث
    p.click('#xm-sn', "شارة Santa"); p.wait("document.querySelector('#sheet-root.open #sn-env')", 12, "الشارة ما فتحت Secret Santa (الظرف)")
    p.click('#sn-env', "افتح الظرف"); p.wait("document.querySelector('#sheet-root.open .sn-gift')", 10, "الظرف ما انفتح"); close_sheet(p)
    p.wait("(document.querySelector('#xm-card #xm-sn') || {}).innerText && document.querySelector('#xm-sn').innerText.includes('الهدية')", 8, "الشارة ما تحدّثت بعد فتح الظرف («الهدية؟»)")
    # 🎛️ مفاتيح المتحكم كل وحدة وحدها
    def ctl(off):
        o = json.dumps({"note": None, "off": off})
        p.js(f"(async () => {{ const st = await import('/js/state.js'); await st.S.api.set('config/public', {{ ctl: {o} }}, true); Object.assign(st.S.pub, {{ ctl: {o} }}); return 1; }})()"); feed(); p.pump(1.2)
    ctl(["xmas"]); p.wait("!document.querySelector('#xm-card') && document.querySelector('#season #sn-card') && !!(document.querySelector('#nowstrip').compareDocumentPosition(document.querySelector('#sn-card')) & Node.DOCUMENT_POSITION_FOLLOWING)", 10, "«xmas» مطفي: كارت الأعياد يختفي وSanta تطلع ببطاقتها تحت «مهم هسة»")
    ctl(["xmas", "santa"])
    if p.count("#xm-card, #sn-card, #xm-sn") or not p.count("#pxcard .pk-card"): raise TrialError("«xmas» و«santa» مطفيين: ولا وحدة لازم تطلع (وخانة الامتحان تبقى)")
    ctl(["santa"]); p.wait("document.querySelector('#season #xm-card')", 10, "«santa» مطفي: كارت الأعياد لازم يبقى")
    if p.count("#xm-sn, #sn-card"): raise TrialError("«santa» مطفي: الشارة لازم تختفي")
    ctl([]); p.wait("document.querySelector('#xm-card #xm-sn')", 10, "المفاتيح رجعت: الشارة لازم ترجع")
    # 🎆 ليلة 31/12: شارة «الليلة» على الكارت، وزر الألعاب أول بصفحة الأعياد
    p.clock(ms(datetime(Y, 12, 31, 20, 0, tzinfo=BG))); feed()
    p.wait("document.querySelectorAll('#nf-slot #nf-card [data-h]').length === 3 && document.querySelector('#season #xm-card')", 10, "ليلة رأس السنة: العدّاد الجبير ما طلع بأول الرئيسية ويا كارت الأعياد")
    if "باچر السنة الجديدة" not in (p.text("#xm-card .xm-mb") or ""): raise TrialError("سطر الكارت ليلة 31/12 لازم «باچر السنة الجديدة»")
    p.no_scroll("الرئيسية ليلة رأس السنة")
    p.click('#xm-open', "كارت الأعياد"); p.wait(HUB + " && (document.querySelector('#xm-page .xf-row') || {}).firstElementChild && document.querySelector('#xm-page .xf-row').firstElementChild.id === 'xf-fw'", 10, "ليلة رأس السنة: زر الألعاب لازم أول بصفحة الأعياد")
    p.shot("xmas_nye"); p.js("history.back(); 1"); p.wait("!document.querySelector('#xmhub')", 8, "صفحة الأعياد ما انسدت")
    p.errors("الأعياد بالرئيسية")

@journey("nye", "🎆 ليلة رأس السنة (31/12): العدّاد الجبير بأول الرئيسية ← الكبسولة بباقي الصفحات (مو بالزون) ← اللعبة: لوحة خفيفة، الموجة الجماعية، زحمة الدفعة، نوع الصاروخ، الصاروخ الجبير، هدف الدفعة ← العد لحد 12 و«2027» ← صورة الذكرى ← الرئيسية ترجع، وتختفي 2 الظهر (تلفون وآيباد)")
def j_nye(B, ctx):
    now = datetime.now(BG); Y = now.year if now.month == 12 else now.year - 1
    ms = lambda t: int(t.timestamp() * 1000); mid = ms(datetime(Y + 1, 1, 1, 0, 0, tzinfo=BG))
    p = Page(B, ctx); p.clock(mid - 4 * 3600_000); login(p, "student")
    p.js(f"(async () => {{ const m = await import('/js/rt.js'); await m.rt.patch('fw/{Y + 1}', {{ cfg: {{ on: true, start: {mid - 1800_000}, end: {mid + 1800_000}, by: 'x', at: 1 }} }}); return 1; }})()")
    HT = "[...document.querySelectorAll('#nf-card [data-h]')].map((x) => x.textContent).join(':')"
    def feed(): p.click('[data-tab="info"]'); view_ready(p, "دراستي"); p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية"); p.wait("document.querySelector('#nf-slot #nf-card [data-h], #nf-slot #nf-card .nh-b')", 8, "عدّاد رأس السنة ما طلع بأول الرئيسية")
    feed(); p.pump(1.2); t1 = p.js(HT)
    if not t1.startswith("03:29:"): raise TrialError(f"العدّاد لازم 3 ساعات و29 دقيقة لحد 11:30: {t1}")
    p.pump(1.3)
    if p.js(HT) == t1: raise TrialError("العدّاد واگف")
    if p.js("document.querySelector('#nf-card').getBoundingClientRect().bottom > innerHeight - 60"): raise TrialError("العدّاد مو بالشاشة الأولى")
    p.no_scroll("الرئيسية ليلة رأس السنة"); p.shot("nye_home")
    p.click('[data-tab="lectures"]'); view_ready(p, "المحاضرات"); p.wait("document.querySelector('#nf-pill') && !document.querySelector('#nf-pill').hidden && /3:2\\d:\\d\\d/.test(document.querySelector('#nf-pill').innerText)", 5, "كبسولة العد ما طلعت بالمحاضرات"); p.no_scroll("المحاضرات ويا الكبسولة")
    p.click('[data-tab="study"]'); p.pump(1.2)
    if p.js("!!(document.querySelector('#nf-pill') && document.querySelector('#nf-pill').offsetParent) || !!document.querySelector('#nf-pill')?.getClientRects().length"): raise TrialError("الكبسولة طلعت بالزون (لازم تركيز)")
    # اللعبة وقتها
    p.clock(mid - 600_000); feed(); p.wait("document.querySelector('#nf-card.live')", 6, "11:50: الكارت ما صار «بدت»")
    p.click("#nf-card", "عدّاد رأس السنة"); p.wait("document.querySelector('.nf-scene.on') && document.documentElement.classList.contains('nf-on')", 15, "صفحة الألعاب ما انفتحت")
    TAP = "((t, x, y) => document.querySelector('#nf-page').dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: x, clientY: y })))"
    # 🌊 الموجة الجماعية: 11:50 = الحلقات (من الساعة بس)، وبعدها عدّ للموجة الجاية
    p.wait("/موجة الحلقات .*هسة/.test(document.querySelector('#nf-wv.on')?.textContent || '') && document.querySelector('.nf-hit.wv')", 5, "11:50: موجة الحلقات ما بدت"); p.shot("nye_wave")
    # 👥 الزحمة: مجموع الدفعة قفز 500 بالقراءة الجاية ← وصاروخ الطالب نفسه يبقى يطلع وينحسب
    p.js(f"(async () => {{ const m = await import('/js/rt.js'); await m.rt.patch('fw/{Y + 1}', {{ s: {{ n: 480, p: 120 }} }}); return 1; }})()")
    p.wait("/480/.test(document.querySelector('#nf-cnt').innerText)", 16, "مجموع الدفعة ما وصل")
    p.js(f"(async () => {{ const m = await import('/js/rt.js'); await m.rt.patch('fw/{Y + 1}', {{ s: {{ n: 1080, p: 210 }} }}); return 1; }})()")
    p.wait("/صرنا 200 طالب/.test(document.querySelector('.nf-hit')?.textContent || '')", 16, "«صرنا 200 طالب سوية» ما طلعت")
    p.wait("/موجة الطقطقة .* بعد 4:\\d\\d/.test(document.querySelector('#nf-wv').textContent)", 20, "عدّ الموجة الجاية ما طلع")
    p.click('#nf-kinds [data-k="heart"]', "نوع الصاروخ")
    for i in range(3): p.js(f"{TAP}('pointerdown', {90 + i * 80}, 260); {TAP}('pointerup', {90 + i * 80}, 260); 1"); p.pump(.25)
    p.js(f"{TAP}('pointerdown', 200, 240); 1"); p.pump(.7)
    if not p.count(".nf-chg"): raise TrialError("الضغطة المطوّلة ما بيّنت الشحن")
    p.js(f"{TAP}('pointerup', 200, 240); 1"); p.pump(1.3)
    c = p.text("#nf-cnt") or ""
    if "صواريخك: 5" not in c or "باقي" not in c: raise TrialError(f"3 ضغطات + مطوّلة (2) = 5، ويا هدف الدفعة: {c}")
    p.shot("nye_live")
    # آيباد: مجموع نقاط اللوحات إله سقف (چان 4.3 مليون لكل طبقة ← يعلّگ)
    B.cdp.call("Emulation.setDeviceMetricsOverride", {"width": 1024, "height": 1366, "deviceScaleFactor": 2, "mobile": True}, p.sid); p.pump(1.2)
    px = p.js("[...document.querySelectorAll('.nf-fx, .nf-fx2')].map((c) => c.width * c.height)")
    if max(px) > 1.3e6: raise TrialError(f"لوحة الآيباد ثقيلة: {px}")
    if p.js("[...document.querySelectorAll('#nf-page, #nf-page *')].some((e) => /blur/.test(getComputedStyle(e).backdropFilter + getComputedStyle(e).filter)) || document.querySelector('.nf-page').getBoundingClientRect().height < innerHeight - 1"): raise TrialError("ضباب فوك السما المتحركة، أو الصفحة ما تملي الآيباد")
    p.shot("nye_ipad"); B.cdp.call("Emulation.setDeviceMetricsOverride", {"width": 390, "height": 844, "deviceScaleFactor": 2, "mobile": True}, p.sid)
    p.clock(mid - 6_000); p.wait("/^[1-6]$/.test(document.querySelector('#nf-ten').textContent)", 6, "آخر 10 ثواني ما طلعت"); p.wait(f"document.querySelector('#nf-clock').innerText.includes('{Y + 1}') && document.querySelector('#nf-clock.ny')", 12, "الساعة 12: السنة الجديدة ما طلعت"); p.pump(4.5); p.shot("nye_midnight")
    # 📸 صورة الذكرى
    p.clock(mid + 40_000); p.wait("document.querySelector('#nf-mem') && !document.querySelector('#nf-mem').hidden", 8, "زر صورة الذكرى ما طلع بعد 12"); p.click("#nf-mem", "صورة الذكرى")
    p.wait("document.querySelector('.nf-card img')?.naturalWidth === 1080", 15, "صورة الذكرى ما انرسمت"); p.pump(.5); p.shot("nye_memory"); p.click(".nf-card [data-x]", "رجوع للسما"); p.wait("!document.querySelector('.nf-card')", 4, "صورة الذكرى ما انسدت")
    close_sheet(p); p.wait("!document.documentElement.classList.contains('nf-on') && getComputedStyle(document.querySelector('#app')).visibility === 'visible'", 5, "الرئيسية بقت مخفية بعد ما انسدت اللعبة")
    feed()
    if "سنة سعيدة" not in (p.text("#nf-card") or ""): raise TrialError("بعد 12: الكارت لازم «سنة سعيدة»")
    p.clock(ms(datetime(Y + 1, 1, 1, 14, 5, tzinfo=BG))); p.click('[data-tab="info"]'); view_ready(p, "دراستي"); p.click('[data-tab="feed"]'); view_ready(p, "الرئيسية"); p.pump(1.5)
    if p.count("#nf-card, #nf-pill, #nf-slot"): raise TrialError("1/1 بعد 2 الظهر: العدّاد لازم يختفي")
    p.errors("ليلة رأس السنة")

# ---------------- التشغيل ----------------
def main():
    print("🧪 التجربة — Chrome حقيقي بحجم التلفون (390×844)")
    # خادم محلي للمستودع (يوكف ويرجع بنفس البورت لتجربة «بدون نت»)
    with socket.socket() as so: so.bind(("127.0.0.1", 0)); port = so.getsockname()[1]
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
        def end_headers(self): self.send_header("Cache-Control", "no-store"); super().end_headers()
        def do_GET(self):   # ⚡ __/shell.json مثل المنشور (shell_manifest.py) — حتى رحلة offline تجرّب الفتح الفوري نفسه
            if self.path.split("?")[0] != "/__/shell.json": return super().do_GET()
            sw = open(os.path.join(ROOT, "sw.js"), encoding="utf-8").read(); L = json.loads("[" + re.search(r"const SHELL = \[(.*?)\];", sw, re.S).group(1).rstrip().rstrip(",") + "]")
            fx = lambda u: (lambda f: f + "index.html" if not f or f.endswith("/") else f)(u.split("?")[0].removeprefix("./"))
            b = json.dumps({"v": re.search(r'const CACHE = "([^"]+)"', sw).group(1), "f": {u: hashlib.sha256(open(os.path.join(ROOT, fx(u)), "rb").read()).hexdigest() for u in L}}).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
    Hd = functools.partial(Q, directory=ROOT)
    http.server.ThreadingHTTPServer.allow_reuse_address = True
    box = {"srv": None}
    def server(on):
        if on and not box["srv"]:
            box["srv"] = http.server.ThreadingHTTPServer(("127.0.0.1", port), Hd); threading.Thread(target=box["srv"].serve_forever, daemon=True).start()
        elif not on and box["srv"]: box["srv"].shutdown(); box["srv"].server_close(); box["srv"] = None
    server(True)
    B = Browser(); B.base, B.server = f"http://127.0.0.1:{port}", server
    B.ctxs = []
    def new_ctx():   # كل رحلة بتلفون نظيف (تخزين وكاش و service worker مستقلين)
        c = B.cdp.call("Target.createBrowserContext", {"disposeOnDetach": True})["browserContextId"]; B.ctxs.append(c); return c
    B.new_ctx = new_ctx
    fails, t_all = [], time.time()
    try:
        for name, (title, f) in J.items():
            if ONLY and name not in ONLY: continue
            t0, ok, err = time.time(), False, ""; B.warns = []
            for attempt in (1, 2):   # محاولتين: إذا الثانية نجحت نكتب ⚠️ (مو ❌)
                ctx = B.new_ctx()
                try: f(B, ctx); ok = True
                except (TrialError, ConnectionError, OSError) as e: err = str(e)
                finally:
                    for sid, pg in list(B.pages.items()):
                        try: B.cdp.call("Target.closeTarget", {"targetId": pg.tid}, timeout=10)
                        except Exception: pass
                        B.pages.pop(sid, None)
                    for c in B.ctxs:
                        try: B.cdp.call("Target.disposeBrowserContext", {"browserContextId": c}, timeout=10)
                        except Exception: pass
                    B.ctxs.clear(); server(True)
                if ok: break
            mark = "✅" if ok and attempt == 1 else "⚠️ " if ok else "❌"
            print(f"{mark} {title} ({time.time() - t0:.0f} ث){'' if ok else ' — ' + err}{' — نجحت بالمحاولة الثانية: ' + err if ok and attempt == 2 else ''}")
            for w in dict.fromkeys(B.warns): print(f"   ⚠️ تنبيه: {w}")
            if not ok: fails.append(name)
    finally:
        B.close(); server(False)
    print(f"\nالتجربة: {len([n for n in J if not ONLY or n in ONLY]) - len(fails)} عبرت · {len(fails)} فشلت · {time.time() - t_all:.0f} ثانية")
    return 1 if fails else 0

if __name__ == "__main__":
    sys.exit(main())
