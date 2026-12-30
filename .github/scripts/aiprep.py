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
import unicodedata, os, re, sys, json, math, time, base64, hashlib, subprocess, urllib.request, urllib.error
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BATCH, PACE, BUDGET = 8, 12.0, 46 * 60          # عناصر بالطلب · ثواني بين الطلبات · وقت التشغيل الأقصى
GV = 3   # 🗣️ 3 = الفصحى البسيطة (حسن 30/12 — مهارة DECODE: كان بالعراقي) · 2 = 🔒 نسخة قاعدة «أمانة المصطلحات» (حسن 12/16): شرح البنك («ليش؟» + 🧒 + «🔁 سؤال ثاني») اللي انكتب قبلها (بلا g) يتجدد بالتدريج بمرحلة الترقية — بعد كل الجديد، وبدون force (ما ينعاد اللي تجدد)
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
Write the explanation for EACH item exactly in the OUTPUT format above (same rules, max 140 words each).
Reply with JSON only: {"<id>": "<the emoji lines joined with \\n>", ...} — include every id, nothing else."""
REV_SYS = SYS + """

REVIEW MODE: you will receive items, each with its source text and a DRAFT explanation. For each item check strictly:
(1) every fact matches the source (or is certain basic background) — no invented facts, numbers, exceptions or names;
(2) simple Modern Standard Arabic with no dialect word at all, medical terms in English exactly as in the source (the first time with their fixed Arabic meaning before them where the rules give one); anything not in the source sits only on the ℹ️ line;
(3) the exact emoji-line format, max 140 words; (4) the example is scientifically faithful and not misleading.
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
- "opts": exactly one short line per option, in the same order (simple Modern Standard Arabic, no dialect words, medical terms in English, max 25 words each): for the correct option WHY it is right; for each wrong option exactly WHY it is wrong (or what it would be correct for).
- "trap": the exam trap / common confusion in this question in one line, or "" if none.
- "eli": the 🧒 explanation of the whole question in the exact OUTPUT format above (💡 and 🔎 lines; ⚠️ 🍎 ℹ️ only when needed).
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
- "x": why the correct option is right, one or two short lines in simple Modern Standard Arabic, no dialect words (medical terms stay in English).
If the original is ambiguous, depends on a picture, or its marked answer looks wrong, return {"skip": true} for that item.
Reply with JSON only: {"<id>": {"q": "...", "o": ["...", "..."], "a": <index of the correct option>, "x": "..."}, ...} — include every id."""
ALT_REV = """You are a strict medical exam reviewer. Each item has the ORIGINAL bank MCQ and a NEW practice MCQ (q, o, a, x) meant to test the same concept.
Check the NEW question: exactly one option is correct and "a" is its index; it is unambiguous and medically accurate (standard textbook knowledge); it tests the same concept as the original without copying it; no "all/none of the above"; every technical term keeps the original's exact wording and meaning (no swapped or «simplified» terms); "x" is correct, short, simple Modern Standard Arabic (no dialect words) with English medical terms.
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

# ---------- 🧈 «الزبدة» (js/zbda.js، حسن 23/12): شنو أحفظ من الأخير — للمادة النظرية (kind mcq) ----------
#   الأسطر = أرقام أسطر البطاقة نفسها (حرفياً، م16): اللي جاوبت سؤال سنوات أول (🔁)، بعدين اللي يختاره النموذج، بعدين اللي عليه سؤال «بنمط الدكاترة».
#   النموذج يربط كل سؤال سنوات بسطره (والكود يتأكد إن السطر بيه كلمات الجواب)، ويكتب جملة وحدة تعبر من gist() بـ trcheck.js. والأقوى يدقّق.
#   الناتج: qbank/_eli_zb.px.<id> = { items: { <بطاقة>: { z, k: [[سطر، بدايته، كم مرة إجا]], q: { <سؤال>: سطر } } }, top: { <قسم>: [[بطاقة، سطر، بدايته، كم مرة إجا]] } } — القسم على قد وزنه بالامتحان
#   🔎 ما يطلع للطلاب إلا بعد المراجعة: الرقم ينكتب بـ config/public.eliq بس إذا المجموعة بـ prep.json ← "show" (وبعدها ok = 1 وتتحدّث وحدها).
#   تصليحات المراجعة: prep.json ← "fix" (مختوم بمفتاح qimport لأن المستودع عام): { <مجموعة>: { <بطاقة>: { z | nz: 1 (بلا جملة) | k: [أسطر] | q: { <سؤال>: سطر أو null } } } }
ZB_ON = {"ph1", "pa1"}   # الأدوية (أصغر تجربة م26) + الأمراض النظري (حسن 31/12: «وين الزبدة» — بعد ما انرفعت أسئلة سنواتها)
ZST = set("the a an of in and or to is are was be with by on for from as at that this which following all except not one it its has have can may most more than used use drug drugs causes cause caused effect effects true false correct incorrect about regarding include includes including would patient patients what who when how does do due".split())
SUBS = str.maketrans("₀₁₂₃₄₅₆₇₈₉⁺", "0123456789+")
def zb_tok(x): return [re.sub(r"(?<=[a-z]{3})s$", "", w) for w in re.findall(r"[a-z0-9α-ω]+", str(x).lower().translate(SUBS)) if w not in ZST and (len(w) > 2 or re.search(r"\d|[α-ω]", w))]
def zb_lines(it, fld):   # = linesOf بـ pathx.js (نفس الترتيب والأرقام)
    L = [(l, str(x)) for f, l in fld if it.get(f) for x in (it[f] if isinstance(it[f], list) else [it[f]])]
    return L + [(str(q[0]), f"{q[1]} {q[2]}") for q in (it.get("q") or []) if isinstance(q, list) and len(q) >= 3]
