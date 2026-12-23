# 🧒 «جاهز مسبقاً» — شرح «اشرحلي ببساطة» لمحتوى خانات الامتحان: يتولّد بالليل بأقوى نموذج، ويتراجع، ويتحفظ للدفعة كلها
#   (طلب حسن 2026-12-12: «تطوّر الذكاء الاصطناعي بحيث يتحمل الضغط وبأفضل النتائج دائماً وبكل وقت»)
#  • المصدر: كل qbank/_spot_<id> (محطات + Oral + خطوات) — نفس نص js/spot.js (ELT) ونفس التعليمات (SYS من js/eli.js، مكان واحد)
#    + 📝 كل حزمة ببنك الأسئلة (qbank/_index + أوراق الامتحانات): شرح كل خيار، فخ الامتحان، 🧒، وفحص الجواب المأشّر
#      ← qbank/_eli_qb.<حزمة> = { items: { <id السؤال>: { t: 🧒, o: [سطر لكل خيار], k: فخ, bad/fix: الجواب مشكوك بيه } } } + qbank/_eli_doubt
#    + 🎓 «وضع الامتحان» (js/pathx.js ← qbank/_px_<id>): كل حالة («i:<id>») وكل «فكرة كبيرة» لقسم («t:<k>») ← qbank/_eli_px.<id>
#      (نص js/pathx.js بالضبط: CTX وFLD ينقرون من الملف نفسه — مكان واحد؛ الصفحة تربطها بـ data-eli-id="px.<id>:…")
#    + 🌐 «ترجملي» (js/trl.js، حسن 23/12): ترجمة نفس بطاقات وضع الامتحان والمصطلحات تبقى إنگليزي ← qbank/_eli_tr.px.<id>
#      = { items: { "i:<id>": { t: [سطر لكل قطعة — فارغ = ما يحتاج أو ما عبر الفحص], x: كم سطر ما عبر } } }. التعليمات والفحص من js/trcheck.js نفسه (trtool.mjs)
#  • الناتج: qbank/_eli_<id> = { v, at, items: { "<s|o|h>:<k>": { t: الشرح, h: بصمة النص, m: النموذج, r: 1 = انراجع } } }
#            وبالنهاية config/public.eliv = v ← التلفونات تجيب النسخة الجديدة (قراءة وحدة لكل طالب)
#  • الجودة: كل طلب 8 عناصر (المحطة ويا صورتها) بأقوى نموذج ويا «تفكير»، وبعدها طلب مراجعة: نفس النموذج يقارن كل شرح
#    بمصدره (حقائق، لهجة، شكل، تشبيه صحيح) ويصحّح. اللي ما يمر من الفحص ما ينحفظ (يتولّد وقته بالتلفون).
#  • الضغط: طلب كل 12 ثانية بالكثير (يبقى مجال للطلاب)؛ 429 = ننتظر بالضبط اللي Google تقوله؛ خلص حد اليوم = النموذج اللي بعده،
#    واللي إجا من نموذج أضعف ينعاد بالأقوى بالليالي الجاية. اللي ما تغيّر نصه وانراجع ما ينعاد.
#  • السجل عام: أرقام بس — ولا نص ولا جواب ولا مفتاح ينطبع. Gemini ياخذ محتوى الدراسة بس (ولا اسم ولا درجة).
import os, re, sys, json, time, base64, hashlib, subprocess, urllib.request, urllib.error

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BATCH, PACE, BUDGET = 8, 12.0, 46 * 60          # عناصر بالطلب · ثواني بين الطلبات · وقت التشغيل الأقصى
GV = 2   # 🔒 نسخة قاعدة «أمانة المصطلحات» (حسن 12/16): شرح البنك («ليش؟» + 🧒 + «🔁 سؤال ثاني») اللي انكتب قبلها (بلا g) يتجدد بالتدريج بمرحلة الترقية — بعد كل الجديد، وبدون force (ما ينعاد اللي تجدد)
FALLBACK = ["gemini-3.6-flash", "gemini-flash-latest", "gemini-flash-lite-latest"]   # الترتيب الفعلي: الأقوى أول (تحت)
# (12/13) gemini-3.6-flash أول: الطلاب يستعملون gemini-flash-latest طول النهار، وحصته اليومية تتصفّر 11 الصبح ببغداد —
#   تشغيلة الليل تصرف من النموذج القوي اللي الطلاب ما يستعملوه، حتى flash-latest يبقى إلهم الصبح (والاثنين أقوياء).
# (2026-12-13) gemini-2.5-flash انحصر بالمشاريع اللي استعملته قبل: لهالمفتاح يرجّع 404 بكل طلب — تشغيلتين الليلة ضيّعن ~110 طلب (× 12 ث ≈ 22 دقيقة) عليه.
#   بداله gemini-3.6-flash (نموذج قوي ثاني بحصة منفصلة عن flash-latest). وأي نموذج يرجّع 404 يطلع من التشغيلة من أول مرة.
LITE = re.compile(r"lite", re.I)                 # نموذج أضعف: ينحفظ، بس ينعاد بالأقوى بعدين

def sys_prompt():
    src = open(os.path.join(ROOT, "js/eli.js"), encoding="utf-8").read()
    m = re.search(r"export const SYS = `(.*?)`;", src, re.S)
    if not m: raise SystemExit("SYS not found in js/eli.js")
    return m.group(1)
SYS = sys_prompt()
GEN_SYS = SYS + """

BATCH MODE: you will receive several items. Each starts with a line «### ITEM <id>», then its context and text (a station may be followed by its picture).
Write the explanation for EACH item exactly in the OUTPUT format above (same rules, max 90 words each).
Reply with JSON only: {"<id>": "<the emoji lines joined with \\n>", ...} — include every id, nothing else."""
REV_SYS = SYS + """

REVIEW MODE: you will receive items, each with its source text and a DRAFT explanation. For each item check strictly:
(1) every fact matches the source (or is certain basic background) — no invented facts, numbers, exceptions or names;
(2) natural Baghdadi Iraqi dialect, medical terms in English exactly as in the source;
(3) the exact emoji-line format, max 90 words; (4) the analogy is scientifically faithful and not misleading.
(5) every technical term is written exactly as in the source and keeps the same meaning — no swapped, «simplified» or synonym terms, no dropped qualifiers (usually/often/almost); an Arabic hint gives the term's exact meaning in context.
If the draft is fully correct, return it unchanged. Otherwise return a corrected version that follows all rules.
Reply with JSON only: {"<id>": "<final explanation>", ...} — include every id, nothing else."""

# ---------- نص العنصر: نفس js/spot.js (ELT / ELI) بالضبط ----------
def elt(it):
    if isinstance(it.get("s"), list):
        return f"{it.get('t', '')}\n" + "\n".join(f"{n + 1}. {t}" for n, t in enumerate(it["s"]))
    if isinstance(it.get("q"), list):
        a = it.get("a") or []
        out = "\n".join(f"Q{j + 1}: {q}\nA: {a[j] if j < len(a) else ''}" for j, q in enumerate(it["q"]))
        return out + (f"\nNote: {it['t']}" if it.get("t") else "")
    return f"Q: {it.get('q', '')}\nA: {it.get('a', '')}"
