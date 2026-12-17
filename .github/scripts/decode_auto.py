#!/usr/bin/env python3
# ⚡ DECODE التلقائي (محادثة «DECODE» — .github/DECODE.md؛ قرار حسن 13/12: مستويين ⚡ تلقائي + ✓ مراجَع)
#  • يتجهّز بالليل مرة وحدة للدفعة كلها (م9) — الطالب يضغط الزر ويفتح الجاهز، ما يولّد شي.
#  • لكل ملزمة درايف بكل المواد (.github/decode/plan.json يرتّبها: الأقرب امتحاناً أول، وبعدها الباقي):
#      الصفحة الأصلية نفسها تطلع للطالب (ما ننقل نص ← ماكو غلط نقل) + شرح عراقي لكل صفحة + سؤال استرجاع
#      + ملف المراجعة والتدريب (ربط، high-yield، فخاخ، استرجاع، MCQs) — وكل MCQ ينفحص مرة ثانية ويّا صفحته.
#  • فحص ثابت (م16 «الأرقام تنأخذ من مصدرها بس»): أي رقم أو اسم دوا بالشرح لازم يكون بنص الصفحة/المحاضرة، وإلا ينشال.
#  • الناتج مشفّر بمفتاح المحتوى: __/c/dca/<id>.enc + index.enc + meta.json (أرقام نسخ بس؛ الـ id بصمة، مو ملف درايف).
#    meta.open من plan.json: لحد ما حسن يوافق على العيّنة يطلع للكادر بس. والملزمة اللي إلها نسخة ✓ مراجَعة ما تنعاد.
#  • نسخة مختومة للمراجعة (اختياري plan.review_pub): .github/decode/review/<id>.json — تنفك بس بالمفتاح الخاص عند الكاتب.
#  • السجل العام أرقام بس — ولا عنوان ولا ملف ولا نص. Gemini ياخذ نص الملزمة بس (ولا اسم ولا درجة، م3).
import os, re, sys, json, time, base64, hashlib, subprocess, tempfile, urllib.request, urllib.parse
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, ".github/scripts"))
J = lambda *p: os.path.join(ROOT, *p)
PV = 1                                    # نسخة التعليمات: تغييرها يعيد التوليد
AR = re.compile(r"[؀-ۿ]")
DRV = re.compile(r"drive\.google\.com/(?:file/d/|open\?id=|uc\?(?:.*&)?id=)([\w-]{20,})")
WEBKEY = re.search(r'apiKey:\s*"([^"]+)"', open(J("js/config.js"), encoding="utf-8").read()).group(1)   # نفس مفتاح الويب العام اللي تستعمله التلفونات
H16 = lambda s: hashlib.sha256(s.encode()).hexdigest()[:16]
AID = lambda fid: "a-" + hashlib.sha256(fid.encode()).hexdigest()[:12]

