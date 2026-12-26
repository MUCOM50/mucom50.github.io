# 🚦 فحص الموقع قبل ما ينشر أي تحديث (بدون أسرار، وبدون أي حزم خارجية): إذا أي فحص فشل، التحديث ما ينشر والموقع يبقى على آخر نسخة سليمة
#  1) كل ملف JS ينقرا بدون خطأ: ملفات التطبيق كـ modules، والسكربتات العادية (frame، boot-guard، sw) كسكربتات
#  2) كل import يأشّر على ملف موجود، وكل اسم مستورد موجود فعلاً بالملف (هذا نوع العطل اللي يوكّف التطبيق كله)
#  3) كل ملف تطلبه الصفحات (index.html و hx/index.html) موجود، وماكو كلاسين بنفس الاسم بـ styles.css واحد منهم يغطي الشاشة
#  3د) 👁️ ألوان النص تنقرا بكل الأشكال (تباين 4.5:1) — حساب بس
#  4) تشغيل حقيقي بمتصفح Chrome بدون شاشة: الصفحة لازم توصل لواجهة الدخول (تنرسم بالـ JS، فإذا التطبيق ما اشتغل ما تطلع)
#  5) 📜 فحص الدستور (.github/scripts/constitution.py) — كل مادة 🤖 بـ CONSTITUTION.md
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

# 1ب) 📱 آيفونات iOS 16.3 وأقدم: regex literal بيه lookbehind ‎(?<= / ?<!)‎ = الملف كله ما ينقرا هناك (عطل 22–26/12: خانة الامتحان ما طلعت لطلاب أبد).
#     بنص عادي (new RegExp) يجوز بس ويا بديل إذا المتصفح ما يدعمه (مثل LB بـ trcheck.js).
_LBX = re.compile(r'(?<![\w)\]$])/(?![/*])(?:[^/\\\n\[]|\\.|\[(?:[^\]\\\n]|\\.)*\])*\(\?<[=!]')
for f in sorted(set(MODULES) | set(CLASSIC)):
    fp = os.path.join(ROOT, f)
    if not os.path.exists(fp): continue
    for i, l in enumerate(src(f).split("\n"), 1):
        if _LBX.search(l): bad(f"{f}:{i}: regex بيه lookbehind — آيفونات iOS 16.3 وأقدم ما تقرا الملف كله؛ بدّله بمجموعة ‎(…)‎ و $1")

# 3) ملفات الصفحات
for page in ["index.html", "hx/index.html", "write/index.html", "brain/index.html", "move/index.html"]:   # brain/ = مجسم «العقل» · move/ = صفحة النقل (مستقلتين)
    if not os.path.exists(os.path.join(ROOT, page)): continue
    h = src(page)
    for spec in re.findall(r"<(?:script|link)[^>]+(?:src|href)=[\"']([^\"'#]+)[\"']", h):
        if re.match(r"^(https?:|data:|//|mailto:)", spec): continue
        t = os.path.normpath(os.path.join(os.path.dirname(page), spec.split("?")[0]))
        if not os.path.exists(os.path.join(ROOT, t)): bad(f"{page}: يطلب ملف مو موجود «{spec}»")