def kind(it): return "steps" if isinstance(it.get("s"), list) else "station" if isinstance(it.get("q"), list) else "oral"
WHAT = {"station": "Exam station — questions with their model answers", "oral": "Oral exam question with its model answer", "steps": "Lab procedure steps (in the correct order)",
        "study": "Study text from the practical handout (a case/specimen with its fields, or a topic overview)"}
def items_of(doc, sid):
    title, labs, out = doc.get("title") or "Practical", doc.get("labs") or {}, []
    for pre, key in (("s", "spot"), ("o", "oral"), ("h", "steps")):
        for it in doc.get(key) or []:
            if not it.get("k"): continue
            lab = it.get("lab"); ln = labs.get(str(lab)) if lab is not None else None
            ctx = f"{title}" + (f" · Lab {lab}" + (f": {ln}" if ln else "") if lab not in (None, "") else "")
            img = None
            if pre == "s" and it.get("img"):
                p = os.path.join(ROOT, "data", sid, f"{it['img']}.webp")
                if os.path.exists(p) and os.path.getsize(p) < 1_600_000: img = p
            text = elt(it)
            out.append({"id": f"{pre}:{it['k']}", "kind": kind(it), "ctx": ctx, "text": text, "img": img,
                        "h": hashlib.sha1((ctx + "␞" + text).encode("utf-8")).hexdigest()[:16]})
    return out

# ---------- 🎓 «وضع الامتحان» (pathx.js): نفس النص اللي الصفحة ترسله لـ🧒 (itemCard/ansHTML: الحالة · bigIdea: القسم) ----------
PX_IMG = re.compile(r"(?:data|__)/[\w./-]+\.(?:webp|jpe?g|png)")
_PXC = []
def px_consts():   # CTX وFLD من js/pathx.js نفسه (مو نسخة ثانية)؛ decode_auto يستورد هالملف بدون pathx.js ← القيم الأصلية
    if not _PXC:
        ctx, fld = "Pathology practical", [["g", "Gross"], ["m", "Microscopic"], ["c", "Cause"], ["p", "ليش؟"], ["x", "Key points"], ["tr", "الفخ"]]
        try:
            src = open(os.path.join(ROOT, "js/pathx.js"), encoding="utf-8").read()
            m = re.search(r'^const CTX = "([^"\\]+)";', src, re.M); ctx = m.group(1) if m else ctx
            m = re.search(r"^const FLD = (\[\[.*?\]\]);", src, re.M); fld = json.loads(m.group(1)) if m else fld
        except (OSError, ValueError): pass
        _PXC.extend([ctx, fld])
    return _PXC
def px_elt(it, fld):   # = ELT بـ pathx.js
    L = [f"Image/case: {it['i']}" if it.get("i") else ""] + [f"{l}: {'; '.join(map(str, it[f])) if isinstance(it[f], list) else it[f]}" for f, l in fld if it.get(f)]   # قائمة = «; » مثل tx بـ pathx.js
    L += [f"{q[0]} — {q[1]} {q[2]}" for q in (it.get("q") or []) if isinstance(q, list) and len(q) >= 3]
    return "\n".join(x for x in L if x)
def px_items(doc, full=False):   # full = بلا قص 1800 (🌐 الترجمة تحتاج الكلام كله — الصفحة تحطه بـ data-trl-text)
    ctx0, fld = px_consts()
    if isinstance(doc.get("ctx"), str) and doc["ctx"]: ctx0 = doc["ctx"]   # 📚 المادة النظرية (kind mcq): سياقها وحقولها من المحتوى — نفس CX()/FL() بـ pathx.js
    if isinstance(doc.get("fld"), list) and doc["fld"]: fld = [f for f in doc["fld"] if isinstance(f, list) and len(f) == 2]
    T = {str(t["k"]): t for t in (doc.get("topics") or []) if isinstance(t, dict) and t.get("k") not in (None, "")}
    out = []
    def add(i, ctx, text, img=None):
        text = text if full else text[:1800]
        if text.strip(): out.append({"id": i, "kind": "study", "ctx": ctx, "text": text, "img": img, "h": hashlib.sha1((ctx + "␞" + text).encode("utf-8")).hexdigest()[:16]})
    for k, t in T.items():
        add(f"t:{k}", f"{ctx0} · {t.get('n', k)}", "\n".join(str(x) for x in [t.get("ov"), *(t.get("fl") or []), *[f"{a[0]}: {a[1]}" for a in (t.get("ki") or []) if isinstance(a, list) and len(a) >= 2]] if x))
    for it in doc.get("items") or []:
        if not isinstance(it, dict) or not it.get("id"): continue
        t, img = T.get(str(it.get("t"))) or {}, None
        if isinstance(it.get("img"), str) and PX_IMG.fullmatch(it["img"]):
            p = os.path.join(ROOT, it["img"])
            if os.path.exists(p) and os.path.getsize(p) < 1_600_000: img = p
        add(f"i:{it['id']}", f"{ctx0} · {t.get('n', it.get('t', ''))}", f"{it.get('n', '')}\n{px_elt(it, fld)}", img)
    return out

# الجواب لازم {id: نص}؛ نتسامح ويا الأشكال القريبة (قائمة، «ITEM s:x»، نص بقائمة أسطر)
def norm_map(d):
    if isinstance(d, list): d = {str(x.get("id") or x.get("key") or ""): x.get("text") or x.get("explanation") or "" for x in d if isinstance(x, dict)}
    if not isinstance(d, dict): return {}
    out = {}
    for k, v in d.items():
        if isinstance(v, dict): v = v.get("text") or v.get("explanation") or ""
        if isinstance(v, list): v = "\n".join(map(str, v))
        if isinstance(v, str): out[re.sub(r"^(?:#+\s*)?ITEM\s+", "", str(k).strip(), flags=re.I).strip()] = v
    return out

def ok_out(t):
    return isinstance(t, str) and (t.startswith("🤔") or ("💡" in t and re.search(r"[؀-ۿ]{3}", t) and 50 <= len(t) <= 1600))
def clean(t): return re.sub(r"\n{2,}", "\n", re.sub(r"\*\*|__|^#+\s*", "", str(t or ""), flags=re.M)).strip()

# ---------- Gemini (المفتاح بالـ header، ما ينطبع أبداً) ----------
def q429(j):
    E = (j or {}).get("error") or {}; D = E.get("details") or []
    ids = " ".join(f"{v.get('quotaId', '')} {v.get('quotaMetric', '')}" for d in D for v in (d.get("violations") or []))
    sec = None
    for d in D:
        if "RetryInfo" in str(d.get("@type", "")) and d.get("retryDelay"):
            try: sec = float(str(d["retryDelay"]).rstrip("s"))
            except ValueError: pass
    if sec is None:
        m = re.search(r"retry (?:in|after) ([\d.]+)\s*s", str(E.get("message", "")), re.I)
        if m: sec = float(m.group(1))
    return {"day": "PerDay" in ids or bool(re.search(r"per ?day|daily", str(E.get("message", "")), re.I)), "sec": sec}

def http_gem(key, model, parts, system, think, max_out=8192, timeout=150):
    body = {"contents": [{"role": "user", "parts": parts}], "systemInstruction": {"parts": [{"text": system}]},
            "generationConfig": {"temperature": 0.3, "maxOutputTokens": max_out + (think or 0), "responseMimeType": "application/json",
                                 **({"thinkingConfig": {"thinkingBudget": think}} if think is not None else {})}}
    req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                                 data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": key})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r: j = json.load(r)
    except urllib.error.HTTPError as e:
        try: j = json.loads(e.read().decode("utf-8", "replace"))
        except Exception: j = {}
        return None, e.code, j
    except Exception as e:
        return None, 0, {"error": {"message": type(e).__name__}}
    c = (j.get("candidates") or [{}])[0]
    t = "".join(p.get("text", "") for p in ((c.get("content") or {}).get("parts") or []) if not p.get("thought"))
    return (t if t.strip() else None), (200 if t.strip() else 0), j