def zb_items(doc):
    fld = [f for f in (doc.get("fld") or px_consts()[1]) if isinstance(f, list) and len(f) == 2]
    C = [{"id": str(it["id"]), "t": it.get("t"), "n": str(it.get("n", "")), "L": zb_lines(it, fld)} for it in doc.get("items") or [] if isinstance(it, dict) and it.get("id")]
    for c in C: c["w"] = [set(zb_tok(x)) for _, x in c["L"]]; c["nw"] = set(zb_tok(c["n"])); c["all"] = set().union(c["nw"], *c["w"]); c["past"], c["pat"] = [], Counter()
    df = Counter(w for c in C for w in c["all"]); idf = lambda w: math.log((len(C) + 1) / (df.get(w, 0) + .5)); mps = doc.get("mps") or {}
    for q in doc.get("mcq") or []:
        o, a = q.get("o") or [], q.get("a")
        if not isinstance(a, int) or not 0 <= a < len(o): continue
        if (mps.get(q.get("src")) or {}).get("ai"):   # أسئلة بنمط الدكاترة: شرحها اقتباس من الملزمة ← سطره
            for part in re.split(r"\s*[•…]\s*", re.sub(r'^Handout:\s*"?|"$', "", str(q.get("x") or ""))):
                w = set(zb_tok(part))
                if len(w) < 2: continue
                sc, c, i = max(((len(w & lw) / len(w) + .2 * len(w & lw) / max(1, len(lw)) + (.05 if c["t"] == q.get("t") else 0), ci, i) for ci, c in enumerate(C) for i, lw in enumerate(c["w"])), default=(0, 0, 0))
                if sc >= .82: C[c]["pat"][i + 1] += 1
            continue
        neg = re.search(r"\b(except|not|false|incorrect|wrong|least)\b", str(q.get("q", "")), re.I)
        Aw = set(zb_tok(" ".join(x for i, x in enumerate(o) if i != a) if neg else o[a]))   # كلمات الجواب أهم، والكلمة اللي ما بيها ولا بطاقة (عمر المريض، العملية…) ما تنحسب
        Q = {w: idf(w) * (2 if w in Aw and not neg else 1) for w in Aw | set(zb_tok(q.get("q", ""))) if df.get(w)}; tot = sum(Q.values())
        if not tot: continue
        R = []
        for i, c in enumerate(C):
            own = len(Aw & c["nw"]) / max(1, len(Aw)) >= .5 and not neg   # الجواب هو اسم البطاقة (حتى لو السؤال محسوب على قسم ثاني)
            if q.get("t") and c["t"] != q["t"] and not own: continue
            sc = sum(v for w, v in Q.items() if w in c["all"]) + 2 * sum(v for w, v in Q.items() if w in c["nw"]) / max(1, len(c["nw"])) + (.3 * tot if own else 0)
            if sc >= .3 * tot: R.append((sc, -i))
        for sc, i in sorted(R, reverse=True)[:3]:
            if len(C[-i]["past"]) < 12: C[-i]["past"].append({"id": str(q["id"]), "q": str(q.get("q", "")), "a": str(o[a]), "o": [str(x) for x in o] if neg else None, "h": q["h"] if isinstance(q.get("h"), int) else 1, "Q": Q, "tot": tot})
    C = [c for c in C if len(c["L"]) >= 3 or (c["L"] and c["past"])]
    for c in C: c["h"] = hashlib.sha1("␞".join([c["n"], *[x for _, x in c["L"]], *[q["id"] for q in c["past"]]]).encode("utf-8")).hexdigest()[:16]
    return C
def zb_fit(c, q, n):   # قوة ربط السؤال بالسطر: كلماته النادرة اللي بالسطر أو باسم البطاقة (0 = العنوان نفسه جواب: «شنو من هالصنف؟»)
    if not isinstance(n, int) or isinstance(n, bool) or not 0 <= n <= len(c["L"]) or (n == 0 and len(c["nw"] & set(q["Q"])) < 2): return 0
    lw = c["w"][n - 1] if n else c["nw"]; return sum(v for w, v in q["Q"].items() if w in lw) / q["tot"] + .4 * sum(v for w, v in q["Q"].items() if w in c["nw"]) / q["tot"] if any(w in lw for w in q["Q"]) or any(w in c["nw"] for w in q["Q"]) else 0
