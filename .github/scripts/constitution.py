# 📜 فحص الدستور (CONSTITUTION.md) — أي إضافة لازم تعبره قبل ما تنضاف (طلب حسن 2026-12-12 23:04)
#   كل مادة 🤖 بالدستور إلها فحص هنا. إذا مادة انكسرت: الفحص يفشل، والتحديث ما ينشر (pages.yml ← sitecheck.py يشغّله)،
#   والموقع يبقى على آخر نسخة سليمة، وحسن يوصله إشعار (health.py يراقب pages.yml).
#   الاستعمال: python3 .github/scripts/constitution.py [جذر المستودع] [--base <git ref>] [--report <ملف.json>]
#     --base: يقارن ويا نسخة قبل (م8: رقم الكاش والصور) — بالـ CI = github.event.before، وبالجلسة: --base origin/main
#     --report: يكتب النتيجة JSON (تنشر ويا الموقع: __/constitution.json ← لوحة «📜 الدستور» بالإدارة)
#   بدون أي حزم خارجية. ما يطبع أي سر (بس اسم الملف ورقم السطر).
import os, re, sys, json, subprocess, datetime

ARGS = sys.argv[1:]
def opt(name):
    if name in ARGS:
        i = ARGS.index(name); return ARGS[i + 1] if i + 1 < len(ARGS) else ""
    return None
ROOT = os.path.abspath(next((a for a in ARGS if not a.startswith("--") and a not in (opt("--base"), opt("--report"))), "."))
BASE = opt("--base") if opt("--base") is not None else os.environ.get("BASE_SHA", "")
REPORT = opt("--report")
P = lambda *a: os.path.join(ROOT, *a)
def read(f):
    try: return open(P(f), encoding="utf-8", errors="replace").read()
    except OSError: return ""
def git(*a):
    r = subprocess.run(["git", "-C", ROOT, *a], capture_output=True, text=True)
    return r.stdout if r.returncode == 0 else None

# ---------- الدستور نفسه: المواد والاستثناءات ----------
DOC = read("CONSTITUTION.md")
if not DOC: print("❌ CONSTITUTION.md مو موجود"); sys.exit(1)
ARTS = [(int(n), mark, t.strip()) for n, mark, t in re.findall(r"^\*\*م(\d+)\s*(🤖|👀)\s*(.+?)\*\*\s*$", DOC, re.M)]
today = datetime.date.today().isoformat()
EXC = []   # (رقم المادة، الملف) — من جدول «الاستثناءات المؤقتة»، لحد تاريخ نهايته بس
sec = DOC.split("## الاستثناءات المؤقتة", 1)[1].split("\n## ", 1)[0] if "## الاستثناءات المؤقتة" in DOC else ""
for row in re.findall(r"^\|\s*م?(\d+)\s*\|\s*([^|]+?)\s*\|[^|]*\|\s*([0-9-]{10})\s*\|\s*$", sec, re.M):
    if row[2] >= today: EXC.append((int(row[0]), row[1].strip("` ")))
def excepted(n, f): return any(a == n and (f == g or f.startswith(g.rstrip("/") + "/")) for a, g in EXC)

# ---------- ملفات المستودع ----------
tracked = git("ls-files")
FILES = sorted(tracked.split("\n")[:-1]) if tracked is not None else sorted(
    os.path.relpath(os.path.join(d, x), ROOT) for d, _, fs in os.walk(ROOT) if "/.git" not in d for x in fs)
BIN = re.compile(r"\.(png|jpe?g|webp|gif|ico|svg|mp3|m4a|wav|ogg|mp4|webm|pdf|woff2?|ttf|otf|zip|apk|aab|jar|keystore|jks|bin|enc|wasm|bcmap|pfb)$", re.I)
TEXT = [f for f in FILES if not BIN.search(f) and not f.startswith("vendor/") and os.path.isfile(P(f)) and os.path.getsize(P(f)) < 3_000_000]
JS = [f for f in TEXT if re.match(r"(js|hx|write)/[^/]+\.(m?js)$", f)]