class Gem:
    def __init__(s, key, models, gem=http_gem, sleep=time.sleep, now=time.time):
        s.key, s.models, s.gem, s.sleep, s.now = key, models, gem, sleep, now
        s.out, s.last, s.stats = set(), 0.0, {"calls": 0, "r429": 0, "day": [], "err": 0, "gone": []}
    def call(s, parts, system, think=1024, models=None):
        for m in [x for x in (models or s.models) if x not in s.out]:
            th = think
            for attempt in range(4):
                wait = PACE - (s.now() - s.last)
                if wait > 0: s.sleep(wait)
                s.last = s.now(); s.stats["calls"] += 1
                t, code, j = s.gem(s.key, m, parts, system, th)
                if t is not None:
                    try: return json.loads(re.sub(r"^```(?:json)?\s*|\s*```$", "", t.strip())), m
                    except ValueError: s.stats["err"] += 1; continue          # JSON مكسور: نعيد
                if code == 429:
                    s.stats["r429"] += 1; q = q429(j)
                    if q["day"]: s.out.add(m); s.stats["day"].append(m); break  # حد اليوم: النموذج اللي بعده
                    s.sleep(min(90, (q["sec"] or 30) + 2)); continue
                if code == 400 and th: th = None; continue                      # نموذج ما يقبل «التفكير»
                if code == 404: s.out.add(m); s.stats["gone"].append(m); break    # النموذج مو متوفر لهالمفتاح: يطلع من التشغيلة (لا نعيده بكل دفعة)
                if code in (0, 500, 502, 503, 504): s.sleep(8 * (attempt + 1)); continue
                s.stats["err"] += 1
                E = (j or {}).get("error") or {}
                if code in (401, 403) or E.get("status") in ("PERMISSION_DENIED", "UNAUTHENTICATED") or "API_KEY" in json.dumps(E.get("details") or []):
                    raise SystemExit(f"gemini refused the key ({code}) — check it in admin settings")   # مفتاح غلط/موقوف: لا نضيّع وقت
                break
        return None, None

def parts_for(batch, review=None):
    P = []
    for it in batch:
        head = f"### ITEM {it['id']}\nContext: {it['ctx']}\n{WHAT[it['kind']]}{' (the picture follows)' if it['img'] and review is None else ''}:\n\"\"\"\n{it['text']}\n\"\"\""
        if review is not None: head += f"\nDRAFT:\n\"\"\"\n{review.get(it['id'], '')}\n\"\"\""
        P.append({"text": head})
        if it["img"] and review is None:
            mt = "image/png" if it["img"].endswith(".png") else "image/jpeg" if it["img"].endswith((".jpg", ".jpeg")) else "image/webp"
            P.append({"inlineData": {"mimeType": mt, "data": base64.b64encode(open(it["img"], "rb").read()).decode()}})
    return P

# ---------- 📝 بنك الأسئلة: شرح كل خيار (ليش صح / ليش غلط) + فخ الامتحان + 🧒 + فحص الجواب المأشّر ----------
BANK_SYS = SYS + """

BANK MODE: you will receive multiple-choice questions from the batch question bank. Each item starts with «### ITEM <id>», then the question, the options (A, B, C…), the MARKED correct option and the bank's explanation (may be empty).
For EACH item return an object:
- "opts": exactly one short line per option, in the same order (Iraqi Arabic, medical terms in English, max 25 words each): for the correct option WHY it is right; for each wrong option exactly WHY it is wrong (or what it would be correct for).
- "trap": the exam trap / common confusion in this question in one line, or "" if none.
- "eli": the 🧒 explanation of the whole question in the exact OUTPUT format above (💡 🍎 🧠 lines, ⚠️ only if needed).
- "keyOk": true if the MARKED option is truly correct; false ONLY if you are confident it is wrong.
- "keyNote": only when keyOk is false — which option is correct and why, in one line; otherwise "".
Never refer to an option by its letter (A, B, C…) anywhere — students see the options shuffled; name it by its text (short).
Accuracy is sacred: standard medical textbook knowledge only, never invent. If unsure, keyOk = true. If the question needs a picture you cannot see, explain from the text only.
Reply with JSON only: {"<id>": {"opts": [...], "trap": "...", "eli": "...", "keyOk": true, "keyNote": ""}, ...} — include every id."""
BANK_REV = SYS + """

BANK REVIEW MODE: you will receive MCQs, each with a DRAFT object (opts, trap, eli, keyOk, keyNote). Check strictly: every option line is medically correct and specific to THAT option; the trap is real; the eli follows the format and dialect rules; keyOk is false only when the marked answer is clearly wrong (then keyNote says the right one); every technical term is written exactly as in the question/options and keeps its meaning (no swapped or synonym terms; an Arabic hint gives the exact meaning in context); no option is ever referred to by its letter (rewrite it by the option's text).
Return the final corrected object for every item in the same JSON shape (unchanged if already correct). Reply with JSON only."""
LET = "ABCDEFGH"
def bank_text(q):
    o, a = q.get("o") or [], q.get("a")
    return (f"Question: {q.get('q', '')}" + (" (the question has a picture you cannot see)" if q.get("img") else "") + "\n"
            + "\n".join(f"{LET[i]}) {x}" for i, x in enumerate(o[:8]))
            + f"\nMarked correct: {LET[a] if isinstance(a, int) and 0 <= a < len(o) else '?'}" + (f"\nBank explanation: {q['x']}" if q.get("x") else ""))
def bank_items(doc):
    out = []
    for q in doc.get("qs") or []:
        if not q.get("id") or not isinstance(q.get("o"), list) or len(q["o"]) < 2 or not isinstance(q.get("a"), int): continue
        t = bank_text(q)
        out.append({"id": str(q["id"]), "kind": "q", "n": min(8, len(q["o"])), "ctx": str(q.get("lecTitle") or doc.get("section") or "")[:120], "text": t, "img": None,
                    "q": str(q.get("q", ""))[:140], "qf": str(q.get("q", "")), "pic": bool(q.get("img")), "o": [str(x)[:120] for x in q["o"][:8]], "a": q["a"],
                    "h": hashlib.sha1(t.encode("utf-8")).hexdigest()[:16]})
    return out
def bank_parts(batch, review=None):
    P = []
    for it in batch:
        head = f"### ITEM {it['id']}\nContext: {it['ctx']}\n{it['text']}"
        if review is not None: head += "\nDRAFT:\n" + json.dumps(review.get(it["id"], {}), ensure_ascii=False)
        P.append({"text": head})
    return P
def ok_bank(v, n):
    return (isinstance(v, dict) and isinstance(v.get("opts"), list) and len(v["opts"]) == n and all(isinstance(x, str) and 3 <= len(x.strip()) <= 400 for x in v["opts"])
            and ok_out(clean(v.get("eli", ""))) and isinstance(v.get("keyOk", True), bool))