zb_own = lambda c, q: .5 * len(c["nw"] & set(q["Q"])) / max(1, len(c["nw"]))   # بطاقة الموضوع نفسه (اسمها بالسؤال) قبل بطاقة تذكره بس
def zb_ask(c, cur=None, notes=None, audit=False):
    L = [f"### CARD {c['id']}", f"0. [title] {c['n']}"] + [f"{i}. [{l}] {x}" for i, (l, x) in enumerate(c["L"], 1)]
    for q in c["past"]: L.append(f"PAST {q['id']}: {q['q']}" + (f" (options: {' | '.join(q['o'])})" if q["o"] else "") + f" → {q['a']}" + (f"   [line now: {(cur or {}).get('q', {}).get(q['id'], 'null')}]" if audit else ""))
    if audit: L += [f"MEMORIZE: {', '.join(str(k[0]) for k in cur.get('k') or [])}", f"Z: {cur.get('z') or '(missing)'}"]
    if notes: L += [f"YOUR LAST Z: {(cur or {}).get('z') or ''}", f"CHECK: {' · '.join(notes)} — write a corrected \"z\" (and return \"q\" and \"k\" as before)"]
    return "\n".join(L)
def zb_take(c, d, old=None):   # جواب النموذج ← أسطر صحيحة: الأسئلة المربوطة فعلاً، والحفظ (السنوات أول)
    d = d if isinstance(d, dict) else {}; q = {}
    for x in c["past"]:
        n = (d.get("q") or {}).get(x["id"]) if isinstance(d.get("q"), dict) else None; n = int(n) if isinstance(n, str) and n.isdigit() else n
        if zb_fit(c, x, n) >= .2: q[x["id"]] = n
    for i, n in ((old or {}).get("fq") or {}).items():   # ربط المراجعة (‎-1 = هالبطاقة ما تجاوبه) فوك النموذج
        if n < 0: q.pop(i, None)
        else: q[i] = n
    k = []
    for n in d.get("k") if isinstance(d.get("k"), list) else []:
        n = int(n) if isinstance(n, str) and n.isdigit() else n
        if isinstance(n, int) and not isinstance(n, bool) and 1 <= n <= len(c["L"]) and n not in k: k.append(n)
    return q, k
zb_txt = lambda c, n: c["L"][n - 1][1] if n else c["n"]
def zb_done(C, out):   # بعد كل الدفعات: ترتيب الحفظ بكل بطاقة، وكل سؤال ينحسب لسطر واحد بقائمة القسم (الأقوى ربط) حتى ما يتكرر
    # كم مرة إجا السطر = عدد أسئلته، أو h (نفس الفكرة بكم ملف) إذا أكبر — h مكتوب على كل سؤال بالمجموعة فما ينجمع
    B = {c["id"]: c for c in C}; best, times = {}, lambda D: Counter({n: max(len(L), max(L)) for n, L in D.items()})
    for i, x in out.items():
        c = B[i]; P = {y["id"]: y for y in c["past"]}; own = {}
        for qid, n in (x.get("q") or {}).items():
            q = P.get(qid); f = zb_fit(c, q, n) + zb_own(c, q) if q else 0
            if not q: continue
            own.setdefault(n, []).append(max(1, q["h"]))
            if f > best.get(qid, (0,))[0]: best[qid] = (f, i, n, max(1, q["h"]))
        own = times(own); N, k0 = len(c["L"]), x.get("k0") or []; mx = 1 if N < 3 else 2 if N < 5 else 3
        A = [n for n, _ in sorted(own.items(), key=lambda t: (-t[1], t[0]))]; K = k0 if x.get("mk") else A[:4] + [n for n in k0 if n not in A] + [n for n, _ in c["pat"].most_common() if n not in A and n not in k0]
        x["k"] = [[n, zb_txt(c, n)[:24], *([own[n]] if own[n] else [])] for n in K[:max(mx, min(4, len(A)))]]; x["_own"] = own
    hit = {}
    for _, i, n, h in best.values(): hit.setdefault((i, n), []).append(h)
    return times(hit)
def zb_top(doc, C, out, hit):
    top = {}
    for t in doc.get("topics") or []:
        k = t.get("k"); w = t.get("w") if isinstance(t.get("w"), (int, float)) else 14; size, per, L = max(20, min(30, round(w * 1.4))), Counter(), []   # ~20 سطر، والقسم الأثقل بالامتحان أكثر
        R = [(3 * hit[(c["id"], n)] + min(3, c["pat"][n]) + (.6 if (out[c["id"]].get("k") or [[0]])[0][0] == n else 0), -ci, c, n) for ci, c in enumerate(C) if c["t"] == k and c["id"] in out for n in range(0, len(c["L"]) + 1) if hit[(c["id"], n)] or c["pat"][n]]
        for sc, _, c, n in sorted(R, key=lambda r: r[:2], reverse=True):
            if len(L) >= size: break
            if per[c["id"]] >= (3 if sum(h for (i, _), h in hit.items() if i == c["id"]) >= 4 else 2): continue
            h = out[c["id"]]["_own"][n]; per[c["id"]] += 1; L.append([c["id"], n, zb_txt(c, n)[:24], *([h] if h else [])])
        L.sort(key=lambda x: -(x[3] if len(x) > 3 else 0))   # الأكثر تكراراً بالسنوات أول
        if L: top[str(k)] = [json.dumps(x, ensure_ascii=False) for x in L]   # Firestore ما ياخذ قائمة داخل قائمة
    return top