R = {}   # رقم المادة ← {"ok", "msg": [], "skip"}
def res(n, problems, ok_msg, skip=None):
    probs = [(f, m) for f, m in problems if not excepted(n, f)]
    R[n] = {"ok": None if skip else not probs, "skip": skip, "msg": [f"{f}: {m}" if f else m for f, m in probs][:12] or ([skip] if skip else [ok_msg])}

# م1 لا أسرار بالمستودع
def m1():
    cfg = re.search(r'apiKey:\s*"(AIza[0-9A-Za-z_\-]{35})"', read("js/config.js"))
    pub = cfg.group(1) if cfg else None   # مفتاح Firebase العام للويب (مسموح)
    PAT = [("مفتاح خاص", r"-----BEGIN (?:RSA |EC |OPENSSH |DSA |)PRIVATE KEY-----"),
           ("مفتاح حساب خدمة", r'"private_key"\s*:\s*"-----BEGIN'),
           ("مفتاح Google API", r"AIza[0-9A-Za-z_\-]{35}"),
           ("مفتاح OpenAI/OpenRouter", r"\bsk-(?:or-v1-|proj-)?[A-Za-z0-9_\-]{32,}"),
           ("مفتاح Anthropic", r"\bsk-ant-[A-Za-z0-9_\-]{20,}"),
           ("مفتاح Groq", r"\bgsk_[A-Za-z0-9]{40,}"),
           ("توكن GitHub", r"\b(?:ghp|gho|ghs|ghu)_[A-Za-z0-9]{36}\b|\bgithub_pat_[A-Za-z0-9_]{60,}"),
           ("توكن Slack", r"\bxox[abpr]-[A-Za-z0-9-]{10,}"),
           ("توكن بوت Telegram", r"\b\d{8,10}:AA[A-Za-z0-9_\-]{33}\b")]
    out = []
    for f in TEXT:
        if f in (".github/scripts/constitution.py", "CONSTITUTION.md"): continue
        for i, line in enumerate(read(f).split("\n"), 1):
            for what, rx in PAT:
                for m in re.finditer(rx, line):
                    if what == "مفتاح Google API" and m.group(0) == pub: continue
                    out.append((f, f"سطر {i}: {what} مكشوف — شيله وحطه بـ GitHub Secrets أو إعدادات المنصة")); break
    res(1, out, f"ماكو أسرار مكشوفة ({len(TEXT)} ملف انفحص)")

# م2 لا بيانات طلاب مكشوفة
def m2():
    out = [(f, "ملف جداول (قائمة أسماء/درجات؟) — البيانات تنحفظ مشفّرة بس") for f in FILES if re.search(r"\.(csv|tsv|xlsx?|ods|numbers)$", f, re.I)]
    out += [(f, "ملف استيراد مو مشفّر — لازم .enc (qimport)") for f in FILES if f.startswith(".github/import/") and not f.endswith(".enc")]
    out += [(f, "اسم الملف يوحي بأسماء أو درجات طلاب") for f in FILES
            if re.search(r"(^|/)(roster|grades?|marks|students?|names)[^/]*\.(json|txt)$", f, re.I) and not f.startswith("tests/")]
    res(2, out, "ماكو قوائم أو درجات أو أجوبة مكشوفة")