def bank_store(v, it, m, reviewed):
    o = {"t": clean(v["eli"]), "o": [clean(x) for x in v["opts"]], "a": it["a"], "h": it["h"], "m": m, "g": GV, **({"r": 1} if reviewed else {})}
    if str(v.get("trap") or "").strip(): o["k"] = clean(v["trap"])[:300]
    if v.get("keyOk") is False and str(v.get("keyNote") or "").strip(): o["bad"] = 1; o["fix"] = clean(v["keyNote"])[:300]
    return o
def bank_norm(d):
    if not isinstance(d, dict): return {}
    return {re.sub(r"^(?:#+\s*)?ITEM\s+", "", str(k).strip(), flags=re.I).strip(): x for k, x in d.items() if isinstance(x, dict)}

# ---------- 🔁 «جرّبها بسؤال ثاني»: سؤال جديد يفحص نفس الفكرة (حتى الطالب ما يحفظ مكان الجواب) ----------
#   بعد ما «ليش؟» مال السؤال يتجهّز (والجواب المأشّر مو مشكوك بيه)، ولأسئلة بدون صورة بس. «skip» = ما يصير إله بديل (ما ينعاد كل ليلة).
ALT_SYS = """You write practice MCQs for 3rd-year medical students at Mustansiriyah College of Medicine, Baghdad.
You will receive multiple-choice questions from the batch question bank. Each item starts with «### ITEM <id>», then the question, its options and the MARKED correct option.
For EACH item write ONE NEW question that tests exactly the same fact or concept, so a student who only memorized the original answer's wording or position cannot answer it by recall:
- a different stem: rephrase it, ask it from the other direction (e.g. drug → mechanism instead of mechanism → drug), or put it in a short clinical or lab scenario;
- 4 options (5 if the original had 5), exactly ONE correct, plausible distractors from the same family, short options; never "all/none of the above"; put the correct option at a random position;
- English exam style, standard textbook knowledge only — never invent, never rely on a picture;
- keep every technical term exactly as the original writes it and with the same meaning — never swap a term for a «similar» word or synonym (e.g., «basic stain» ≠ «simple stain»), never drop qualifiers (usually/often/almost);
- "x": why the correct option is right, one or two short lines in natural Iraqi Arabic (medical terms stay in English).
If the original is ambiguous, depends on a picture, or its marked answer looks wrong, return {"skip": true} for that item.
Reply with JSON only: {"<id>": {"q": "...", "o": ["...", "..."], "a": <index of the correct option>, "x": "..."}, ...} — include every id."""
ALT_REV = """You are a strict medical exam reviewer. Each item has the ORIGINAL bank MCQ and a NEW practice MCQ (q, o, a, x) meant to test the same concept.
Check the NEW question: exactly one option is correct and "a" is its index; it is unambiguous and medically accurate (standard textbook knowledge); it tests the same concept as the original without copying it; no "all/none of the above"; every technical term keeps the original's exact wording and meaning (no swapped or «simplified» terms); "x" is correct, short, natural Iraqi Arabic with English medical terms.
Fix small problems yourself. If you cannot make it correct with confidence, return {"skip": true} for that item.
Reply with JSON only, same shape: {"<id>": {"q": "...", "o": [...], "a": <index>, "x": "..."} or {"skip": true}, ...} — include every id."""
def alt_parts(batch, review=None):
    P = []
    for it in batch:
        head = f"### ITEM {it['id']}\nContext: {it['ctx']}\nORIGINAL:\n{it['text']}"
        if review is not None: head += "\nNEW:\n" + json.dumps(review.get(it["id"], {}), ensure_ascii=False)
        P.append({"text": head})
    return P
NT = lambda t: re.sub(r"[^a-z0-9]+", " ", str(t or "").lower()).strip()
def ok_alt(v, it):
    if not isinstance(v, dict) or v.get("skip"): return False
    q, o, a, x = v.get("q"), v.get("o"), v.get("a"), v.get("x")
    if not (isinstance(q, str) and 15 <= len(q.strip()) <= 500 and isinstance(o, list) and 4 <= len(o) <= 5): return False
    if not all(isinstance(z, str) and 1 <= len(z.strip()) <= 220 for z in o) or len({NT(z) for z in o}) != len(o): return False
    if not (isinstance(a, int) and not isinstance(a, bool) and 0 <= a < len(o)): return False
    if not (isinstance(x, str) and 8 <= len(x.strip()) <= 400 and re.search(r"[\u0600-\u06FF]{3}", x)): return False
    if NT(q) == NT(it.get("qf")) or re.search(r"\b(all|none) of the (above|following)\b", " ".join(o), re.I): return False   # نسخة من الأصل / «كلها»
    return True
def alt_store(v, it, m, reviewed):
    return {"t": clean(v["q"]), "o": [clean(z) for z in v["o"]], "a": v["a"], "x": clean(v["x"])[:400], "a0": it["a"], "h": it["h"], "m": m, "g": GV, **({"r": 1} if reviewed else {})}

# ---------- 🌐 «ترجملي»: مسودة ← فحص بالكود (المصطلحات، الأرقام، النفي والتقييد، الاتجاه) ← مراجعة ويا ملاحظات الفحص ← فحص ثاني، سطر سطر ----------
#   اللي ما يعبر بالمرتين ينحفظ فارغ (الطالب يشوف السطر الإنگليزي نفسه، مو ترجمة غلط). بطاقة ثلث أسطرها أو أكثر ما عبر = ما تنحفظ.
TR, TRJ = {}, {}
def tr_tool(op, items=None, raw=None):   # js/trcheck.js بـ Node (بلا npm)؛ بيئة بلا أسرار، والخطأ بلا تفاصيل بالسجل العام
    r = subprocess.run(["node", os.path.join(ROOT, ".github/scripts/trtool.mjs"), os.path.join(ROOT, "js/trcheck.js")], input=json.dumps({"op": op, "items": items or [], "raw": raw}, ensure_ascii=False),
                       capture_output=True, text=True, encoding="utf-8", timeout=90, env={"PATH": os.environ.get("PATH", "")})
    if r.returncode: raise RuntimeError("trtool")
    return json.loads(r.stdout)
def tr_info():
    if not TR: TR.update(tr_tool("info"))
    return TR
def tr_items(doc):   # البطاقات والأقسام اللي بيها كلام ينترجم (اللي كلها مصطلحات تطلع)
    its = px_items(doc, full=True)
    if doc.get("kind") == "mcq": its = [{**it, "text": re.sub(r"^Image/case: .*\n?", "", it["text"], count=1, flags=re.M)} for it in its]   # لمحة «شنو هذا؟» مو من البطاقة (نفس textOf بـ trl.js)
    S = tr_tool("segs", [{"id": it["id"], "text": it["text"]} for it in its]) if its else {}
    return [{**it, "img": None, "n": S[it["id"]]["n"]} for it in its if (S.get(it["id"]) or {}).get("need")]
def tr_recheck(items, cur):   # المخزون يعبر من الفحص الحالي: اللي ما يعبر هسة (قاعدة جديدة أو نص تبدّل) يفرغ سطره وينعاد — بس هو
    old = [it for it in items if isinstance((cur.get(it["id"]) or {}).get("t"), list) and cur[it["id"]].get("h") == it["h"]]
    C = tr_tool("check", [{"id": it["id"], "text": it["text"]} for it in old], {it["id"]: cur[it["id"]]["t"] for it in old}) if old else {}
    for it in old:
        x = cur[it["id"]]; c = C[it["id"]]
        if len(x["t"]) != it["n"]: it["redo"] = 1; continue
        it["have"], it["bad"] = c["t"], c["bad"]
        if c["miss"] > x.get("x", 0): it["redo"] = 1
    return old