# ---------- التعليمات ----------
BASE_RULES = """RULES
1. Language: natural Baghdadi Iraqi dialect only (هسه، شلون، شنو، ليش، هواية، يعني، اكو، ماكو، هيچ، ويّا، فوك، جوّه…). No Modern Standard Arabic sentences, no English sentences.
2. Medical/scientific terms, drug names, receptors, units and numbers stay in English EXACTLY as written in the source (e.g., Na⁺/K⁺-ATPase, HFrEF, 0.5–0.9 ng/mL).
3. Accuracy is sacred: explain ONLY what the source says, plus basic, certain mechanism background needed to understand it. NEVER add facts, numbers, doses, drug names, indications, trials or guidelines that are not in the source. If the source looks wrong or contradicts itself, say so in a trap item.
4. Depth for exams: cause → effect, what to notice, and real exam traps (confusions between similar drugs/terms in the source). No filler, no motivational talk.
5. Use ← between Arabic steps. **double asterisks** may bold at most 2 key terms per item."""
PAGE_SYS = f"""You are «DECODE ⚡» inside MUCOM 50 — you write the Iraqi-Arabic explanation layer of a DECODE v4.2 booklet for 3rd-year medical students at Mustansiriyah College of Medicine, Baghdad. The student sees the ORIGINAL handout page above your text, so never retype the page — explain it.

{BASE_RULES}
6. If a page is a title/cover/contents/references page or has nothing to explain, return {{}} for it.

OUTPUT — JSON only, a key for EVERY page given: {{"<page number>": {{"blocks": [...], "recall": {{"q": "…", "a": "…"}}}}, …}}
blocks: 1–4 items, each one of:
  {{"k": "p", "t": "…"}}            plain explanation (≤ 60 words)
  {{"k": "key", "t": "…"}}          the one idea to keep (≤ 35 words)
  {{"k": "mech", "t": ["…", "…"]}}  2–5 short cause→effect steps
  {{"k": "trap", "t": "…"}}         a real exam trap from this page (≤ 35 words) — only if one exists
  {{"k": "clin", "t": "…"}}         clinical correlation stated or directly implied by the page (≤ 35 words)
recall: one active-recall question in Iraqi Arabic with a short answer (terms in English) — content pages only.
Max ~140 words per page in total."""
REV_SYS = f"""You are «DECODE ⚡» inside MUCOM 50. Write the Practice & Review file of a DECODE v4.2 booklet for the WHOLE lecture below (3rd-year medical students, Baghdad). Integrate ideas across pages — don't summarize page by page.

{BASE_RULES}

OUTPUT — JSON only:
{{"integ": "3–5 Iraqi sentences linking the lecture's main ideas (≤ 110 words)",
 "hy": ["8–12 high-yield points (Iraqi + English terms, each ≤ 30 words, ending with (ص N))"],
 "trap": ["4–8 exam traps, each ≤ 30 words"],
 "recall": [{{"q": "…", "a": "…"}}],   (6–10 items)
 "mcq": [{{"q": "English exam-style stem", "o": ["…", "…", "…", "…"], "a": <index of the correct option>, "x": "Iraqi explanation of why (≤ 45 words)", "p": <page number that proves the answer>}}]}}   (10–15 items)
MCQ rules: exactly 4 options, exactly one correct; the answer must be explicitly supported by the cited page; distractors plausible and from the same lecture when possible; no «all/none of the above»."""
VER_SYS = """You check exam MCQs against the exact page text each one cites. For each item: ok=true only if the keyed option is explicitly supported by that page text and no other option is also correct. If the key is wrong but exactly one other option is clearly correct by the page, return ok=true with that index in "a". Otherwise ok=false.
OUTPUT — JSON only: {"items": [{"i": <index>, "ok": true|false, "a": <index>}]}"""

# ---------- الفحص الثابت ----------
NUM = re.compile(r"(?<![\w.⁰-⁹])(\d+(?:[.,]\d+)?)(?![\w⁰-⁹])")
PREF = re.compile(r"ص\s*\d+")                       # (ص 12) = رقم صفحة، مو معلومة
DRUG = re.compile(r"\b[A-Za-z][a-z]{2,}(?:pril|prilat|sartan|olol|ilol|alol|gliflozin|ciguat|dipine|azine|statin|mycin|micin|cillin|cycline|floxacin|azole|tidine|prazole|ciclovir|vir|mab|nib|parin|xaban|gatran|semide|thiazide|tiazide|lukast|terol|sone|olone|caine|azepam|zolam|oxetine|pramine|triptyline|setron|grel|dronate|zosin|amide|tropine|stigmine|curium|curonium|platin|rubicin|trexate|afil|oxin|oxine|amine|idine)\b")
def nums(s): return {n.replace(",", "") for n in NUM.findall(PREF.sub(" ", s))}
def ok_text(s, src_nums, low_src):
    if not isinstance(s, str) or not s.strip(): return False
    if any(n not in src_nums for n in nums(s)): return False
    return all(d.lower() in low_src for d in DRUG.findall(s))
def arabic(s, need=0.3):
    t = re.sub(r"[^A-Za-z؀-ۿ]", "", str(s or ""))
    return bool(t) and len(AR.findall(t)) / len(t) >= need

def page_blocks(raw, src):
    """ردّ النموذج لصفحة ← قطع DECODE (p/key/mech/trap/clin) بعد الفحص؛ يرجّع (القطع، الاسترجاع، المنشال)"""
    sn, low = nums(src), src.lower()
    out, drop = [], 0
    for b in (raw or {}).get("blocks") or []:
        k, t = (b or {}).get("k"), (b or {}).get("t")
        if k == "mech":
            steps = [x for x in (t if isinstance(t, list) else []) if isinstance(x, str) and x.strip()][:5]
            if len(steps) >= 2 and all(ok_text(x, sn, low) for x in steps) and arabic(" ".join(steps), 0.25): out.append({"mech": steps})
            else: drop += 1
        elif k in ("p", "key", "trap", "clin") and isinstance(t, str):
            if ok_text(t, sn, low) and arabic(t): out.append({k: t.strip()})
            else: drop += 1
        else: drop += 1
    rc = (raw or {}).get("recall") or {}
    rec = {"q": rc["q"].strip(), "a": rc["a"].strip()} if isinstance(rc.get("q"), str) and isinstance(rc.get("a"), str) and ok_text(rc["q"] + " " + rc["a"], sn, low) and arabic(rc["q"]) else None
    return out[:4], rec, drop