# 3أ) 📴 المنصة تشتغل بدون نت: كل ملف JS لازم يكون بقائمة SHELL بـ sw.js (وإلا ذاك القسم ما يفتح بدون نت)،
#     وكل ملف بالقائمة لازم موجود (ملف ناقص = تثبيت الـ service worker يفشل كله)
if os.path.exists(os.path.join(ROOT, "sw.js")):
    m = re.search(r"const SHELL = \[(.*?)\];", src("sw.js"), re.S)
    shell = set(re.findall(r"\"([^\"]+)\"", m.group(1))) if m else set()
    for f in sorted(rel(p) for p in glob.glob(os.path.join(ROOT, "js", "*.js"))):
        if f not in shell: bad(f"sw.js: «{f}» مو بقائمة SHELL — ضيفه حتى يشتغل بدون نت")
    for f in sorted(shell):
        if f.endswith("/") or "?" in f: continue
        if not os.path.exists(os.path.join(ROOT, f)): bad(f"sw.js: بقائمة SHELL ملف مو موجود «{f}» — تثبيت الـ service worker يفشل")
    # ⚡ التجهيز وقت الفراغ (app.js WARM_JS): كل ملف بالقائمة لازم موجود
    w = re.search(r"const WARM_JS = \[(.*?)\];", src("js/app.js"))
    for f in (re.findall(r"\"([a-z0-9]+)\"", w.group(1)) if w else []):
        if not os.path.exists(os.path.join(ROOT, "js", f + ".js")): bad(f"app.js: WARM_JS بيها ملف مو موجود «js/{f}.js» — شيله أو صحّح اسمه")

# 3ب) تعارض أسماء الكلاسات بـ styles.css (عطل 7/12: جذر القارئ «.rd» چان طبقة بحجم الشاشة، ونفس الاسم لشارة «النص كامل» بالتبليغات ← دائرة رمادية فوق الرئيسية)
#     إذا كلاس وحده (‎.x‎) يغطي الشاشة (position fixed/absolute + inset/top…:0)، وبنفس الوقت اكو قاعدة ‎.y .x‎ تستهدفه بسياق ثاني ← غالباً شغلتين بنفس الاسم
CSS_OK = {("lx-top", ".preview-frame .lx-top"), ("zp", ".img-zoom .zp"), ("sl-slide", ".sc-eye .sl-slide")}   # راجعناهن: نفس الشي بمكان ثاني، مو تعارض
CSS_FILES = [f for f in ["styles.css", "ink.css", "glass.css"] if os.path.exists(os.path.join(ROOT, f))]   # ink.css: «دفتري» (يتحمّل فوق المنصة)
if CSS_FILES:
    css = re.sub(r"/\*.*?\*/", "", "\n".join(src(f) for f in CSS_FILES), flags=re.S)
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
            bad(f"styles.css/ink.css: الكلاس «.{m.group(2)}» يغطي الشاشة، وبنفس الوقت «{one}» يستعمله بمكان ثاني — بدّل اسم وحد منهم")

# 3ج) كلاس يغطي الشاشة بـ ink.css لازم ما يكون مستعمل بأي مكان ثاني بالمنصة أو Hx50 (مثل «lib» بأزرار Hx50 — لهذا جذر المكتبة «.rdl»)
INK_OWN = {"js/reader.js", "js/inklib.js", "js/write.js", "js/inkpdf.js", "js/inkdb.js", "js/inkgeo.js", "write/index.html"}
if os.path.exists(os.path.join(ROOT, "ink.css")):
    ic = re.sub(r"/\*.*?\*/", "", src("ink.css"), flags=re.S); icover = set()
    for sel, body in re.findall(r"([^{}]+)\{([^{}]*)\}", ic):
        if re.search(r"position\s*:\s*(fixed|absolute)", body) and re.search(r"inset\s*:\s*0", body):
            for one in sel.split(","):
                m = re.fullmatch(r"\s*\.([A-Za-z][\w-]*)\s*", one)
                if m: icover.add(m.group(1))
    others = [f for f in sorted(glob.glob(os.path.join(ROOT, "js", "*.js")) + glob.glob(os.path.join(ROOT, "hx", "*.js")) + [os.path.join(ROOT, "index.html"), os.path.join(ROOT, "hx", "index.html")]) if os.path.relpath(f, ROOT) not in INK_OWN and os.path.exists(f)]
    for f in others:
        t = open(f, encoding="utf-8", errors="replace").read()
        for c in icover:
            if re.search(r"class(?:Name)?\s*=\s*[\"'`][^\"'`]*(?<![\w-])" + re.escape(c) + r"(?![\w-])", t) or re.search(r"classList\.(?:add|toggle)\(\s*[\"']" + re.escape(c) + r"[\"']", t):
                bad(f"{os.path.relpath(f, ROOT)}: يستعمل الكلاس «{c}» — وهو بـ ink.css طبقة تغطي الشاشة. بدّل الاسم")