def tr_run(G, b, ML, total):   # مسودة ← فحص ← مراجعة ويا ملاحظات الفحص ← فحص. بطاقة بيها أسطر عابرة من قبل: نطلب الناقص بس
    I, T = tr_info(), [{"id": it["id"], "text": it["text"]} for it in b]
    P = lambda extra: [{"text": x} for x in tr_tool("ask", [{"id": it["id"], "ctx": it["ctx"], "text": it["text"], **({"only": sorted(map(int, it["bad"]))} if it.get("have") else {}), **extra.get(it["id"], {})} for it in b]).values()]
    d1, m1 = G.call(P({}), I["sys"], think=1024, models=ML)
    if not isinstance(d1, dict): return None
    c1 = tr_tool("check", T, d1)
    d2, m2 = G.call(P({k: {"draft": x.get("out") or {}, "notes": x["bad"]} for k, x in c1.items()}), I["rsys"], think=1024, models=ML)
    c2 = tr_tool("check", T, d2) if isinstance(d2, dict) else {}
    at, why, M, out = (lambda L, i: L[i] if i < len(L) else ""), total.setdefault("tr", {}), {}, {}
    for it in b:   # اللي عابر من قبل ← المراجَع ← المسودة اللي عبرت
        z, h = (c2.get(it["id"]) or {}).get("t") or [], it.get("have") or []
        M[it["id"]] = [at(h, i) or at(z, i) or x for i, x in enumerate(c1[it["id"]]["t"])]
    F = tr_tool("check", T, M)
    for it in b:
        a, z, f = c1[it["id"]], c2.get(it["id"]) or {}, F[it["id"]]; ask = [int(n) - 1 for n in it["bad"]] if it.get("have") else range(f["n"])
        for n in ask:   # 📊 سبب رفض كل سطر بقى إنگليزي (أرقام بس)
            if str(n + 1) in f["bad"]:
                cs = (z.get("codes") or a.get("codes") or {}).get(str(n + 1), ["?"]); src = z if isinstance(z.get("out"), dict) else a
                for c in cs: why[c] = why.get(c, 0) + 1
                TRJ.setdefault(it["id"], {})[str(n + 1)] = {"c": cs, "o": str((src.get("out") or {}).get(str(n + 1), ""))[:400] if isinstance(src.get("out"), dict) else ""}
        why["lines"] = why.get("lines", 0) + (len(it["bad"]) if it.get("have") else f["need"]); why["miss"] = why.get("miss", 0) + f["miss"]
        out[it["id"]] = {"t": f["t"], "x": f["miss"], "ok": f["need"] > 0 and f["miss"] * 3 <= f["need"], "r": any(z.get("t") or []), "m": m2 if any(z.get("t") or []) else m1, "fix": bool(z) and z.get("t") != a["t"]}
    return out
# 🔎 التدقيق: حصة النموذج الأقوى ~20 طلب باليوم — فما يترجم من جديد: يقرا عشرات البطاقات بطلب واحد ويرجّع الأسطر الغلط بس (المعنى، الفعل، الخطأ الإملائي)
def tr_audit(G, b, out, ML, total):
    T = [{"id": it["id"], "text": it["text"]} for it in b]
    d, _ = G.call([{"text": x} for x in tr_tool("ask", [{**t, "ctx": it["ctx"], "draft": out[it["id"]]["t"], "audit": True} for t, it in zip(T, b)]).values()], tr_info()["asys"], think=6144, models=ML)
    if not isinstance(d, dict): return None
    n, C = 0, tr_tool("check", T, d)
    for it in b:
        c, o = C[it["id"]], out[it["id"]]; o["a"] = 1
        for k in (c.get("out") if isinstance(c.get("out"), dict) else {}):
            i = int(k) - 1 if str(k).isdigit() else -1
            if 0 <= i < len(o["t"]) and o["t"][i] and c["t"][i] != o["t"][i]: o["t"][i] = c["t"][i]; n += 1   # تصحيح المدقق إذا عبر الفحص، وإلا السطر يبقى إنگليزي
    for k, f in tr_tool("check", T, {it["id"]: out[it["id"]]["t"] for it in b}).items():
        out[k].pop("x", None)
        if f["miss"]: out[k]["x"] = f["miss"]
    w = total.setdefault("tr", {}); w["audited"] = w.get("audited", 0) + len(b); w["aud_fix"] = w.get("aud_fix", 0) + n
    return n
def tr_batches(need, size, most):   # حسب طول النص (الجواب بطوله تقريباً)
    B, n = [], 0
    for it in need:
        if B and len(B[-1]) < most and n + len(it["text"]) <= size: B[-1].append(it); n += len(it["text"])
        else: B.append([it]); n = len(it["text"])
    return B
def tr_group(db, G, gid, items, total, t0, v, force, budget, now, log, vers, phase, dry):   # new = يترجم الناقص (الخفيف أول — الأقوى للتدقيق) · up = التدقيق
    ref = db.document(f"qbank/_eli_{gid}"); cdoc = ref.get().to_dict() or {}; cur = cdoc.get("items") or {}
    if cdoc.get("v") is not None: vers[gid] = cdoc["v"]
    tv, H = tr_info()["tv"], {it["id"]: it["h"] for it in items}
    out = {k: x for k, x in cur.items() if isinstance(x, dict) and isinstance(x.get("t"), list) and x.get("h") == H.get(k)}   # نص تبدّل = ترجمته تنشال (م16)
    tr_recheck([it for it in items if (out.get(it["id"]) or {}).get("g") == tv], out)
    if phase == "new":
        need = [it for it in items if force or it["id"] not in out or it.get("redo") or out[it["id"]].get("g") != tv]
        total["items"] += len(items); total["kept"] += len(items) - len(need); log(f"[{gid}] items={len(items)} need={len(need)}")
        B = tr_batches(need, 6500, 12); ML = sorted(G.models, key=lambda m: not LITE.search(m))
    else:
        need = [it for it in items if it["id"] in out and not out[it["id"]].get("a") and not it.get("redo")]
        B = tr_batches(need, 24000, 45); ML = [m for m in G.models if not LITE.search(m)]
        if need: log(f"[{gid}] audit={len(need)}")
    changed, stop = len(out) != len(cur), False
    if dry: B, changed = [], False
    for bn, b in enumerate(B, 1):
        if now() - t0 > budget: log("time budget reached — the rest continues next run"); stop = True; break
        if not [m for m in ML if m not in G.out]: log("  waits for the model quota — next run"); break
        if phase == "new":
            if force:
                for it in b: it.pop("have", None)
            r, nv = tr_run(G, b, ML, total), v
            if not r: total["fail"] += len(b); log(f"  batch {bn}: no answer"); continue
            ok = 0
            for it in b:
                x = r[it["id"]]
                if not x["ok"]: total["fail"] += 1; continue
                ok += 1; total["rev_fix"] += x["fix"]; total["lite"] += bool(LITE.search(x["m"] or ""))
                out[it["id"]] = {"t": x["t"], "h": it["h"], "m": x["m"], "g": tv, **({"x": x["x"]} if x["x"] else {}), **({"r": 1} if x["r"] else {})}
            total["new"] += ok; log(f"  batch {bn}: ok={ok}/{len(b)}")
            if not ok: continue   # ولا بطاقة عبرت: لا كتابة ولا رقم نسخة جديد
        else:
            n = tr_audit(G, b, out, ML, total)
            if n is None: log(f"  audit {bn}: no answer"); continue
            nv = v if n else vers.get(gid, v); log(f"  audit {bn}: cards={len(b)} fixed={n}")   # ماكو تصليح = رقم النسخة ما يتغيّر (الطلاب ما ينزّلون الوثيقة من جديد)
        if len(json.dumps({"items": out}, ensure_ascii=False).encode("utf-8")) > 950_000: log(f"  [{gid}] too big for one document — the rest waits (split needed)"); break
        ref.set({"v": nv, "at": v, "items": out}); changed = True; vers[gid] = nv
    if changed and not B: ref.set({"v": v, "at": v, "items": out}); vers[gid] = v
    if TRJ:   # المرفوض وسببه ← وثيقة لحالها ما يفتحها ولا تلفون (نضبط الفحص منها بالمراجعة المختومة)
        db.document(f"qbank/_eli_trj.{gid[3:]}").set({"at": v, "items": dict(list(TRJ.items())[:300])}); TRJ.clear()
    STATS[gid] = stat_of(items, out)
    return out, changed, stop