def review_sections(raw, pages_txt, ver):
    """ملف المراجعة: كل عنصر ينفحص ويّا نص المحاضرة كلها، والـ MCQ ويّا صفحتها + فحص النموذج (ver)"""
    allt = "\n".join(pages_txt); an, low = nums(allt), allt.lower(); drop = 0
    def keep(xs, f):
        nonlocal drop
        o = [x for x in xs if f(x)]; drop += len(xs) - len(o); return o
    raw = raw or {}
    secs = []
    integ = raw.get("integ")
    if isinstance(integ, str) and ok_text(integ, an, low) and arabic(integ): secs.append({"t": "integ", "title": "Concept Integration — ربط المحاضرة", "blocks": [{"p": integ.strip()}]})
    hy = keep([x for x in raw.get("hy") or [] if isinstance(x, str)], lambda x: ok_text(x, an, low) and arabic(x, 0.25))
    if hy: secs.append({"t": "hy", "title": "High-Yield Points", "items": hy[:12]})
    tr = keep([x for x in raw.get("trap") or [] if isinstance(x, str)], lambda x: ok_text(x, an, low) and arabic(x, 0.25))
    if tr: secs.append({"t": "trap", "title": "Exam Traps — فخاخ الامتحان", "items": tr[:8]})
    rc = keep([x for x in raw.get("recall") or [] if isinstance(x, dict) and isinstance(x.get("q"), str) and isinstance(x.get("a"), str)],
              lambda x: ok_text(x["q"] + " " + x["a"], an, low) and arabic(x["q"]))
    if rc: secs.append({"t": "recall", "title": "Active Recall — اختبر نفسك", "items": [{"q": x["q"].strip(), "a": x["a"].strip()} for x in rc[:10]]})
    mq = []
    for i, q in enumerate(raw.get("mcq") or []):
        try:
            o, a, p = [str(x) for x in q["o"]], int(q["a"]), int(q["p"])
            if len(o) != 4 or not 0 <= a < 4 or not 1 <= p <= len(pages_txt) or not isinstance(q.get("q"), str): raise ValueError
            pt = pages_txt[p - 1]; pn, pl = nums(pt), pt.lower()
            v = ver.get(i)
            if v is None or not v.get("ok"): raise ValueError
            if isinstance(v.get("a"), int) and 0 <= v["a"] < 4: a = v["a"]
            if not ok_text(" ".join([q["q"]] + o), pn | an, low) or not ok_text(str(q.get("x") or ""), an, low) or not arabic(q.get("x"), 0.25): raise ValueError
            mq.append({"q": q["q"].strip(), "o": o, "a": a, "x": str(q["x"]).strip(), "p": p})
        except Exception: drop += 1
    if mq: secs.append({"t": "mcq", "title": "Question Bank — بنك الأسئلة", "items": mq[:15]})
    return secs, drop

# ---------- التشفير ----------
def seal(aes, obj):
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    iv = os.urandom(12)
    return base64.b64encode(iv + aes.encrypt(iv, json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode(), None)).decode()
def unseal(aes, path):
    b = base64.b64decode(open(path).read().strip()); return json.loads(aes.decrypt(b[:12], b[12:], None))
def seal_for(pub_b64, obj):   # نسخة المراجعة: X25519 (نفس فكرة qimport، بالعكس) — تنفك بس بالمفتاح الخاص عند الكاتب
    from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey, X25519PublicKey
    from cryptography.hazmat.primitives.kdf.hkdf import HKDF
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    e = X25519PrivateKey.generate(); sh = e.exchange(X25519PublicKey.from_public_bytes(base64.b64decode(pub_b64)))
    k = HKDF(algorithm=hashes.SHA256(), length=32, salt=None, info=b"mucom50-decode-review").derive(sh)
    n = os.urandom(12); c = AESGCM(k).encrypt(n, json.dumps(obj, ensure_ascii=False).encode(), b"mucom50-decode-review")
    epk = e.public_key().public_bytes(serialization.Encoding.Raw, serialization.PublicFormat.Raw)
    return {"epk": base64.b64encode(epk).decode(), "n": base64.b64encode(n).decode(), "c": base64.b64encode(c).decode()}