def zb_group(db, G, gid, doc, total, t0, v, force, budget, now, log, vers, phase, dry, show=(), fix=None):
    if not ZB: ZB.update(tr_tool("zinfo"))
    ref = db.document(f"qbank/_eli_{gid}"); cdoc = ref.get().to_dict() or {}; cur = cdoc.get("items") or {}
    ok, fresh = bool(cdoc.get("ok")) or gid in show, gid in show and not cdoc.get("ok")
    if ok and cdoc.get("v") is not None: vers[gid] = cdoc["v"]
    C = zb_items(doc); H = {c["id"]: c["h"] for c in C}
    out = {k: {**x, "k": [json.loads(y) if isinstance(y, str) else y for y in x.get("k") or []]} for k, x in cur.items() if isinstance(x, dict) and x.get("h") == H.get(k) and x.get("g") == ZB["zv"]}
    if phase == "new":
        need = [c for c in C if force or c["id"] not in out or not (out[c["id"]].get("z") or out[c["id"]].get("nz"))]; ML = sorted(G.models, key=lambda m: not LITE.search(m)); size, most = 7000, 12
        total["items"] += len(C); total["kept"] += len(C) - len(need); log(f"[{gid}] items={len(C)} need={len(need)} past={len({q['id'] for c in C for q in c['past']})}")
    else:
        need = [c for c in C if c["id"] in out and not out[c["id"]].get("a")]; ML = [m for m in G.models if not LITE.search(m)]; size, most = 26000, 45
        if need: log(f"[{gid}] audit={len(need)}")
    B, n = [], 0
    for c in need:
        w = sum(len(x) for _, x in c["L"]) + sum(len(q["q"]) + len(q["a"]) + 30 for q in c["past"])
        if B and len(B[-1]) < most and n + w <= size: B[-1].append(c); n += w
        else: B.append([c]); n = w
    changed, stop, W = len(out) != len(cur), False, total.setdefault("zb", {})
    nk = lambda d: {re.sub(r"^(?:#+\s*)?CARD\s+", "", str(k).strip(), flags=re.I): x for k, x in d.items()} if isinstance(d, dict) else {}
    G1 = lambda b, D: tr_tool("gist", [{"id": c["id"], "title": c["n"], "lines": [f"{l}: {x}" for l, x in c["L"]], "z": str((D.get(c["id"]) or {}).get("z") or "") if isinstance(D.get(c["id"]), dict) else ""} for c in b])
    def save(bump):
        hit = zb_done(C2 := [c for c in C if c["id"] in out], out); top = zb_top(doc, C2, out, hit); nv = v if bump else cdoc.get("v") or v
        ref.set({"v": nv, "at": v, **({"ok": 1} if ok else {}), "items": {i: {**{k: y for k, y in x.items() if k != "_own"}, "k": [json.dumps(y, ensure_ascii=False) for y in x["k"]]} for i, x in out.items()}, "top": top})
        cdoc["v"] = nv
        if ok: vers[gid] = nv
        W["asked_lines"], W["top"] = len(hit), sum(map(len, top.values()))
    F0 = {i: f for i, f in ((fix or {}).get(gid) or {}).items() if i in out and isinstance(f, dict)} if phase == "new" and not dry else {}
    if F0:   # 🔎 تصليحات المراجعة (الجملة تعبر من نفس الفحص)
        BC = {c["id"]: c for c in C}; Z = [BC[i] for i, f in F0.items() if f.get("z")]; g = G1(Z, {i: f for i, f in F0.items()}) if Z else {}
        for i, f in F0.items():
            o = out[i]
            if f.get("z"):
                if g[i]["why"]: W["fix_bad"] = W.get("fix_bad", 0) + 1; log(f"  fix rejected: {'+'.join(g[i]['code'])}")
                else: o.update({"z": g[i]["z"], "a": 1, "m": "review"}); o.pop("nz", None)
            if f.get("nz"): o.pop("z", None); o["nz"] = 1
            if isinstance(f.get("q"), dict): o["fq"] = {**(o.get("fq") or {}), **{str(k): n if isinstance(n, int) and 0 <= n <= len(BC[i]["L"]) else -1 for k, n in f["q"].items() if any(y["id"] == str(k) for y in BC[i]["past"])}}; o["q"] = zb_take(BC[i], {"q": o.get("q")}, o)[0]
            if f.get("k"): o["k0"] = [n for n in f["k"] if isinstance(n, int) and 1 <= n <= len(BC[i]["L"])]; o["mk"] = 1
            if f.get("a"): o["a"] = 1
        W["fix"] = len(F0); need = [c for c in need if not (out.get(c["id"]) or {}).get("nz") and not (out.get(c["id"]) or {}).get("z")] if not force else need
        B, n = [], 0
        for c in need: B.append([c]) if not B or len(B[-1]) >= most else B[-1].append(c)
    if (F0 or fresh) and out: save(True); changed = True
    for bn, b in enumerate([] if dry else B, 1):
        if now() - t0 > budget: log("time budget reached — the rest continues next run"); stop = True; break
        if not [m for m in ML if m not in G.out]: log("  waits for the model quota — next run"); break
        fixed = 0
        if phase == "new":
            d, m = G.call([{"text": "\n\n".join(zb_ask(c) for c in b)}], ZB["sys"], think=1024, models=ML); d = nk(d)
            if not d: total["fail"] += len(b); log(f"  batch {bn}: no answer"); continue
            g = G1(b, d); bad = [c for c in b if isinstance(d.get(c["id"]), dict) and g[c["id"]]["why"]]
            if bad:   # الجملة اللي ما عبرت: مرة ثانية ويا السبب
                d2, _ = G.call([{"text": "\n\n".join(zb_ask(c, cur={"z": d[c["id"]].get("z")}, notes=g[c["id"]]["why"]) for c in bad)}], ZB["sys"], think=1024, models=ML); d2 = nk(d2); g2 = G1(bad, d2)
                for c in bad:
                    if not g2[c["id"]]["why"]: g[c["id"]] = g2[c["id"]]; W["retry"] = W.get("retry", 0) + 1
                    else:
                        for x in g2[c["id"]]["code"]: W[x] = W.get(x, 0) + 1
            for c in b:
                if not isinstance(d.get(c["id"]), dict): total["fail"] += 1; continue
                old = out.get(c["id"]) or {}; q, k0 = zb_take(c, d[c["id"]], old); z = "" if g[c["id"]]["why"] else g[c["id"]]["z"]
                if old.get("mk"): k0 = old["k0"]
                out[c["id"]] = {**{k: old[k] for k in ("fq", "mk") if old.get(k)}, **({"z": z} if z else {}), "k0": k0, "q": q, "h": c["h"], "g": ZB["zv"], "m": m}; total["new"] += 1; W["noz"] = W.get("noz", 0) + (not z); total["lite"] += bool(LITE.search(m or ""))
            log(f"  batch {bn}: cards={len(b)} resent={len(bad)}")
        else:
            d, m = G.call([{"text": "\n\n".join(zb_ask(c, cur=out[c["id"]], audit=True) for c in b)}], ZB["asys"], think=6144, models=ML)
            if not isinstance(d, dict): log(f"  audit {bn}: no answer"); continue
            d = nk(d); F = [c for c in b if isinstance(d.get(c["id"]), dict)]; g = G1([c for c in F if d[c["id"]].get("z")], d) if any(d[c["id"]].get("z") for c in F) else {}
            for c in F:
                x, o = d[c["id"]], out[c["id"]]; q, k0 = zb_take(c, {"q": {**o.get("q", {}), **(x.get("q") if isinstance(x.get("q"), dict) else {})}, "k": (None if o.get("mk") else x.get("k")) or o.get("k0")}, o)
                if x.get("z") and x["z"] != o.get("z"):   # المدقق گال الجملة غلط: تصحيحه إذا عبر الفحص، وإلا تنشال
                    o.pop("z", None)
                    if not g[c["id"]]["why"]: o["z"] = g[c["id"]]["z"]
                    fixed += 1
                if q != o.get("q") or k0 != o.get("k0"): fixed += 1
                o["q"], o["k0"] = q, k0
            for c in b: out[c["id"]]["a"] = 1
            W["audited"] = W.get("audited", 0) + len(b); W["aud_fix"] = W.get("aud_fix", 0) + fixed; log(f"  audit {bn}: cards={len(b)} fixed={fixed}")
        save(phase == "new" or fixed > 0); changed = True
    return out, changed, stop