# 3د) 👁️ ألوان النص تنقرا (تباين 4.5:1 — 23/12: الرمادي چان 3.2 والذهبي 2.8 بنص الشاشات): الأشكال الثلاثة، فاتح وليلي، والزون، وألوان خانة الامتحان الـ25
#     حساب بس (بلا متصفح). لون جديد = ينحسب وحده؛ النص الذهبي = var(--gold-t) مو var(--gold/--notice)، والنص على الأحمر = var(--urgent-ink)
if os.path.exists(os.path.join(ROOT, "styles.css")):
    css, V, st = re.sub(r"/\*.*?\*/", "", src("styles.css") + (src("glass.css") if os.path.exists(os.path.join(ROOT, "glass.css")) else ""), flags=re.S), {}, []
    for m in re.finditer(r"([^{}]*)([{}])", css):
        if m.group(2) == "{": st.append(m.group(1).split(";")[-1].strip()); continue
        if not st: continue
        sel = st.pop(); med = "".join(x for x in st if x.startswith("@")).replace(" ", ""); dk = "prefers-color-scheme:dark" in med
        if med and not dk: continue
        for one in (x.strip() for x in sel.split(",")):
            if re.fullmatch(r"(:root|(html\[data-skin=\w+\] ?)?(\.pxapp|body\.tab-study)?)", one): V.setdefault((one, dk), {}).update(re.findall(r"--([\w-]+)\s*:\s*([^;]+)", m.group(1)))
    hx = lambda h: tuple(int(("".join(c * 2 for c in h[1:]) if len(h) == 4 else h[1:])[k:k + 2], 16) for k in (0, 2, 4))
    lum = lambda c: sum(w * (v / 3294.6 if v <= 10.31 else ((v / 255 + .055) / 1.055) ** 2.4) for w, v in zip((.2126, .7152, .0722), c))
    cr = lambda a, b: (max(lum(a), lum(b)) + .05) / (min(lum(a), lum(b)) + .05)
    mix = lambda a, b, p: tuple(a[k] * p + b[k] * (1 - p) for k in range(3))
    CT = [int(x) / 100 for x in re.findall(r"--ct:color-mix\(in srgb,var\(--c,.*?\)\) (\d+)%,#(?:000|fff)\)", css)]   # خانة الامتحان: نص الألوان (فاتح، ليلي)
    PAIRS = [(t, b) for t in ("ink", "ink-2", "muted", "gold-t", "ok-t", "warn-t", "vio-t", "accent", "urgent", "exams") for b in ("paper", "card")] + [("urgent", "urgent-soft"), ("exams", "exams-soft"), ("accent", "accent-soft"), ("accent-ink", "accent"), ("urgent-ink", "urgent")]
    for skin in [""] + sorted({m.group(1) for o, _ in V for m in [re.match(r"(html\[data-skin=\w+\])$", o)] if m}):
        for dark in (False, True):
            for sc, where in (("", ""), ("body.tab-study", " (الزون)"), (".pxapp", " (خانة الامتحان)")):
                P = {}
                for o in [":root", skin] + ([sc, f"{skin} {sc}".strip()] if sc else []):
                    if o: P.update(V.get((o, False), {})); P.update(V.get((o, True), {}) if dark else {})
                def val(k, n=0):
                    v = P.get(k, "").strip(); m = re.match(r"var\(--([\w-]+)", v)
                    q = re.fullmatch(r"rgba\((\d+),(\d+),(\d+),([\d.]+)\)", v)   # 🫧 الزجاج شفاف: اللون ينحسب فوق الخلفية
                    if q and k != "paper" and val("paper"): return mix(tuple(int(q.group(x)) for x in (1, 2, 3)), val("paper"), float(q.group(4)))
                    return val(m.group(1), n + 1) if m and n < 6 else hx(v) if re.fullmatch(r"#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})", v) else None
                nm = f"{(re.search(r'=(.+)]', skin) or [0, 'الذهبي'])[1]}{' الليلي' if dark else ''}{where}"
                for t, b in PAIRS:
                    x, y = val(t), val(b)
                    if x and y and cr(x, y) < 4.5: bad(f"styles.css — {nm}: نص --{t} على --{b} تباينه {cr(x, y):.2f} (لازم 4.5) — ما ينقرا زين")
                if sc == ".pxapp" and len(CT) == 2:
                    for k in P:
                        c = val(k) if re.match(r"(lc|tc|fc)-", k) else None
                        if c and min(cr(mix(c, (255,) * 3 if dark else (0,) * 3, CT[dark]), g) for b in ("paper", "card") for g in (val(b), mix(c, val(b), .24 if dark else .10))) < 4.5: bad(f"styles.css — {nm}: لون --{k} ككلام صغير ما ينقرا زين (لازم 4.5) — غمّقه{'' if not dark else ' أو فتّحه'}")
    for f in ("styles.css", "ink.css"):
        if os.path.exists(os.path.join(ROOT, f)) and re.search(r"(?<![-\w])color:(var\(--notice,#A8803A\)|#888\b)", src(f)): bad(f"{f}: نص بلون ما ينقرا (var(--notice,#A8803A) أو #888) — الذهبي للنص = var(--gold-t)، والرمادي = var(--muted)")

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
        for path, mark, what in [("/?demo", r'class="landing|id="g"', "واجهة الدخول"), ("/write/?demo", r'class="rdl', "مكتبة «دفتري» المستقلة")]:
            ok = False
            for attempt in range(2):   # مرتين: النت البطيء مرات يأخّر مكتبات الـ CDN
                r = subprocess.run([chrome, "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-extensions", "--virtual-time-budget=20000",
                                    "--dump-dom", f"http://127.0.0.1:{port}{path}"], capture_output=True, text=True, timeout=120)
                if re.search(mark, r.stdout): ok = True; break
            print(("✅" if ok else "❌"), f"التشغيل بالمتصفح ({path}): {what} {'طلعت' if ok else 'ما طلعت'}")
            if not ok: bad(f"التطبيق ما اشتغل بالمتصفح ({path}) — {what} ما طلعت")
    srv.shutdown()