# ---------- الملزمة ----------
# التنزيل (تصليح 17/12): المفتاح العام مقيّد بموقع المنصة، فمن GitHub (بلا عنوان موقع) رجع 403 كل ليلة من 13/12 — ولا ملزمة تجهّزت.
# هسه طريقين: حساب الخدمة نفسه (SA) بصلاحية قراءة درايف بس، وإذا ما وصل للملف ← نفس طلب التلفون (المفتاح العام من صفحة المنصة، مثل inkpdf.js).
# الطريق اللي يشتغل يصير أول لباقي التشغيلة. السجل: رمز Google وسببه بس (مثل 403:forbidden) — ولا ملف ولا رسالة.
DRIVE, SITE = "https://www.googleapis.com/drive/v3/files/", "https://mucom50.github.io/"
CODES, OKW, WAYS, _TOK = {}, {}, ["sa", "key"], {"t": "", "exp": 0.0}
def _why(e):
    code, r = str(getattr(e, "code", "") or type(e).__name__), ""
    try:
        j = json.loads(e.read().decode("utf-8", "replace")).get("error") or {}
        r = next((d.get("reason") for d in j.get("details") or [] if isinstance(d, dict) and d.get("reason")), "") or \
            next((x.get("reason") for x in j.get("errors") or [] if isinstance(x, dict) and x.get("reason")), "") or j.get("status") or ""
    except Exception: pass
    r = re.sub(r"[^A-Za-z_]", "", str(r))[:40]
    return f"{code}:{r}" if r else code
def _sa_token():
    if _TOK["t"] and time.time() < _TOK["exp"] - 120: return _TOK["t"]
    if not _TOK["t"] and time.time() < _TOK["exp"]: return ""          # فشل قبل شوية: لا نعيده لكل ملزمة
    try:
        from google.oauth2 import service_account
        from google.auth.transport.requests import Request
        c = service_account.Credentials.from_service_account_info(json.loads(os.environ["SA"]), scopes=["https://www.googleapis.com/auth/drive.readonly"])
        c.refresh(Request())
        _TOK.update(t=c.token, exp=c.expiry.replace(tzinfo=timezone.utc).timestamp() if c.expiry else time.time() + 3000)
    except Exception as e:
        k = "sa:" + type(e).__name__; CODES[k] = CODES.get(k, 0) + 1; _TOK.update(t="", exp=time.time() + 600)
    return _TOK["t"]
def drive_get(fid, qs, timeout):
    q, last = urllib.parse.quote(fid), None
    for w in list(WAYS):
        if w == "sa":
            t = _sa_token()
            if not t: continue
            req = urllib.request.Request(f"{DRIVE}{q}?{qs}", headers={"Authorization": "Bearer " + t})
        else:
            req = urllib.request.Request(f"{DRIVE}{q}?{qs}&key={WEBKEY}", headers={"Referer": SITE})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r: b = r.read()
            if WAYS[0] != w: WAYS.remove(w); WAYS.insert(0, w)
            OKW[w] = OKW.get(w, 0) + 1
            return b
        except Exception as e:
            last = e; k = f"{w}:{_why(e)}"; CODES[k] = CODES.get(k, 0) + 1
    raise last or RuntimeError("no-way")
def drive_bytes(fid): return drive_get(fid, "alt=media", 120)
def drive_md5(fid):
    try:
        j = json.loads(drive_get(fid, "fields=md5Checksum,modifiedTime", 30)); return j.get("md5Checksum") or j.get("modifiedTime") or ""
    except Exception: return ""
def page_texts(pdf_bytes):
    with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as f: f.write(pdf_bytes); p = f.name
    try:
        r = subprocess.run(["node", J(".github/scripts/pdftext.mjs"), ROOT, p], capture_output=True, text=True, timeout=180)
        d = json.loads(r.stdout); return [re.sub(r"[ \t]+", " ", t).strip() for t in d["text"]]
    finally: os.unlink(p)
