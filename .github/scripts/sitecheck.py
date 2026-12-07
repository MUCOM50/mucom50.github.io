# 🚦 فحص الموقع قبل ما ينشر أي تحديث (بدون أسرار، وبدون أي حزم خارجية): إذا أي فحص فشل، التحديث ما ينشر والموقع يبقى على آخر نسخة سليمة
#  1) كل ملف JS ينقرا بدون خطأ: ملفات التطبيق كـ modules، والسكربتات العادية (frame، boot-guard، sw) كسكربتات
#  2) كل import يأشّر على ملف موجود، وكل اسم مستورد موجود فعلاً بالملف (هذا نوع العطل اللي يوكّف التطبيق كله)
#  3) كل ملف تطلبه الصفحات (index.html و hx/index.html) موجود، وماكو كلاسين بنفس الاسم بـ styles.css واحد منهم يغطي الشاشة
#  4) تشغيل حقيقي بمتصفح Chrome بدون شاشة: الصفحة لازم توصل لواجهة الدخول (تنرسم بالـ JS، فإذا التطبيق ما اشتغل ما تطلع)
#  الاستعمال: python3 sitecheck.py <جذر الموقع> [--no-browser]
import os, re, sys, subprocess, glob, threading, http.server, functools, socket

ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else ".")
errs = []
def bad(msg): errs.append(msg); print("❌", msg)
rel = lambda p: os.path.relpath(p, ROOT)

CLASSIC = {"js/frame.js", "js/boot-guard.js", "sw.js", "__/auth/rescue.js"}
MODULES = sorted({rel(p) for p in glob.glob(os.path.join(ROOT, "js", "*.js")) + glob.glob(os.path.join(ROOT, "hx", "*.js"))} - CLASSIC)

# 1) القراءة (syntax)
for f in MODULES:
    with open(os.path.join(ROOT, f), "rb") as fh:
        r = subprocess.run(["node", "--input-type=module", "--check"], stdin=fh, capture_output=True, text=True)
    if r.returncode: bad(f"{f}: {(r.stderr.strip().splitlines() or ['?'])[-1][:200]}")
for f in sorted(CLASSIC):
    if os.path.exists(os.path.join(ROOT, f)):
        r = subprocess.run(["node", "--check", os.path.join(ROOT, f)], capture_output=True, text=True)
        if r.returncode: bad(f"{f}: {(r.stderr.strip().splitlines() or ['?'])[-1][:200]}")

# 2) الربط بين الملفات (import/export)
def src(f): return open(os.path.join(ROOT, f), encoding="utf-8", errors="replace").read()
EXP = {}
def exports(f):
    if f in EXP: return EXP[f]
    s = src(f); names = set()
    names |= set(re.findall(r"^\s*export\s+(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)", s, re.M))
    names |= set(re.findall(r"^\s*export\s+(?:const|let|var|class)\s+([A-Za-z_$][\w$]*)", s, re.M))
    for m in re.finditer(r"^\s*export\s*\{([^}]*)\}", s, re.M):
        for part in m.group(1).split(","):
            part = part.strip()
            if part: names.add(re.split(r"\s+as\s+", part)[-1].strip())
    if re.search(r"^\s*export\s+default\b", s, re.M): names.add("default")
    star = bool(re.search(r"^\s*export\s*\*\s*from", s, re.M))
    EXP[f] = (names, star); return EXP[f]
def resolve(f, spec):
    if not spec.startswith("."): return None   # روابط خارجية (CDN) ما تنفحص هنا
    return os.path.normpath(os.path.join(os.path.dirname(f), spec.split("?")[0]))
IMP = re.compile(r"^\s*(?:import|export)\s+([^;]*?)\s+from\s+[\"']([^\"']+)[\"']", re.M | re.S)
for f in MODULES:
    s = src(f)
    for m in IMP.finditer(s):
        clause, spec = m.group(1), m.group(2); t = resolve(f, spec)
        if t is None: continue
        if not os.path.exists(os.path.join(ROOT, t)): bad(f"{f}: يستورد ملف مو موجود «{spec}»"); continue
        if not t.endswith(".js") or t.startswith("vendor/"): continue
        names, star = exports(t)
        if star: continue
        want = []
        b = re.search(r"\{([^}]*)\}", clause)
        if b:
            for part in b.group(1).split(","):
                part = part.strip()
                if part and not part.startswith("type "): want.append(re.split(r"\s+as\s+", part)[0].strip())
        head = clause.split("{")[0].strip().rstrip(",").strip()
        if head and not head.startswith("*") and clause.lstrip().startswith("import") is False and m.group(0).lstrip().startswith("import"): want.append("default")
        for w in want:
            if w and w not in names and not re.search(r"^\s*export\s+(?:const|let|var)\s[^;]*\b" + re.escape(w) + r"\s*=", src(t), re.M):
                bad(f"{f}: يستورد «{w}» من {t} وهو مو موجود بيه")
    for line in s.splitlines():
        if line.lstrip().startswith("//"): continue
        for spec in re.findall(r"import\(\s*[\"'](\.[^\"']+)[\"']\s*\)", line):
            t = resolve(f, spec)
            if t and not os.path.exists(os.path.join(ROOT, t)): bad(f"{f}: يحمّل ملف مو موجود «{spec}»")