# ---------- مجموعة وحدة (محاكي أو حزمة): الناقص أول، وأول بأول، والأضعف يترقّى بالأقوى بس ----------
STATS = {}   # 📊 تغطية كل مجموعة ← qbank/_eli_stats (خريطة تغطية البنك للكادر): {n, t جاهز, lite خفيف, r متراجع, skip, bad}

def stat_of(items, out):
    hs = {it["id"]: it["h"] for it in items}
    done = [x for k, x in out.items() if k in hs and isinstance(x, dict) and x.get("t") and x.get("h") == hs[k]]
    return {"n": len(items), "t": len(done), "lite": sum(1 for x in done if LITE.search(str(x.get("m") or ""))), "r": sum(1 for x in done if x.get("r")),
            "skip": sum(1 for k, x in out.items() if k in hs and isinstance(x, dict) and x.get("skip")), "bad": sum(1 for x in done if x.get("bad") and not x.get("ok"))}

def do_group(db, G, gid, items, mode, total, t0, v, force, budget, now, log, vers=None, phase="all", dry=False):
    ref = db.document(f"qbank/_eli_{gid}")
    cdoc = ref.get().to_dict() or {}
    cur = cdoc.get("items") or {}
    if vers is not None and cdoc.get("v") is not None: vers[gid] = cdoc["v"]
    live = {it["id"] for it in items}
    skipped = lambda it: (cur.get(it["id"]) or {}).get("skip") and cur[it["id"]].get("h") == it["h"]   # «ما يصير إله بديل» لنفس النص
    need = [it for it in items if not (not force and skipped(it)) and (force or not (cur.get(it["id"]) or {}).get("t") or cur[it["id"]].get("h") != it["h"]
            or LITE.search(cur[it["id"]].get("m", "")) or not cur[it["id"]].get("r")
            or (mode != "spot" and (cur.get(it["id"]) or {}).get("g", 1) < GV))]   # 🔒 شرح البنك القديم (قبل قاعدة المصطلحات) = ترقية
    need.sort(key=lambda it: (bool((cur.get(it["id"]) or {}).get("t")), it["kind"] != "station"))   # الناقص أول، والمحطات أول
    n_all = len(need)
    isup = lambda it: not force and (cur.get(it["id"]) or {}).get("t") and cur[it["id"]].get("h") == it["h"]   # عنده شرح لنفس النص = ترقية بس
    if phase == "new": need = [it for it in need if not isup(it)]
    elif phase == "stale": need = [it for it in need if (cur.get(it["id"]) or {}).get("t") and cur[it["id"]].get("h") != it["h"]]   # محاكي برّا «مادة الامتحان»: بس اللي نصه تبدّل
    elif phase == "up": need = [it for it in need if isup(it)]
    if dry: need = []   # 📊 عدّ بس (prep.json mode: stats): ولا طلب ذكاء اصطناعي ولا كتابة شرح
    upg = lambda it: not force and (cur.get(it["id"]) or {}).get("t") and cur[it["id"]].get("h") == it["h"] and cur[it["id"]].get("r") and LITE.search(cur[it["id"]].get("m", ""))
    STRONG = [m for m in G.models if not LITE.search(m)]
    if phase != "up": total["items"] += len(items); total["kept"] += len(items) - n_all; log(f"[{gid}] items={len(items)} need={len(need)}")
    elif need: log(f"[{gid}] upgrades={len(need)}")
    out = {k: x for k, x in cur.items() if k in live}                    # اللي انشال من المصدر ينشال من الشرح
    if not dry:   # 🔒 أمانة المصطلحات (12/16): شرح انكتب لنص قديم ما يطلع للطالب (ممكن يناقض النص الجديد) — ينشال هسة، ويتولّد من جديد بهالتشغيلة أو الجاية
        hs = {it["id"]: it["h"] for it in items}
        for k in [k for k, x in out.items() if isinstance(x, dict) and x.get("h") and x.get("h") != hs.get(k)]: out.pop(k, None)
    if len(json.dumps({"items": out}, ensure_ascii=False).encode("utf-8")) > 900_000:   # 📦 الوثيقة قربت توصل 1 MiB: الجديد ينتظر (ما نصرف طلبات على شي ما ينحفظ)
        nn = [it for it in need if it["id"] not in out]
        if nn: log(f"  [{gid}] too big for one document — {len(nn)} new items wait (split needed)"); need = [it for it in need if it["id"] in out]
    changed, stop = False, False
    for bn, b in enumerate([need[i:i + BATCH] for i in range(0, len(need), BATCH)], 1):
        if now() - t0 > budget: log("time budget reached — the rest continues next run"); stop = True; break
        only_up = all(upg(it) for it in b)
        if only_up and not [m for m in STRONG if m not in G.out]: log("  upgrades wait for a stronger model (quota) — next run"); break
        ML = STRONG if only_up else None
        if mode == "spot":
            draft, m1 = G.call(parts_for(b), GEN_SYS, think=1024, models=ML)
            if not draft: total["fail"] += len(b); log(f"  batch {bn}: no answer"); continue
            draft = {k: clean(x) for k, x in norm_map(draft).items()}
            good = [it for it in b if ok_out(draft.get(it["id"]))]
            fin, m2 = (G.call(parts_for(good, review=draft), REV_SYS, think=1024, models=ML) if good else (None, None))
            fin = norm_map(fin) if fin else None
        elif mode == "alt":
            draft, m1 = G.call(alt_parts(b), ALT_SYS, think=1024, models=ML)
            if not draft: total["fail"] += len(b); log(f"  batch {bn}: no answer"); continue
            draft = bank_norm(draft)
            for it in b:   # المولّد گال ما يصير إله بديل
                if isinstance(draft.get(it["id"]), dict) and draft[it["id"]].get("skip"): out[it["id"]] = {"skip": 1, "h": it["h"], "m": m1}; total["skip"] = total.get("skip", 0) + 1
            good = [it for it in b if ok_alt(draft.get(it["id"]), it)]
            fin, m2 = (G.call(alt_parts(good, review=draft), ALT_REV, think=1024, models=ML) if good else (None, None))
            fin = bank_norm(fin) if fin else None
        else:
            draft, m1 = G.call(bank_parts(b), BANK_SYS, think=1024, models=ML)
            if not draft: total["fail"] += len(b); log(f"  batch {bn}: no answer"); continue
            draft = bank_norm(draft)
            good = [it for it in b if ok_bank(draft.get(it["id"]), it["n"])]
            fin, m2 = (G.call(bank_parts(good, review=draft), BANK_REV, think=1024, models=ML) if good else (None, None))
            fin = bank_norm(fin) if fin else None
        fixed, prev, rskip = 0, dict(out), 0
        for it in good:
            if mode == "spot":
                r = clean((fin or {}).get(it["id"], "")) if fin else ""
                okr = bool(r) and ok_out(r); t = r if okr else draft[it["id"]]
                if okr and r != draft[it["id"]]: fixed += 1
                m = m2 if okr else m1
                out[it["id"]] = {"t": t, "h": it["h"], "m": m, **({"r": 1} if okr else {})}
            elif mode == "alt":
                r = (fin or {}).get(it["id"])
                if fin and isinstance(r, dict) and r.get("skip"): out[it["id"]] = {"skip": 1, "h": it["h"], "m": m2}; total["skip"] = total.get("skip", 0) + 1; rskip += 1; continue
                okr = ok_alt(r, it)
                if okr and json.dumps(r, sort_keys=True, ensure_ascii=False) != json.dumps(draft[it["id"]], sort_keys=True, ensure_ascii=False): fixed += 1
                m = m2 if okr else m1
                out[it["id"]] = alt_store(r if okr else draft[it["id"]], it, m, okr)
            else:
                r = (fin or {}).get(it["id"]); okr = ok_bank(r, it["n"])
                if okr and json.dumps(r, sort_keys=True, ensure_ascii=False) != json.dumps(draft[it["id"]], sort_keys=True, ensure_ascii=False): fixed += 1
                m = m2 if okr else m1
                out[it["id"]] = bank_store(r if okr else draft[it["id"]], it, m, okr)
                px = cur.get(it["id"]) or {}
                if px.get("ok") and px.get("h") == it["h"]:   # الكادر تأكد إن الجواب صح ← يبقى (الترقية ما ترجّع التحذير)
                    out[it["id"]]["ok"] = 1; out[it["id"]].pop("bad", None); out[it["id"]].pop("fix", None)
            if LITE.search(m or ""): total["lite"] += 1
        if len(json.dumps({"items": out}, ensure_ascii=False).encode("utf-8")) > 950_000:   # 📦 وثيقة Firestore حدها 1 MiB: الحزمة الكبيرة جداً تنقسم بعدين، ما يوكع التشغيل
            out = prev; log(f"  [{gid}] too big for one document — the rest of this bundle waits (split needed)"); break
        total["new"] += len(good) - rskip; total["fail"] += len(b) - len(good) - sum(1 for it in b if (out.get(it["id"]) or {}).get("skip") and it not in good); total["rev_fix"] += fixed
        log(f"  batch {bn}: ok={len(good)}/{len(b)} reviewed={'yes' if fin else 'no'} fixed={fixed}")
        ref.set({"v": v, "at": v, "items": out}); changed = True                # أول بأول (إذا وقف بالنص ما يضيع شي)
        if vers is not None: vers[gid] = v
    if not changed and len(out) != len(cur) and not dry: ref.set({"v": v, "at": v, "items": out}); changed = True
    if changed and vers is not None: vers[gid] = v
    STATS[gid] = stat_of(items, out)
    return out, changed, stop