def chunks(texts, max_pages=6, max_chars=6500):
    cur, size = [], 0
    for i, t in enumerate(texts, 1):
        if cur and (len(cur) >= max_pages or size + len(t) > max_chars): yield cur; cur, size = [], 0
        cur.append(i); size += len(t)
    if cur: yield cur
def first_line(t): return next((l.strip() for l in t.split("\n") if len(l.strip()) > 3), "")[:70]

def build(G, lec, subj, fid, pdf, models):
    texts = page_texts(pdf); n = len(texts)
    if n == 0 or sum(len(t) for t in texts) / n < 40: return None, {"why": "scan"}   # ملزمة صور (ما بيها نص) — ما نخمّن
    stats = {"calls": 0, "drop": 0, "pages": 0}
    out = {}
    for ch in chunks(texts):
        body = f"Lecture: {lec.get('title', '')} · Subject: {subj}\nPages {ch[0]}–{ch[-1]} of {n}. Explain ONLY what is written on each page.\n\n" + \
               "\n\n".join(f"### PAGE {i}\n{texts[i - 1][:3500]}" for i in ch)
        r, m = G.call([{"text": body}], PAGE_SYS, think=1024, models=models); stats["calls"] += 1
        if r is None: return None, {"why": "quota", **stats}
        for i in ch:
            raw = r.get(str(i)) if isinstance(r, dict) else None
            blocks, rec, d = page_blocks(raw, texts[i - 1]); stats["drop"] += d
            out[i] = (blocks, rec)
            if blocks: stats["pages"] += 1
    allt = "\n\n".join(f"### PAGE {i}\n{t[:2500]}" for i, t in enumerate(texts, 1))[:60000]
    rv, m2 = G.call([{"text": f"Lecture: {lec.get('title', '')} · Subject: {subj} · {n} pages\n\n{allt}"}], REV_SYS, think=2048, models=models); stats["calls"] += 1
    if rv is None: return None, {"why": "quota", **stats}
    ver = {}
    mcq = [q for q in (rv.get("mcq") or []) if isinstance(q, dict)]
    rv["mcq"] = mcq
    if mcq:
        items = []
        for i, q in enumerate(mcq):
            try: p = int(q.get("p")); pt = texts[p - 1] if 1 <= p <= n else ""
            except Exception: pt = ""
            items.append(f"### ITEM {i}\nPAGE TEXT:\n{pt[:3000]}\nQ: {q.get('q')}\nOPTIONS: " + " | ".join(f"{k}: {o}" for k, o in enumerate(q.get("o") or [])) + f"\nKEY: {q.get('a')}")
        vr, _ = G.call([{"text": "\n\n".join(items)}], VER_SYS, think=1024, models=models); stats["calls"] += 1
        for it in (vr or {}).get("items") or []:
            try: ver[int(it["i"])] = it
            except Exception: pass
    secs, d = review_sections(rv, texts, ver); stats["drop"] += d
    pages = []
    for i, t in enumerate(texts, 1):
        blocks, rec = out.get(i, ([], None))
        pg = {"p": i, "orig": True, "t": first_line(t) or f"Page {i}", "tx": t[:2400], "ar": blocks}
        if rec: pg["recall"] = rec
        pages.append(pg)
    pkg = {"v": 1, "id": AID(fid), "tier": "auto", "subj": subj, "title": lec.get("title") or "Lecture", "lec": lec.get("id", ""),
           "src": {"fid": fid, "pages": n, "sha": hashlib.sha256(pdf).hexdigest()}, "stage": "auto",
           "gen": {"at": int(time.time() * 1000), "m": m or m2, "pv": PV}, "lecture": pages, "review": {"sections": secs}}
    return pkg, stats