# ---------- 🧒×3 «ثلاث شروحات جاهزة لكل فقرة» (📚 27/12، حسن: «اريدهن تجهزلي ٣ شروحات لكل فقرة… متترك شي او نقطة بدون متشرحها… ما اريد الكلام مخربط او متداخل» — م26 أصغر تجربة: الأدوية بس، مراجعة 31/12) ----------
#   كل بطاقة (i:<id>) وكل قسم (t:<k>) ← 3 شروحات: a نقطة نقطة · b بالتشبيه · c بعين الامتحان. كل شرح = نقاط [رقم السطر، جزء حرفي من السطر (إنگليزي)، شرح عراقي بلا ولا حرف إنگليزي]
#   الفحص (بلا ذكاء اصطناعي): الجزء من السطر نفسه حرفياً (م16) · العربي بلا لاتيني ولا رقم مو بالسطر · كل سطر بالبطاقة إله نقطة بكل شرح (ماكو نقطة تنترك). اللي ما يعبر مرتين = يبقى 🧒 الواحد القديم
#   الناتج: qbank/_eli_x3.px.<id>.<0-5> (مقسوم على 6 حتى ما يعبر حد الوثيقة) = { v, ok?, items: { <i:id | t:k>: { a, b, c (أسطر "رقم\tالجزء\tالشرح"), h, g, m } } } — js/eli3.js يقراه
#   🔎 ما يطلع للطلاب إلا بعد مراجعة المحادثة: prep.json ← "show": ["x3.px.<id>"] (نفس الزبدة)
X3_ON, X3V, X3N = set(), 1, 6   # حسن 27/12: «سويهن هنا… ميحتاج استخدام الذكاء الاصطناعي» — الشروحات تنكتب بالمحادثة وتنرفع بـ qimport (x3)؛ التوليد الليلي مطفي
X3_SYS = """You write THREE ready explanations for one paragraph (a study card) of a medical student's handout, for 3rd-year medical students at Mustansiriyah College of Medicine, Baghdad.
Each card comes as «### CARD <id>» then numbered lines «<n>. [<label>] <text>» (line 0 = the title).
For EACH card write three explanations:
  "a" = point by point: what each line means and why (the mechanism / the reason), so the student truly understands it.
  "b" = by analogy: the same points, each with a short everyday-life analogy that is scientifically faithful (not misleading).
  "c" = through the exam's eyes: for each point, how an MCQ asks about it, the trap or the confusing option, and what to choose.
Each explanation is a list of points [n, "fragment", "arabic"]:
  n = the line number the point is about (1..N; 0 only for the title).
  fragment = words COPIED EXACTLY from that line (the key phrase or the whole line) — never reworded, never translated.
  arabic = 1 or 2 short sentences in simple Modern Standard Arabic, no dialect words (max 35 words) explaining that fragment.
STRICT RULES:
  - EVERY line 1..N must have at least one point in EACH of a, b and c — leave no line and no idea unexplained.
  - The arabic text contains NO Latin letters at all and does NOT translate or transliterate any medical term into Arabic (no Arabic names for drugs, diseases, receptors, enzymes or classes). The English term is already in the fragment above it — refer to it as «هذا»، «هالدوا»، «هالشي» or describe what it does in everyday words.
  - No facts beyond the card (except certain basic background); never invent numbers — a number in arabic must appear in that line; keep every qualifier (usually, often, only, except, not, first-line…) with the same meaning.
  - Short, clear, no filler, no repetition between points.
Reply with JSON only: {"<id>": {"a": [[n, "fragment", "arabic"], ...], "b": [...], "c": [...]}, ...} — include every card id."""
X3_HAS_LAT = re.compile(r"[A-Za-z]")
def x3_n(t): return re.sub(r"\s+", " ", unicodedata.normalize("NFKC", str(t)).translate(SUBS).lower().replace("’", "'").replace("“", '"').replace("”", '"')).strip(" .,;:-–—\"'«»()")
def x3_items(doc):
    fld = [f for f in (doc.get("fld") or px_consts()[1]) if isinstance(f, list) and len(f) == 2]
    out = []
    for t in doc.get("topics") or []:
        if not isinstance(t, dict) or t.get("k") in (None, ""): continue
        L = [("Overview", str(t["ov"]))] if t.get("ov") else []
        L += [("Flow", str(x)) for x in t.get("fl") or [] if x] + [(str(a[0]), str(a[1])) for a in t.get("ki") or [] if isinstance(a, list) and len(a) >= 2]
        if L: out.append({"id": f"t:{t['k']}", "n": str(t.get("n", t["k"])), "L": L})
    for it in doc.get("items") or []:
        if isinstance(it, dict) and it.get("id"):
            L = zb_lines(it, fld)
            if L: out.append({"id": f"i:{it['id']}", "n": str(it.get("n", "")), "L": L})
    for c in out: c["h"] = hashlib.sha1("␞".join([c["n"], *[f"{l}:{x}" for l, x in c["L"]]]).encode("utf-8")).hexdigest()[:16]
    return out