# النسخ: eliv العام (للتلفونات القديمة) + eliq لكل مجموعة — المفتاح بدون نقطة (qb.x ← qb~x)
def _finish(db, vers, v, changed, log):
    try:
        pub = db.document("config/public").get().to_dict() or {}
        q0 = dict(pub.get("eliq") or {}); q1 = dict(q0); q1.update({k.replace(".", "~"): x for k, x in vers.items() if x is not None})
        if changed or q1 != q0:
            data = {"eliv": v if changed else pub.get("eliv", v), "eliq": q1}
            try: db.document("config/public").update(data)          # الحقل كله ينكتب (مفاتيحه حرفية)
            except Exception: db.document("config/public").set(data, merge=True)
    except Exception as e: log(f"versions: {type(e).__name__}")
    try:   # 📊 للكادر: خريطة تغطية البنك (أرقام بس) — المجموعة اللي ما انزارت الليلة تبقى بأرقامها القديمة (merge)
        if STATS: db.document("qbank/_eli_stats").set({"at": v, "g": {k.replace(".", "~"): x for k, x in STATS.items()}}, merge=True)
    except Exception as e: log(f"stats: {type(e).__name__}")

def run(db, G, only=None, force=False, budget=BUDGET, now=time.time, log=print, bank=True, alt=True, dry=False):
    t0, total = now(), {"items": 0, "new": 0, "kept": 0, "fail": 0, "rev_fix": 0, "lite": 0, "doubt": 0}
    STATS.clear()
    v = int(now() * 1000); changed = False
    vers = {}   # رقم نسخة كل مجموعة ← config/public.eliq: التلفون يعيد قراءة بس المجموعة اللي تغيّرت (مو كلشي كل ليلة)
    # المجموعات: 1) خانات الامتحان العملي (أقرب امتحان) — المحاكيات الفعّالة من «مادة الامتحان» · 2) 📝 كل حزمة ببنك الأسئلة + أوراق الامتحانات السابقة (شرح كل خيار)
    scopes = (db.document("site/examScope").get().to_dict() or {}).get("scopes") or {}
    sids = sorted({str(x.get("spot")) for x in scopes.values() if isinstance(x, dict) and x.get("spot")} | set(x for x in (only or []) if not x.startswith(("qb.", "px.", "alt.", "tr."))))
    if only: sids = [x for x in sids if x in only]
    groups = []
    for sid in sids:
        doc = db.document(f"qbank/_spot_{sid}").get().to_dict() or {}
        if not re.fullmatch(r"[\w-]{1,40}", sid) or not doc: log(f"[{sid}] no simulator data — skipped"); continue
        groups.append((sid, items_of(doc, sid), "spot"))
    # 🔁 محاكي امتحانه خلص (برّا «مادة الامتحان») بس محتواه بعده بالمنصة: إذا تعدّل نص عنصر، شرحه يتجدد (بس هو — ولا شرح جديد ولا ترقية)
    STALE = set()
    dd = os.path.join(ROOT, "data")
    for sid in sorted({d for d in (os.listdir(dd) if os.path.isdir(dd) else []) if re.fullmatch(r"[a-z0-9]{2,12}", d) and os.path.isdir(os.path.join(dd, d))} - set(sids)):
        if only and sid not in only: continue
        doc = db.document(f"qbank/_spot_{sid}").get().to_dict() or {}
        if doc: groups.append((sid, items_of(doc, sid), "spot")); STALE.add(sid)
    # 🎓 «وضع الامتحان» (pathx.js): اللي بـ«مادة الامتحان» (scope.px) أول وكامل؛ واللي امتحانه خلص وبعده بالمنصة (data/<id>) يتجدد بس إذا نصه تبدّل
    pxs = {str(x.get("px")) for x in scopes.values() if isinstance(x, dict) and x.get("px")} | {re.sub(r"^(?:tr\.)?px\.", "", x) for x in (only or []) if re.match(r"(?:tr\.)?px\.", x)}
    dirs = {d for d in (os.listdir(dd) if os.path.isdir(dd) else []) if os.path.isdir(os.path.join(dd, d))}
    for pid in sorted(pxs) + sorted(dirs - pxs):
        if not re.fullmatch(r"[a-z0-9]{2,12}", pid) or (only and not {"px." + pid, "tr.px." + pid} & set(only)): continue
        doc = db.document(f"qbank/_px_{pid}").get().to_dict() or {}
        its = px_items(doc) if doc and (not only or "px." + pid in only) else []
        if its:
            groups.append(("px." + pid, its, "spot"))
            if pid not in pxs: STALE.add("px." + pid)
        if doc and pid in pxs and (not only or "tr.px." + pid in only):   # 🌐 ترجمة نفس البطاقات (بعد 🧒 مالها، وقبل البنك)
            try: groups.append(("tr.px." + pid, tr_items(doc), "tr"))
            except Exception as e: log(f"[tr.px.{pid}] {type(e).__name__} — skipped")
    if bank:
        idx = db.document("qbank/_index").get().to_dict() or {}
        bids = [b for sx in (idx.get("subjects") or {}).values() for b, meta in ((sx or {}).get("b") or {}).items() if (meta or {}).get("n", 0)] + list((idx.get("papers") or {}).keys())
        if only: bids = [b for b in bids if "qb." + b in only or "alt." + b in only]
        alts = []
        for bid in bids:
            if not re.fullmatch(r"[\w؀-ۿ-]{1,200}", bid): continue
            its = bank_items(db.document(f"qbank/{bid}").get().to_dict() or {})
            if its and (not only or "qb." + bid in only): groups.append(("qb." + bid, its, "bank"))
            if its and alt and (not only or "alt." + bid in only):   # 🔁 بس للأسئلة اللي «ليش؟» مالها جاهز وجوابها مو مشكوك بيه، وبدون صورة
                alts.append(("alt." + bid, (lambda b=bid, its=its: (lambda ex: [it for it in its if not it["pic"] and (ex.get(it["id"]) or {}).get("t")
                             and not ex[it["id"]].get("bad") and ex[it["id"]].get("h") == it["h"]])((db.document(f"qbank/_eli_qb.{b}").get().to_dict() or {}).get("items") or {})), "alt"))
        groups += alts
    if only: groups.sort(key=lambda g: only.index(g[0]) if g[0] in only else len(only))   # طلب يدوي: بترتيبه (الأقرب امتحان أول)
    # الجديد أول بكل المجموعات (البنك ما ينتظر ترقية شرح المحاكي)، وبعدين ترقية الأضعف بالأقوى
    outs, stop, new_done = {}, False, False
    try:
        for phase in (("new",) if dry else ("new", "up")):
            for gid, its, mode in (groups if phase == "new" else sorted(groups, key=lambda g: g[2] != "tr")):   # التدقيق 🌐 أول ما ياخذ من النموذج الأقوى (طلبات قليلة ومرة وحدة)
                try:
                    if callable(its): its = its()
                    if not its: continue
                    if gid in STALE and phase != "new": continue
                    if mode == "tr": out, ch, stop = tr_group(db, G, gid, its, total, t0, v, force, budget, now, log, vers, phase, dry)
                    else: out, ch, stop = do_group(db, G, gid, its, mode, total, t0, v, force and gid not in STALE, budget, now, log, vers, "stale" if gid in STALE else phase, dry)
                except Exception as e:   # مجموعة وحدة تعطّلت: تنكتب بالسجل (بدون تفاصيل) والباقي يكمل — تنعاد الليلة الجاية
                    log(f"[{gid}] error: {type(e).__name__} — skipped (next run retries)"); total["err"] = total.get("err", 0) + 1; continue
                changed |= ch; outs[gid] = out
                if stop: break
            if stop: break
            if phase == "new": new_done = True
    finally:
        _finish(db, vers, v, changed or any(x == v for x in vers.values()), log)
    if bank and new_done:   # 🤔 قائمة الأسئلة اللي الذكاء الاصطناعي يشك بجوابها المأشّر ← الكادر يراجعها (البنك + صحة المنصة) — تنكتب بس إذا تغيّرت
        doubts = []
        for gid, its, mode in groups:
            if mode != "bank": continue
            qmap = {it["id"]: it for it in its}
            doubts += [{"b": gid[3:], "id": k, "q": qmap[k]["q"], "o": qmap[k]["o"], "a": qmap[k]["a"], "fix": x.get("fix", "")} for k, x in (outs.get(gid) or (db.document(f"qbank/_eli_{gid}").get().to_dict() or {}).get("items") or {}).items() if x.get("bad") and k in qmap]
        od = db.document("qbank/_eli_doubt").get().to_dict() or {}; old = od.get("items") or []
        if od.get("v") is not None: vers["doubt"] = od["v"]
        if json.dumps(old, sort_keys=True, ensure_ascii=False) != json.dumps(doubts[:300], sort_keys=True, ensure_ascii=False):
            db.document("qbank/_eli_doubt").set({"v": v, "items": doubts[:300]}); changed = True; vers["doubt"] = v
        total["doubt"] = len(doubts)
    if vers.get("doubt") == v: _finish(db, vers, v, True, log)   # قائمة 🤔 تغيّرت بعد النسخ
    log(f"done: {json.dumps(total)} | gemini: {json.dumps(G.stats)} | {int(now() - t0)}s")
    return total