# ---------- التشغيلة ----------
def targets(aes, plan):
    """كل محاضرة إلها ملزمة درايف بكل المواد — المادة اللي امتحانها أقرب أول (plan.subjects)، وبعدها أي مادة باقية (plan.rest)،
    وبكل مادة بترتيب المحاضرات. plan.skip_subj = مواد ما يناسبها DECODE (مثلاً مصدرها عربي مو إنگليزي)."""
    subs = unseal(aes, J("__/c/subs.enc")) if os.path.exists(J("__/c/subs.enc")) else []
    low = lambda s: str(s.get("name", "")).lower() + " " + str(s.get("id", "")).lower()
    skip = [str(x).lower() for x in plan.get("skip_subj") or []]
    subs = [s for s in subs if not any(k in low(s) for k in skip)]
    order, seen = [], set()
    for rule in sorted(plan.get("subjects") or [], key=lambda r: r.get("exam") or "9999"):
        ms = rule.get("match"); ms = [ms] if isinstance(ms, str) else (ms or [])
        nots = [str(x).lower() for x in rule.get("not") or []]
        for s in subs:
            if s["id"] in seen: continue
            if any(str(m).lower() in low(s) for m in ms) and not any(n in low(s) for n in nots): order.append(s); seen.add(s["id"])
    if plan.get("rest", True): order += sorted([s for s in subs if s["id"] not in seen], key=lambda s: str(s.get("name", "")))
    out = []
    for s in order:
        f = J("__/c/lec", re.sub(r"[^A-Za-z0-9_-]", "_", s["id"]) + ".enc")
        if not os.path.exists(f): continue
        L = unseal(aes, f)
        L.sort(key=lambda l: (str(l.get("kind", "")) != "lecture", float(l.get("number") or 999) if str(l.get("number") or "").replace(".", "", 1).isdigit() else 999, str(l.get("date") or "")))
        for l in L:
            fids = [m.group(1) for x in (l.get("links") or []) for m in [DRV.search(str((x or {}).get("url", "")))] if m]
            if fids: out.append((s.get("name") or s["id"], l, fids[0]))
    return out