def x3_shard(k):   # = shard() بـ js/eli3.js (أي تعديل بوحدة لازم بالثانية)
    h = 0
    for ch in str(k): h = (h * 31 + ord(ch)) % 1000003
    return h % X3N
def x3_ask(c, notes=None):
    L = [f"### CARD {c['id']}", f"0. [title] {c['n']}"] + [f"{i}. [{l}] {x}" for i, (l, x) in enumerate(c["L"], 1)]
    if notes: L.append("FIX THESE PROBLEMS FROM YOUR LAST ANSWER: " + " · ".join(notes[:12]))
    return "\n".join(L)
def x3_check(c, d):   # ← (أسطر جاهزة {a, b, c} أو None، الأسباب)
    if not isinstance(d, dict): return None, ["no answer for this card"]
    T = [c["n"]] + [x for _, x in c["L"]]; N = len(c["L"]); why, res = [], {}
    for key in "abc":
        P, got, rows = d.get(key), set(), []
        if not isinstance(P, list) or not P: why.append(f"{key}: missing"); continue
        for p in P:
            if not (isinstance(p, list) and len(p) == 3 and isinstance(p[1], str) and isinstance(p[2], str)): why.append(f"{key}: bad point shape"); continue
            n = int(p[0]) if isinstance(p[0], (int, float)) or (isinstance(p[0], str) and p[0].isdigit()) else -1
            fr, ar = p[1].strip(), re.sub(r"\s+", " ", p[2]).strip()
            if not 0 <= n <= N: why.append(f"{key}: line {p[0]} does not exist"); continue
            if not fr or x3_n(fr) not in x3_n(T[n]): why.append(f"{key}: fragment «{fr[:50]}» is not copied exactly from line {n}"); continue
            if len(x3_n(fr).split()) < min(3, len(x3_n(T[n]).split())): why.append(f"{key}: fragment «{fr[:50]}» for line {n} is too short — copy the key phrase (3+ words) or the whole line"); continue
            if X3_HAS_LAT.search(ar): why.append(f"{key}: arabic for line {n} has Latin letters — write it with no English"); continue
            if len(re.findall(r"[\u0600-\u06FF]", ar)) < 8 or len(ar) > 320: why.append(f"{key}: arabic for line {n} too short or too long"); continue
            bad = [x for x in re.findall(r"\d+(?:\.\d+)?", ar.translate(str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789"))) if x not in re.findall(r"\d+(?:\.\d+)?", T[n].translate(SUBS))]
            if bad: why.append(f"{key}: number {bad[0]} in arabic is not in line {n}"); continue
            got.add(n); rows.append(f"{n}\t{fr}\t{ar}")
        miss = [i for i in range(1, N + 1) if i not in got]
        if miss: why.append(f"{key}: no point for line(s) {', '.join(map(str, miss[:10]))}")
        res[key] = "\n".join(rows)
    return (res if not why else None), why
def x3_group(db, G, gid, doc, total, t0, v, force, budget, now, log, vers, phase, dry, show=()):
    pid = gid.split(".")[-1]; refs = [db.document(f"qbank/_eli_{gid}.{i}") for i in range(X3N)]; docs = [r.get().to_dict() or {} for r in refs]
    ok = gid in show or any(d.get("ok") for d in docs)
    C = x3_items(doc); H = {c["id"]: c["h"] for c in C}
    out = {k: x for d in docs for k, x in (d.get("items") or {}).items() if isinstance(x, dict) and x.get("h") == H.get(k) and x.get("g") == X3V}
    if ok:
        for i, d in enumerate(docs):
            if d.get("v") is not None: vers[f"{gid}.{i}"] = d["v"]
    if phase != "new": return out, False, False
    need = [c for c in C if force or c["id"] not in out]; ML = [m for m in G.models if not LITE.search(m)] or list(G.models)
    total["items"] += len(C); total["kept"] += len(C) - len(need); W = total.setdefault("x3", {}); log(f"[{gid}] cards={len(C)} need={len(need)}")
    changed, stop, dirty = False, False, set()
    def save(bump):
        for i, r in enumerate(refs):
            if i not in dirty and not (bump and ok and not docs[i].get("ok")): continue
            nv = v; items = {k: x for k, x in out.items() if x3_shard(k) == i}
            r.set({"v": nv, "at": v, **({"ok": 1} if ok else {}), "items": items}); docs[i]["v"] = nv
            if ok: vers[f"{gid}.{i}"] = nv
        dirty.clear()
    if ok and any(not d.get("ok") for d in docs) and out: dirty.update(range(X3N)); save(True); changed = True
    B = [need[i:i + 3] for i in range(0, len(need), 3)]
    for bn, b in enumerate([] if dry else B, 1):
        if now() - t0 > budget: log("time budget reached — the rest continues next run"); stop = True; break
        if not [m for m in ML if m not in G.out]: log("  waits for the model quota — next run"); break
        d, m = G.call([{"text": "\n\n".join(x3_ask(c) for c in b)}], X3_SYS, think=512, models=ML)
        d = {re.sub(r"^(?:#+\s*)?CARD\s+", "", str(k).strip(), flags=re.I): x for k, x in d.items()} if isinstance(d, dict) else {}
        if not d: total["fail"] += len(b); log(f"  batch {bn}: no answer"); continue
        R = {c["id"]: x3_check(c, d.get(c["id"])) for c in b}; bad = [c for c in b if R[c["id"]][0] is None]
        if bad:   # مرة ثانية ويا الأسباب
            d2, m2 = G.call([{"text": "\n\n".join(x3_ask(c, R[c["id"]][1]) for c in bad)}], X3_SYS, think=512, models=ML)
            d2 = {re.sub(r"^(?:#+\s*)?CARD\s+", "", str(k).strip(), flags=re.I): x for k, x in d2.items()} if isinstance(d2, dict) else {}
            for c in bad:
                r2 = x3_check(c, d2.get(c["id"]))
                if r2[0] is not None: R[c["id"]] = r2; W["retry"] = W.get("retry", 0) + 1
                else: W["fail"] = W.get("fail", 0) + 1
        for c in b:
            res = R[c["id"]][0]
            if res is None: total["fail"] += 1; continue
            out[c["id"]] = {**res, "h": c["h"], "g": X3V, "m": m}; dirty.add(x3_shard(c["id"])); total["new"] += 1
        log(f"  batch {bn}: cards={len(b)} resent={len(bad)} ok={sum(R[c['id']][0] is not None for c in b)}")
        save(True); changed = True
    W["ready"] = len(out); W["cards"] = len(C)
    return out, changed, stop
ZB = {}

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
            or (cur.get(it["id"]) or {}).get("g", 1) < GV)]   # 🔒 الشرح القديم (قبل قاعدة المصطلحات، أو بالعراقي قبل 30/12) = ترقية — المحطات والخانة هم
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
                out[it["id"]] = {"t": t, "h": it["h"], "m": m, "g": GV, **({"r": 1} if okr else {})}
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

def run(db, G, only=None, force=False, budget=BUDGET, now=time.time, log=print, bank=True, alt=True, dry=False, show=None, fix=None):
    t0, total = now(), {"items": 0, "new": 0, "kept": 0, "fail": 0, "rev_fix": 0, "lite": 0, "doubt": 0}
    STATS.clear()
    v = int(now() * 1000); changed = False
    vers = {}   # رقم نسخة كل مجموعة ← config/public.eliq: التلفون يعيد قراءة بس المجموعة اللي تغيّرت (مو كلشي كل ليلة)
    # المجموعات: 1) خانات الامتحان العملي (أقرب امتحان) — المحاكيات الفعّالة من «مادة الامتحان» · 2) 📝 كل حزمة ببنك الأسئلة + أوراق الامتحانات السابقة (شرح كل خيار)
    scopes = (db.document("site/examScope").get().to_dict() or {}).get("scopes") or {}
    sids = sorted({str(x.get("spot")) for x in scopes.values() if isinstance(x, dict) and x.get("spot")} | set(x for x in (only or []) if not x.startswith(("qb.", "px.", "alt.", "tr.", "zb.", "x3."))))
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
    pxs = {str(x.get("px")) for x in scopes.values() if isinstance(x, dict) and x.get("px")} | {re.sub(r"^(?:(?:tr|zb|x3)\.)?px\.", "", x) for x in (only or []) if re.match(r"(?:(?:tr|zb|x3)\.)?px\.", x)}
    dirs = {d for d in (os.listdir(dd) if os.path.isdir(dd) else []) if os.path.isdir(os.path.join(dd, d))}
    for pid in sorted(pxs) + sorted(dirs - pxs):
        if not re.fullmatch(r"[a-z0-9]{2,12}", pid) or (only and not {"px." + pid, "tr.px." + pid, "zb.px." + pid, "x3.px." + pid} & set(only)): continue
        doc = db.document(f"qbank/_px_{pid}").get().to_dict() or {}
        its = px_items(doc) if doc and (not only or "px." + pid in only) else []
        if its:
            groups.append(("px." + pid, its, "spot"))
            if pid not in pxs: STALE.add("px." + pid)
        if doc and pid in pxs and pid in ZB_ON and doc.get("kind") == "mcq" and (not only or "zb.px." + pid in only): groups.append(("zb.px." + pid, doc, "zb"))
        if doc and pid in pxs and pid in X3_ON and (not only or "x3.px." + pid in only): groups.append(("x3.px." + pid, doc, "x3"))   # 🧒×3 ثلاث شروحات جاهزة (أصغر تجربة)   # 🧈 الزبدة (المادة النظرية — أصغر تجربة)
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
            for gid, its, mode in (groups if phase == "new" else sorted(groups, key=lambda g: {"zb": 0, "tr": 1}.get(g[2], 2))):   # التدقيق 🧈 و🌐 أول ما ياخذ من النموذج الأقوى (طلبات قليلة ومرة وحدة)
                try:
                    if callable(its): its = its()
                    if not its: continue
                    if gid in STALE and phase != "new": continue
                    if mode == "zb": out, ch, stop = zb_group(db, G, gid, its, total, t0, v, force, budget, now, log, vers, phase, dry, show or (), fix)
                    elif mode == "x3": out, ch, stop = x3_group(db, G, gid, its, total, t0, v, force, budget, now, log, vers, phase, dry, show or ())
                    elif mode == "tr": out, ch, stop = tr_group(db, G, gid, its, total, t0, v, force, budget, now, log, vers, phase, dry)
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

def open_fix(E, sa):   # 🔎 تصليحات «الزبدة» بعد المراجعة: مختومة بنفس مفتاح qimport (المستودع عام) — tools/exam/seal.py نفس الختم
    from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey, X25519PublicKey
    from cryptography.hazmat.primitives.kdf.hkdf import HKDF
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    i, D64 = json.loads(sa), base64.b64decode
    priv = X25519PrivateKey.from_private_bytes(hashlib.sha256(("mucom50-qimport-v1:" + i["private_key_id"] + i["private_key"]).encode()).digest())
    key = HKDF(algorithm=hashes.SHA256(), length=32, salt=None, info=b"mucom50-qimport").derive(priv.exchange(X25519PublicKey.from_public_bytes(D64(E["epk"]))))
    return json.loads(AESGCM(key).decrypt(D64(E["n"]), D64(E["c"]), b"mucom50-qimport"))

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
    if req.get("until") and time.strftime("%Y-%m-%d", time.gmtime(time.time() + 3 * 3600)) >= str(req["until"]): req["only"] = []; print("only: expired — all groups")   # أولوية مؤقتة: من هاليوم كلشي يرجع لترتيبه
    fix = None
    if isinstance(req.get("fix"), dict) and req["fix"].get("c"):
        try: fix = open_fix(req["fix"], os.environ["SA"]); print("fix:", {g: len(x) for g, x in fix.items()})
        except Exception as e: print(f"fix: {type(e).__name__} — ignored")
    run(db, G, only=req.get("only") or None, force=bool(req.get("force")), dry=dry, show=req.get("show") or (), fix=fix)