# م4 القواعد بالـ commit بس
def m4():
    EM = re.compile(r"[A-Za-z0-9._%+-]+@(?!example\.|test\b|test\.)[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
    out = []
    for f in FILES:
        if re.search(r"(^|/)(firestore\.rules|database\.rules\.json|storage\.rules)$|firestore-rules-v\d+", f):
            out.append((f, "ملف قواعد كامل — القواعد تتغيّر بملفات تبديل .github/rules/sec-*.json بس"))
        if (f.endswith(".rules") or f.startswith(".github/rules/") or f.startswith(".github/rtdb/")) and f in TEXT and EM.search(read(f)):
            out.append((f, "بيه إيميل — نسخ القواعد بالمستودع لازم بدون إيميلات (<email-1>)"))
    res(4, out, "القواعد بملفات تبديل، وبدون إيميلات")

# م5 الأتمتة مقفولة
def m5():
    out = []
    for f in [x for x in FILES if re.match(r"\.github/workflows/[^/]+\.ya?ml$", x)]:
        t = read(f)
        for i, line in enumerate(t.split("\n"), 1):
            m = re.match(r"\s*-?\s*uses:\s*([^\s#]+)", line)
            if m and not m.group(1).startswith("./") and not re.search(r"@[0-9a-f]{40}$", m.group(1)):
                out.append((f, f"سطر {i}: Action مو مثبّت بـ SHA ({m.group(1)})"))
        if not re.search(r"^permissions:", t, re.M): out.append((f, "ماكو permissions بأعلى الملف"))
        jobs = t.split("\njobs:", 1)[1] if "\njobs:" in t else ""
        for name, body in re.findall(r"^  ([\w-]+):\s*\n((?:(?:    .*|\s*)\n?)*)", jobs, re.M):
            if "FIREBASE_SA" in body and re.search(r"\b(npm|npx|yarn|pnpm|gradle|gradlew)\b", body):
                out.append((f, f"الـ job «{name}» يجمع FIREBASE_SA ويا npm/gradle"))
    res(5, out, "كل Action مثبّت، والصلاحيات محددة، والسر بعيد عن npm/gradle")

# م7 يشتغل بدون نت
def m7():
    m = re.search(r"const SHELL = \[(.*?)\];", read("sw.js"), re.S)
    shell = set(re.findall(r'"([^"]+)"', m.group(1))) if m else set()
    out = [(f, "مو بقائمة SHELL بـ sw.js") for f in FILES if re.match(r"js/[^/]+\.js$", f) and f not in shell]
    out += [("sw.js", f"بقائمة SHELL ملف مو موجود «{f}»") for f in shell if not f.endswith("/") and "?" not in f and f not in FILES and not os.path.exists(P(f))]
    if "export function needNet" not in read("js/net.js"): out.append(("js/net.js", "needNet مو موجودة"))
    res(7, out, f"كل ملفات JS بقائمة SHELL ({len(shell)} ملف)")

# م8 التحديث يوصل للكل (يحتاج نسخة قبل للمقارنة)
def m8():
    if not BASE or set(BASE) == {"0"} or git("cat-file", "-e", BASE + "^{commit}") is None:
        return res(8, [], "", skip="ما اكو نسخة قبل للمقارنة (ينفحص بالنشر)")
    diff = git("diff", "--name-status", BASE, "HEAD") or ""
    ch = [l.split("\t") for l in diff.strip().split("\n") if l.strip()]
    ver = lambda s: int((re.search(r"mucom50-v(\d+)", s or "") or [0, 0])[1])
    v0, v1 = ver(git("show", f"{BASE}:sw.js")), ver(read("sw.js"))
    app = [c[-1] for c in ch if re.match(r"(js|hx|write|data|icons|img|snd|vendor)/|styles\.css$|ink\.css$|index\.html$|manifest\.webmanifest$", c[-1])]
    out = []
    if app and v1 <= v0: out.append(("sw.js", f"تغيّر {len(app)} ملف بالمنصة ورقم الكاش ما ارتفع (v{v0}) — ارفعه حتى التحديث يوصل للطلاب"))
    out += [(c[-1], "صورة/صوت تغيّر بنفس الاسم — ينحفظ بالتلفونات ما يتبدّل؛ سمّيه اسم جديد (-v2)") for c in ch if c[0] == "M" and re.match(r"(img|snd)/", c[-1])]
    res(8, out, f"رقم الكاش v{v0} ← v{v1}" if app else "ماكو تغيير بملفات المنصة")

# م9 الذكاء الاصطناعي يمر من الطابور بس
def m9():
    HOST = re.compile(r"generativelanguage\.googleapis\.com|api\.groq\.com|openrouter\.ai/api|api\.cerebras\.ai|api\.mistral\.ai|api\.openai\.com|api\.deepseek\.com|api\.anthropic\.com")
    ok = {"js/ai.js", "js/aibrain.js", "js/aiproviders.js"}
    out = [(f, "يكلّم مزوّد ذكاء اصطناعي مباشرة — مرّره من ai.js (geminiRaw) أو aiproviders.callChain") for f in TEXT
           if re.match(r"(js|hx|write)/", f) and f not in ok and HOST.search(read(f))]
    res(9, out, "كل طلبات الذكاء الاصطناعي من ai.js / aiproviders.js")

# م11 اليوم الدراسي يخلص 2 الظهر
def m11():
    out = []
    for f in JS:
        for i, line in enumerate(read(f).split("\n"), 1):
            code = re.sub(r"(?<![:\"'\w])//.*$", "", line)   # بدون التعليقات (والروابط تبقى)
            if code.strip().startswith(("//", "*", "/*")): continue
            if re.search(r"setHours\(\s*23\s*,\s*59|[\"'`][^\"'`\n]*(?<!\d)23:59", code):
                out.append((f, f"سطر {i}: «نهاية اليوم» (23:59) — استعمل goneAt/isGone/expAt (2 الظهر)"))
    res(11, out, "ماكو «نهاية اليوم» بالكود")

# م15 الكلام الدراسي الإنگليزي يجي ويا 🧒
def m15():
    out = [(f, "يعرض أجوبة/شرح إنگليزي بدون data-eli") for f in ("js/spot.js", "js/qbank.js", "js/mistakes.js") if f in FILES and "data-eli" not in read(f)]
    e = read("js/eli.js")
    if not e: out.append(("js/eli.js", "مو موجود"))
    else:
        reg = re.search(r'const REG = "([^"]+)"', e)
        for pre, who in ((".hb-", "خانة الامتحان (examhub)"), (".sl-", "المختبر (studylab)")):
            if not reg or pre not in reg.group(1): out.append(("js/eli.js", f"{who} مو مغطّاة بزر 🧒 (REG)"))
    if 'import("./eli.js")' not in read("js/app.js"): out.append(("js/app.js", "eli.js ما يبدي ويا المنصة"))
    res(15, out, "زر 🧒 بالخانات والبنك والأخطاء")

# م18 المحذوف ما يرجع
def m18():
    out = [(f, "Telegram رجع (api.telegram.org)") for f in TEXT if f not in ("CONSTITUTION.md", ".github/scripts/constitution.py") and re.match(r"(js|hx|write|\.github/scripts|\.github/workflows)/", f) and "api.telegram.org" in read(f)]
    if "js/pixel.js" in FILES: out.append(("js/pixel.js", "لوحة الدفعة (pix) رجعت"))
    for f in [x for x in FILES if re.match(r"\.github/rtdb/.+\.rules\.json$", x)]:
        if re.search(r'"(pix|presence)"\s*:', read(f)): out.append((f, "قواعد pix/presence رجعت"))
    for f in JS:
        if re.search(r"""["'`/](presence|pix)/|ref\(\s*["'`](presence|pix)\b""", read(f)): out.append((f, "مسار pix/presence رجع"))
    res(18, out, "pix و presence و Telegram ما رجعوا")

# م20 ما ينشر إلا السليم
def m20():
    out = []
    if "sitecheck.py" not in read(".github/workflows/pages.yml") and "sitecheck" not in read(".github/workflows/pages.yml"): out.append((".github/workflows/pages.yml", "النشر ما يمر بفحص الموقع"))
    if "constitution.py" not in read(".github/scripts/sitecheck.py"): out.append((".github/scripts/sitecheck.py", "فحص الموقع ما يشغّل فحص الدستور"))
    res(20, out, "النشر يمر بفحص الموقع وفحص الدستور")

# م21 كلشي يتجرب قبل ما ينرفع
def m21():
    out, t = [], read(".github/scripts/trial.py")
    if not t: out.append((".github/scripts/trial.py", "ماكو تجربة"))
    else:
        pairs = re.findall(r'"((?:js|hx|write)/[^"/]+\.m?js)"\s*:\s*"([a-z0-9_]+)"', t)
        cover, names = {f for f, _ in pairs}, set(re.findall(r'@journey\("([a-z0-9_]+)"', t))
        out += [(f, "ملف JS ما مذكور بقائمة التجربة (COVER بـ trial.py) — ضيف رحلته") for f in JS if f not in cover]
        out += [(".github/scripts/trial.py", f"COVER بيه ملف مو موجود: {f}") for f in sorted(cover - set(JS))]
        out += [(".github/scripts/trial.py", f"{f}: رحلة «{j}» مو موجودة") for f, j in pairs if j != "load" and j not in names]
        if not re.search(r"Fetch\.failRequest", t): out.append((".github/scripts/trial.py", "التجربة لازم تسد أي طلب لبرّا الجهاز"))
    if "trial.py" not in read(".github/scripts/sitecheck.py"): out.append((".github/scripts/sitecheck.py", "فحص الموقع ما يشغّل التجربة"))
    nj = len(set(re.findall(r'@journey\("([a-z0-9_]+)"', t or "")))
    res(21, out, f"التجربة مربوطة بالنشر: {nj} رحلة بمتصفح حقيقي بحجم التلفون، و{len(JS)} ملف JS كلها بقائمتها")

# م25 المحادثات ما تدوس على بعض: الشغل لازم مسحوب فوك آخر نسخة مرفوعة (النسخة اللي نقارن وياها لازم تكون بتاريخه)
def m25():
    if not BASE or set(BASE) == {"0"}:
        return res(25, [], "", skip="ما اكو نسخة مرفوعة للمقارنة (ينفحص بالنشر)")
    if BASE.startswith("origin/"): git("fetch", "-q", "origin")   # بالجلسة: آخر نسخة مرفوعة فعلاً، مو اللي سحبناها قبل ساعة
    if git("cat-file", "-e", BASE + "^{commit}") is None:
        return res(25, [], "", skip=f"النسخة {BASE} مو موجودة هنا")
    if git("merge-base", "--is-ancestor", BASE, "HEAD") is None:
        return res(25, [(".git", f"اكو شغل مرفوع ({BASE}) مو مسحوب فوقه — محادثة ثانية رفعت؟ اسحب بـ git pull --rebase وافحص على الكود المدموج")], "")
    res(25, [], "الشغل مسحوب فوك آخر نسخة مرفوعة")

CHECKS = {1: m1, 2: m2, 4: m4, 5: m5, 7: m7, 8: m8, 9: m9, 11: m11, 15: m15, 18: m18, 20: m20, 21: m21, 25: m25}
problems = []
auto = {n for n, mark, _ in ARTS if mark == "🤖"}
for n in sorted(auto - CHECKS.keys()): problems.append(f"م{n} 🤖 بالدستور بس ماكو إله فحص بـ constitution.py — ضيف فحصه بنفس الـ commit")
for n in sorted(CHECKS.keys() - auto): problems.append(f"constitution.py يفحص م{n} بس الدستور ما بيه مادة 🤖 بهالرقم")
for n in sorted(auto & CHECKS.keys()):
    try: CHECKS[n]()
    except Exception as e: R[n] = {"ok": False, "skip": None, "msg": [f"الفحص نفسه تعطّل: {type(e).__name__}"]}

print("📜 فحص الدستور")
for n, mark, t in ARTS:
    r = R.get(n)
    if mark == "👀": print(f"   👀 م{n} {t} — مراجعة الجلسة"); continue
    if not r: continue
    print(f"{'⏭️ ' if r['skip'] else '✅' if r['ok'] else '❌'} م{n} {t}")
    for m in r["msg"]: print(f"      {m}")
for p in problems: print("❌", p)
bad = [n for n, r in R.items() if r["ok"] is False]
print(f"\n{len(auto)} مادة تنفحص وحدها · {len(ARTS) - len(auto)} مراجعة · {'كلها عبرت ✅' if not bad and not problems else f'انكسرت: {len(bad) + len(problems)} ❌'}"
      + (f" · {len(EXC)} استثناء مؤقت" if EXC else ""))
if REPORT:
    os.makedirs(os.path.dirname(os.path.abspath(REPORT)) or ".", exist_ok=True)
    json.dump({"v": 1, "at": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"), "sha": (git("rev-parse", "--short", "HEAD") or "").strip(),
               "pass": not bad and not problems, "exc": len(EXC),
               "arts": [{"n": n, "k": "auto" if mark == "🤖" else "review", "t": t, **({"ok": R[n]["ok"], "skip": bool(R[n]["skip"]), "msg": R[n]["msg"][:4]} if n in R else {})} for n, mark, t in ARTS],
               "problems": problems}, open(REPORT, "w"), ensure_ascii=False, indent=1)
sys.exit(1 if bad or problems else 0)