def main():
    plan = json.load(open(J(".github/decode/plan.json"), encoding="utf-8"))
    import firebase_admin
    from firebase_admin import credentials, firestore
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    import aiprep as AP
    firebase_admin.initialize_app(credentials.Certificate(json.loads(os.environ["SA"]))); db = firestore.client()
    kd = db.document("config/ckey").get().to_dict() or {}
    if not kd.get("k"): print("ماكو مفتاح محتوى بعد — ننتظر"); return
    aes, kat = AESGCM(base64.b64decode(kd["k"])), str(kd.get("at"))
    ai = db.document("config/ai").get().to_dict() or {}
    if not ai.get("key") or ai.get("enabled") is False: print("الذكاء الاصطناعي مطفّي أو ماكو مفتاح — ما سوّيت شي"); return
    models = plan.get("models") or ["gemini-3.6-flash"]
    G = AP.Gem(ai["key"], models)
    out_dir = J("__/c/dca"); os.makedirs(out_dir, exist_ok=True)
    try: old = json.load(open(J("__/c/dca/meta.json")))
    except Exception: old = {}
    idx = unseal(aes, J("__/c/dca/index.enc")) if old.get("index") and os.path.exists(J("__/c/dca/index.enc")) else []
    state = unseal(aes, J("__/c/dca/state.enc")) if os.path.exists(J("__/c/dca/state.enc")) else {}
    reviewed = set()
    if os.path.exists(J("__/c/dc/index.enc")):
        try: reviewed = {x.get("fid") for x in unseal(aes, J("__/c/dc/index.enc")) if x.get("fid")}
        except Exception: pass
    skip = set(plan.get("skip_h") or [])
    by_fid = {x["fid"]: x for x in idx}
    t0, budget, done, st = time.time(), float(plan.get("budget_min") or 40) * 60, 0, {"new": 0, "same": 0, "skip": 0, "scan": 0, "quota": 0, "err": 0, "drop": 0, "calls": 0}
    T = targets(aes, plan)
    per_run = int(plan.get("per_run") or 2)
    if os.environ.get("GITHUB_EVENT_NAME") == "push": per_run = min(per_run, 2)   # الـ push = تجربة صغيرة؛ الدفعة الكاملة بالليل (حصة aiprep ما تنمس)
    fails, blocked = 0, False
    for subj, lec, fid in T:
        if done >= per_run or time.time() - t0 > budget: break
        if H16(fid) in skip or fid in reviewed: st["skip"] += 1; continue
        md5 = drive_md5(fid); cur = by_fid.get(fid)
        if cur and cur.get("md5") == md5 and cur.get("pv") == PV: st["same"] += 1; continue
        if (state.get(H16(fid)) or {}).get("md5") == md5 and md5: st["scan"] += 1; continue   # ملزمة صور انفحصت قبل
        try: pdf = drive_bytes(fid); fails = 0
        except Exception:
            st["err"] += 1; fails += 1
            if fails >= 3: blocked = True; break                        # التنزيل مقطوع: لا نكمّل على الفاضي
            continue
        try: pkg, s = build(G, lec, subj, fid, pdf, models)
        except Exception as e:
            fr = [f for f in __import__("traceback").extract_tb(e.__traceback__) if f.filename.endswith((".py", ".mjs"))][-1:]
            print("خطأ بملزمة:", type(e).__name__, *(f"{os.path.basename(f.filename)}:{f.lineno}" for f in fr), flush=True); st["err"] += 1; continue
        st["calls"] += s.get("calls", 0); st["drop"] += s.get("drop", 0)
        if pkg is None:
            if s.get("why") == "scan": state[H16(fid)] = {"md5": md5, "why": "scan"}; st["scan"] += 1; continue
            st["quota"] += 1; break                                     # خلصت حصة الليلة: نكمل باچر
        open(J("__/c/dca", pkg["id"] + ".enc"), "w").write(seal(aes, pkg))
        if plan.get("review_pub"):
            os.makedirs(J(".github/decode/review"), exist_ok=True)
            json.dump(seal_for(plan["review_pub"], pkg), open(J(".github/decode/review", pkg["id"] + ".json"), "w"))
        ver = hashlib.sha256((json.dumps(pkg, ensure_ascii=False, sort_keys=True) + kat).encode()).hexdigest()[:12]
        by_fid[fid] = {"id": pkg["id"], "lec": lec.get("id", ""), "fid": fid, "subj": subj, "title": pkg["title"], "pages": len(pkg["lecture"]), "ver": ver, "md5": md5, "pv": PV}
        done += 1; st["new"] += 1
        print(f"✓ ملزمة {done}: {len(pkg['lecture'])} صفحة · {s.get('pages', 0)} بيها شرح · طلبات {s.get('calls', 0)} · منشال {s.get('drop', 0)}", flush=True)
    # الملزمة اللي صار إلها نسخة مراجَعة: تنشال من التلقائية
    for fid in [f for f in by_fid if f in reviewed]:
        x = by_fid.pop(fid); p = J("__/c/dca", x["id"] + ".enc")
        if os.path.exists(p): os.remove(p)
    index = sorted(by_fid.values(), key=lambda x: x["id"])
    iver = hashlib.sha256((json.dumps(index, ensure_ascii=False, sort_keys=True) + kat).encode()).hexdigest()[:12] if index else ""
    if index: open(J("__/c/dca/index.enc"), "w").write(seal(aes, index))
    if state: open(J("__/c/dca/state.enc"), "w").write(seal(aes, state))
    meta = {"v": 1, "kat": kat, "index": iver, "items": {x["id"]: x["ver"] for x in index}, "open": bool(plan.get("open"))}
    if {k: old.get(k) for k in meta} != meta:
        meta["at"] = int(datetime.now(timezone.utc).timestamp() * 1000)
        json.dump(meta, open(J("__/c/dca/meta.json"), "w"), separators=(",", ":"))
    print(f"DECODE ⚡: محاضرات بالخطة {len(T)} · جديدة {st['new']} · ما تغيّرت {st['same']} · مستثناة/مراجَعة {st['skip']} · صور بلا نص {st['scan']} · "
          f"وقفت للحصة {st['quota']} · أخطاء {st['err']} · قطع انشالت بالفحص {st['drop']} · طلبات {st['calls']} · منشورة {len(index)} · مفتوحة للطلاب {meta['open']}")
    if OKW: print("التنزيل اشتغل بـ:", " ".join(f"{k}×{v}" for k, v in sorted(OKW.items())))
    if CODES: print("طلبات درايف فشلت — الرموز بس:", " ".join(f"{k}×{v}" for k, v in sorted(CODES.items())))
    if st["quota"]: print("الحصة:", json.dumps(getattr(G, "stats", {}), ensure_ascii=False, default=str)[:300])   # day = حد اليوم، r429 = ضغط بالدقيقة
    if blocked and not st["new"]:   # 13–17/12 فشل 4 ليالي والتشغيلة خضرا — هسه تحمرّ حتى ينشاف
        print("::error title=DECODE ⚡::تنزيل الملازم من درايف مقطوع — ولا ملزمة تجهّزت (الرموز فوك)"); sys.exit(1)

if __name__ == "__main__":
    main()