# 5) 📜 الدستور (CONSTITUTION.md): كل مادة 🤖 تنفحص — إذا وحدة انكسرت، التحديث ما ينشر (BASE_SHA = النسخة اللي قبل، لرقم الكاش والصور)
cr = subprocess.run([sys.executable, os.path.join(ROOT, ".github", "scripts", "constitution.py"), ROOT], capture_output=True, text=True)
print(cr.stdout.rstrip())
if cr.returncode != 0: bad("الدستور: مادة انكسرت (شوف فوك) — الإضافة ما تنضاف لحد ما تتعالج")

# 6) 🧪 التجربة (م21): رحلات الطالب والممثل بمتصفح حقيقي بحجم التلفون — إذا رحلة فشلت، التحديث ما ينشر
if "--no-browser" not in sys.argv and "--no-trial" not in sys.argv and not errs:
    tr = subprocess.run([sys.executable, os.path.join(ROOT, ".github", "scripts", "trial.py"), ROOT], capture_output=True, text=True, timeout=1200)
    print(tr.stdout.rstrip())
    if tr.returncode != 0: bad("التجربة: رحلة فشلت (شوف فوك) — التحديث ما ينشر لحد ما تتصلّح" + (f" · {tr.stderr.strip().splitlines()[-1][:200]}" if tr.stderr.strip() else ""))

print(f"\n{len(MODULES)} module · {len(CLASSIC)} سكربت عادي · الأخطاء: {len(errs)}")
sys.exit(1 if errs else 0)