# 3) ملفات الصفحات
for page in ["index.html", "hx/index.html"]:
    if not os.path.exists(os.path.join(ROOT, page)): continue
    h = src(page)
    for spec in re.findall(r"<(?:script|link)[^>]+(?:src|href)=[\"']([^\"'#]+)[\"']", h):
        if re.match(r"^(https?:|data:|//|mailto:)", spec): continue
        t = os.path.normpath(os.path.join(os.path.dirname(page), spec.split("?")[0]))
        if not os.path.exists(os.path.join(ROOT, t)): bad(f"{page}: يطلب ملف مو موجود «{spec}»")

# 3ب) تعارض أسماء الكلاسات بـ styles.css (عطل 7/12: جذر القارئ «.rd» چان طبقة بحجم الشاشة، ونفس الاسم لشارة «النص كامل» بالتبليغات ← دائرة رمادية فوق الرئيسية)
#     إذا كلاس وحده (‎.x‎) يغطي الشاشة (position fixed/absolute + inset/top…:0)، وبنفس الوقت اكو قاعدة ‎.y .x‎ تستهدفه بسياق ثاني ← غالباً شغلتين بنفس الاسم
CSS_OK = {("lx-top", ".preview-frame .lx-top"), ("zp", ".img-zoom .zp"), ("sl-slide", ".sc-eye .sl-slide")}   # راجعناهن: نفس الشي بمكان ثاني، مو تعارض
if os.path.exists(os.path.join(ROOT, "styles.css")):
    css = re.sub(r"/\*.*?\*/", "", src("styles.css"), flags=re.S)
    rules = re.findall(r"([^{}]+)\{([^{}]*)\}", css)
    cover = set()
    for sel, body in rules:
        if re.search(r"position\s*:\s*(fixed|absolute)", body) and re.search(r"inset\s*:\s*0|(?<![\w-])(top|left|right|bottom)\s*:\s*0", body):
            for one in sel.split(","):
                m = re.fullmatch(r"\s*\.([A-Za-z][\w-]*)\s*", one)
                if m: cover.add(m.group(1))
    for sel, body in rules:
        for one in sel.split(","):
            one = one.strip(); m = re.fullmatch(r"(.+?)\s+\.([A-Za-z][\w-]*)", one)
            if not m or m.group(2) not in cover or (m.group(2), one) in CSS_OK: continue
            anc = m.group(1).strip()
            if re.match(r"^(html|body|:root|\[data-theme)", anc) or re.search(r"(^|[\s>+~])\." + re.escape(m.group(2)) + r"(?![\w-])", anc): continue
            bad(f"styles.css: الكلاس «.{m.group(2)}» يغطي الشاشة، وبنفس الوقت «{one}» يستعمله بمكان ثاني — بدّل اسم وحد منهم")

# 4) تشغيل حقيقي
if "--no-browser" not in sys.argv and not errs:
    with socket.socket() as so: so.bind(("127.0.0.1", 0)); port = so.getsockname()[1]
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    H = functools.partial(Q, directory=ROOT)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
    chrome = next((c for c in ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"] if subprocess.run(["which", c], capture_output=True).returncode == 0), None)
    if not chrome: bad("ماكو متصفح Chrome بالجهاز حتى أجرّب التشغيل")
    else:
        for path, mark, what in [("/?demo", r'class="landing|id="g"', "واجهة الدخول")]:
            ok = False
            for attempt in range(2):   # مرتين: النت البطيء مرات يأخّر مكتبات الـ CDN
                r = subprocess.run([chrome, "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-extensions", "--virtual-time-budget=20000",
                                    "--dump-dom", f"http://127.0.0.1:{port}{path}"], capture_output=True, text=True, timeout=120)
                if re.search(mark, r.stdout): ok = True; break
            print(("✅" if ok else "❌"), f"التشغيل بالمتصفح ({path}): {what} {'طلعت' if ok else 'ما طلعت'}")
            if not ok: bad(f"التطبيق ما اشتغل بالمتصفح ({path}) — {what} ما طلعت")
    srv.shutdown()

print(f"\n{len(MODULES)} module · {len(CLASSIC)} سكربت عادي · الأخطاء: {len(errs)}")
sys.exit(1 if errs else 0)