if __name__ == "__main__":
    import firebase_admin
    from firebase_admin import credentials, firestore
    firebase_admin.initialize_app(credentials.Certificate(json.loads(os.environ["SA"])))
    db = firestore.client()
    req = {}
    try: req = json.load(open(os.path.join(ROOT, ".github/ai/prep.json"), encoding="utf-8"))
    except Exception: pass
    ai = db.document("config/ai").get().to_dict() or {}
    if not ai.get("key"): print("no Gemini key in config/ai — nothing to do"); sys.exit(0)
    if ai.get("enabled") is False: print("AI disabled in settings — skipped"); sys.exit(0)
    primary = ai.get("model") or "gemini-flash-latest"
    order = [m for m in FALLBACK if not LITE.search(m)] + ([primary] if not LITE.search(primary) and primary not in FALLBACK else []) \
            + ([primary] if LITE.search(primary) else []) + [m for m in FALLBACK if LITE.search(m) and m != primary]
    skip = set(req.get("skip") or []) if os.environ.get("GITHUB_EVENT_NAME") == "push" else set()   # تشغيلة يدوية بالنهار: نموذج الطلاب يبقى إلهم
    G = Gem(ai["key"], [m for m in dict.fromkeys(order) if m not in skip])   # الأقوى أول؛ الأضعف آخر حل (وينعاد بالأقوى بعدين)
    print("models:", " > ".join(G.models))
    # mode: "stats" = عدّ التغطية بس (بدون أي طلب ذكاء اصطناعي) — يصير بس لتشغيلة الـ push نفسها، وتشغيلة الليل المجدولة تبقى عادية
    dry = req.get("mode") == "stats" and os.environ.get("GITHUB_EVENT_NAME", "push") == "push"
    if dry: print("mode: stats only (no AI calls)")
    run(db, G, only=req.get("only") or None, force=bool(req.get("force")), dry=dry)
