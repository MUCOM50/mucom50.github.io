# 📥 إضافة أسئلة لبنك الأسئلة من ملف مشفّر (.github/import/qbank.enc) — المحتوى ما ينكشف بالمستودع العام
#   pub    : يطبع المفتاح العام (X25519) المشتق من FIREBASE_SA — المطوّر يشفّر بيه الملف (التشفير بس، الفك هنا بس)
#   import : يفك الملف ويضيف الأسئلة لحزم البنك (اللي موجودة ما تتكرر) + يحدّث الفهرس ونسخة المحتوى الثابت
#   السجل العام: أعداد بس (ولا سؤال ولا جواب)
import os, sys, json, base64, hashlib, unicodedata
from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey, X25519PublicKey
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

info = json.loads(os.environ["SA"])
priv = X25519PrivateKey.from_private_bytes(hashlib.sha256(("mucom50-qimport-v1:" + info["private_key_id"] + info["private_key"]).encode()).digest())
pub = base64.b64encode(priv.public_key().public_bytes(serialization.Encoding.Raw, serialization.PublicFormat.Raw)).decode()
cmd = sys.argv[1] if len(sys.argv) > 1 else "pub"
print("import public key:", pub)
if cmd == "pub":   # بدون ملف: ملخّص أعداد البنك (أعداد بس) حتى نتأكد من الاستيراد
    import firebase_admin
    from firebase_admin import credentials, firestore
    firebase_admin.initialize_app(credentials.Certificate(info)); db = firestore.client()
    nm = {d.id: (d.to_dict() or {}).get("name") for d in db.collection("subjects").stream() if str((d.to_dict() or {}).get("stage")) == "3"}
    S = (db.document("qbank/_index").get().to_dict() or {}).get("subjects") or {}
    for sid, x in S.items():
        if sid not in nm: continue
        k = {}
        for b in ((x or {}).get("b") or {}).values(): k[b.get("kind")] = k.get(b.get("kind"), 0) + int(b.get("n") or 0)
        print(f"{nm[sid]}: " + " · ".join(f"{a} {n}" for a, n in sorted(k.items())))
    sys.exit(0)

def sec_id(s):   # نفس bundleId بـ js/qbank.js: أي تسلسل مو حرف/رقم ← "_"
    s, out, run = str(s or "عام"), [], False
    for ch in s:
        if unicodedata.category(ch)[0] in "LN": out.append(ch); run = False
        elif not run: out.append("_"); run = True
    return "".join(out)[:60]

path = os.path.join(os.environ.get("GITHUB_WORKSPACE", "."), ".github/import/qbank.enc")
if not os.path.exists(path): print("ماكو ملف استيراد"); sys.exit(0)
E = json.load(open(path))
shared = priv.exchange(X25519PublicKey.from_public_bytes(base64.b64decode(E["epk"])))
key = HKDF(algorithm=hashes.SHA256(), length=32, salt=None, info=b"mucom50-qimport").derive(shared)
P = json.loads(AESGCM(key).decrypt(base64.b64decode(E["n"]), base64.b64decode(E["c"]), b"mucom50-qimport"))

import firebase_admin
from datetime import datetime, timezone
from firebase_admin import credentials, firestore
firebase_admin.initialize_app(credentials.Certificate(info)); db = firestore.client()
subs = {(d.to_dict() or {}).get("name"): d.id for d in db.collection("subjects").stream() if str((d.to_dict() or {}).get("stage")) == "3"}
idx_ref = db.document("qbank/_index"); idx = idx_ref.get().to_dict() or {"subjects": {}}
S = idx.setdefault("subjects", {})
v = int(datetime.now(timezone.utc).timestamp() * 1000); qv, total = {}, {}
for b in P.get("bundles") or []:
    sid = subs.get(b["subject"])
    if not sid: print("مادة ما موجودة:", b["subject"]); continue
    bid = f"{sid}__{b['kind']}__{sec_id(b['section'])}"
    ref = db.document(f"qbank/{bid}"); cur = ref.get().to_dict() or {}
    qs = list(cur.get("qs") or []); have = {q.get("id") for q in qs}
    new = [q for q in b["qs"] if q["id"] not in have]
    if not new: print(f"{b['subject']} / {b['kind']} / حزمة: ماكو جديد"); continue
    qs += new
    if len(json.dumps(qs, ensure_ascii=False)) > 900000: print("حزمة كبيرة جداً — انتجاوزت", bid[:12]); continue
    ref.set({"subject": sid, "kind": b["kind"], "section": b["section"], "qs": qs, "updatedAt": firestore.SERVER_TIMESTAMP})
    S.setdefault(sid, {}).setdefault("b", {})[bid] = {"kind": b["kind"], "section": b["section"], "n": len(qs)}
    qv[bid] = v; total[b["subject"]] = total.get(b["subject"], 0) + len(new)
if qv:
    idx_ref.set({"subjects": S, "updatedAt": firestore.SERVER_TIMESTAMP}, merge=True)
    db.document("config/public").set({"qVer": v, "qv": qv}, merge=True)
    db.collection("audit").add({"actor": "system", "actorName": "📥 استيراد الأسئلة", "action": "qbank_save", "target": "import",
                                "detail": "أسئلة من الملازم: " + "، ".join(f"{k} {n}" for k, n in total.items()), "at": firestore.SERVER_TIMESTAMP})
print("انضاف:", json.dumps(total, ensure_ascii=False), "| حزم:", len(qv))
# 🎄 أسئلة أبواب الأعياد (عامة: علوم، ثقافة، ألغاز — مو من الملازم): qbank/_xmas
#   يقراها الطالب المقبول (canRead)، وما يكدر يكتب بيها (معرّف يبدي بـ «_»). ما تدخل الفهرس ولا النسخة الثابتة ولا الجزيرة.
#   config/public.xv = رقم نسختها: التلفون يحتفظ بيها لحد ما يتغيّر
X = P.get("xmas")
if X:
    qs = X.get("qs") or []
    okq = lambda q: isinstance(q, dict) and set(q) <= {"id", "d", "q", "o", "a", "x", "lecTitle"} and isinstance(q.get("o"), list) and len(q["o"]) == 4 \
        and all(isinstance(o, str) and 0 < len(o) <= 300 for o in q["o"]) and isinstance(q.get("a"), int) and 0 <= q["a"] < 4 \
        and isinstance(q.get("d"), int) and 1 <= q["d"] <= 25 and isinstance(q.get("q"), str) and 4 < len(q["q"]) <= 600
    if not qs or not all(okq(q) for q in qs) or len({q["id"] for q in qs}) != len(qs): print("🎄 ملف أسئلة الأعياد مو سليم — ما انكتب شي")
    else:
        db.document("qbank/_xmas").set({"qs": qs, "v": v, "updatedAt": firestore.SERVER_TIMESTAMP})
        db.document("config/public").set({"xv": v}, merge=True)
        db.collection("audit").add({"actor": "system", "actorName": "📥 استيراد الأسئلة", "action": "xmas_qs", "target": "import",
                                    "detail": f"أسئلة أبواب الأعياد: {len(qs)} سؤال", "at": firestore.SERVER_TIMESTAMP})
        print("🎄 أسئلة الأعياد:", len(qs), "سؤال ·", len({q["d"] for q in qs}), "باب")
# 📚 المواد (طلب حسن 2026-12-08): مادة ناقصة تنضاف بالاسم (ما تتكرر) بعد مادة معيّنة، أو تنويه لمادة.
#   الترتيب يتعاد 0..n لكل مواد المرحلة بنفس ترتيبها الحالي (مثل «ترتيب» بالإدارة)، وcontentVer يرتفع حتى التلفونات والنسخة الثابتة تحدّث
SJ = P.get("subjects") or []
if SJ:
    nn = lambda s: " ".join(str(s or "").lower().split())
    allS = [[d.id, d.to_dict() or {}] for d in db.collection("subjects").stream()]
    did = []
    for op in SJ:
        st = int(op.get("stage") or 3)
        same = sorted([x for x in allS if str(x[1].get("stage")) == str(st)],
                      key=lambda x: (x[1].get("order") if isinstance(x[1].get("order"), (int, float)) else 99, str(x[1].get("name") or "")))
        hit = next((x for x in same if nn(x[1].get("name")) == nn(op.get("name"))), None)
        if op.get("op") == "add":
            name = str(op.get("name") or "").strip()
            if not (0 < len(name) <= 60): print("📚 اسم مادة مو صالح"); continue
            if hit: print("📚 موجودة أصلاً:", name); continue
            at = next((k + 1 for k, x in enumerate(same) if nn(x[1].get("name")) == nn(op.get("after"))), len(same))
            ref = db.collection("subjects").document()
            new = [ref.id, {"name": name, "stage": st}]
            seq = same[:at] + [new] + same[at:]
            b = db.batch()
            for k, x in enumerate(seq):
                if x is new: b.set(ref, {"name": name, "stage": st, "order": k, "createdAt": firestore.SERVER_TIMESTAMP})
                elif x[1].get("order") != k: b.update(db.document(f"subjects/{x[0]}"), {"order": k})
                x[1]["order"] = k
            b.commit(); allS.append(new)
            did.append(f"انضافت {name} (المرحلة {st}، بعد {op.get('after') or 'الأخيرة'})")
            db.collection("audit").add({"actor": "system", "actorName": "📥 استيراد", "action": "subject_create", "target": ref.id, "detail": f"{name} · {st}", "at": firestore.SERVER_TIMESTAMP})
        elif op.get("op") == "note":
            if not hit: print("📚 ما لگيت المادة:", op.get("name")); continue
            note = str(op.get("note") or "").strip()[:300]
            db.document(f"subjects/{hit[0]}").update({"note": note if note else firestore.DELETE_FIELD})
            did.append(f"تنويه على {hit[1].get('name')}")
            db.collection("audit").add({"actor": "system", "actorName": "📥 استيراد", "action": "subject_note", "target": hit[0], "detail": note[:120], "at": firestore.SERVER_TIMESTAMP})
    if did:
        db.document("config/public").set({"contentVer": v}, merge=True)
        print("📚 المواد:", " · ".join(did))
        print("📚 مواد المرحلة 3 هسه:", " · ".join(str(x[1].get("name")) for x in sorted([x for x in allS if str(x[1].get("stage")) == "3"], key=lambda x: x[1].get("order") if isinstance(x[1].get("order"), (int, float)) else 99)))
# 🧫 محاكي محطات العملي (طلب حسن 2026-12-09): qbank/_spot_<id> = {id, title, labs, spot[], oral[], steps[], hint?, vids?, v} — js/spot.js
#   يقراه الطالب المقبول (canRead) وما يكتب بيه (معرّف يبدي بـ «_»)، وconfig/public.spv رقم نسخته (التلفون يحتفظ بيه لحد ما يتغيّر).
#   الصور بالمستودع (data/<id>/sNN.webp بأسماء محايدة)، والأسئلة والأجوبة هنا بس. السجل العام أعداد بس.
SP = P.get("spot")
if SP:
    import re
    sid_ = str(SP.get("id") or "")
    oks = lambda x, a, b: isinstance(x, str) and a <= len(x) <= b
    # 📜 أسئلة السنوات السابقة (2026-12-10): pq=1 إجا بامتحانات سابقة · y49=1 من ملف الدفعة 49 · fix = وين الملف غلط (عربي ≤400)
    okx = lambda x: oks(x.get("fix", ""), 0, 400) and x.get("pq", 1) == 1 and x.get("y49", 1) == 1
    ok_spot = lambda x: isinstance(x, dict) and oks(x.get("k"), 1, 24) and isinstance(x.get("lab"), int) and bool(re.match(r"^s\d{2,3}$", str(x.get("img") or ""))) \
        and isinstance(x.get("q"), list) and 1 <= len(x["q"]) <= 3 and all(oks(q, 3, 300) for q in x["q"]) \
        and isinstance(x.get("a"), list) and len(x["a"]) == len(x["q"]) and all(oks(a, 1, 700) for a in x["a"]) and oks(x.get("t", ""), 0, 400) and okx(x)
    ok_oral = lambda x: isinstance(x, dict) and oks(x.get("k"), 1, 24) and x.get("br") in ("bac", "vir", "imm") and oks(x.get("q"), 5, 300) and oks(x.get("a"), 5, 1500) and okx(x)
    ok_step = lambda x: isinstance(x, dict) and oks(x.get("k"), 1, 24) and oks(x.get("t"), 3, 120) and isinstance(x.get("s"), list) and 3 <= len(x["s"]) <= 12 \
        and all(oks(t, 3, 200) for t in x["s"]) and len(set(x["s"])) == len(x["s"])
    # 🎬 فيديو من المختبر: معرّف ملف Drive (مشارك بالرابط) + فصول {s ثانية, t} + rel مفاتيح المحطات المرتبطة (بدون مصفوفات متداخلة — Firestore ما يقبلها)
    ok_vid = lambda x: isinstance(x, dict) and isinstance(x.get("lab"), int) and oks(x.get("t"), 3, 120) and bool(re.match(r"^[A-Za-z0-9_-]{20,80}$", str(x.get("id") or ""))) \
        and oks(x.get("dur", ""), 0, 8) and oks(x.get("n", ""), 0, 200) and all(isinstance(x.get(k, 0), int) for k in ("w", "h")) \
        and isinstance(x.get("ch", []), list) and len(x.get("ch", [])) <= 20 and all(isinstance(c, dict) and isinstance(c.get("s"), int) and oks(c.get("t"), 1, 120) for c in x.get("ch", [])) \
        and isinstance(x.get("rel", []), list) and len(x.get("rel", [])) <= 40 and all(oks(r, 1, 24) for r in x.get("rel", []))
    L1, L2, L3, L4 = SP.get("spot") or [], SP.get("oral") or [], SP.get("steps") or [], SP.get("vids") or []
    bad = sum(not ok_spot(x) for x in L1) + sum(not ok_oral(x) for x in L2) + sum(not ok_step(x) for x in L3) + sum(not ok_vid(x) for x in L4)
    doc = {"id": sid_, "title": str(SP.get("title") or "")[:80], "labs": {str(k): str(n)[:80] for k, n in (SP.get("labs") or {}).items()}, "spot": L1, "oral": L2, "steps": L3, "v": v}
    if SP.get("hint"): doc["hint"] = str(SP["hint"])[:300]   # 💡 تلميح عام يطلع بالمحاكي (مثلاً «طبيعة الأسئلة» من المحاضرة)
    HN = SP.get("hints") if isinstance(SP.get("hints"), dict) else {}   # 💡 طبيعة الأسئلة لكل مختبر (نص المحاضرة) {"3": "..."}
    HN = {str(k): str(t)[:300] for k, t in HN.items() if re.match(r"^\d{1,2}$", str(k)) and isinstance(t, str) and t.strip()}
    if HN: doc["hints"] = dict(sorted(HN.items(), key=lambda kv: int(kv[0]))[:12])
    FO = SP.get("focus") if isinstance(SP.get("focus"), dict) else {}   # 📌 «أهم شي» لكل مختبر (عربي) {"5": "..."}
    FO = {str(k): str(t)[:300] for k, t in FO.items() if re.match(r"^\d{1,2}$", str(k)) and isinstance(t, str) and t.strip()}
    if FO: doc["focus"] = dict(sorted(FO.items(), key=lambda kv: int(kv[0]))[:12])
    if L4: doc["vids"] = L4
    # 🧫 المحطة العملية (2026-12-10، js/bench.js): نصوص محاكي البنچ بس {acts, msg, chk, out, photo?, tasks[{id,lab,t,q,src,dst,sn,dn,pur,mixed?,ask[{q,a}]}]}
    BN = SP.get("bench")
    if BN is not None:
        sd = lambda d, n, m: isinstance(d, dict) and len(d) <= n and all(re.match(r"^[A-Za-z0-9_.]{1,24}$", str(k)) and oks(t, 1, m) for k, t in d.items())
        okt = lambda t: isinstance(t, dict) and bool(re.match(r"^[a-z0-9]{1,12}$", str(t.get("id") or ""))) and oks(t.get("t"), 3, 80) and oks(t.get("q"), 10, 400) \
            and t.get("src") in ("broth", "slant", "plate") and t.get("dst") in ("plate", "slant", "semi", "broth") and all(oks(t.get(k, ""), 0, 40) for k in ("sn", "dn")) \
            and oks(t.get("pur", ""), 0, 300) and isinstance(t.get("lab", 4), int) and isinstance(t.get("ask", []), list) and len(t.get("ask", [])) <= 4 \
            and all(isinstance(q, dict) and oks(q.get("q"), 3, 300) and oks(q.get("a"), 1, 700) for q in t.get("ask", []))
        TK, PH = (BN.get("tasks") if isinstance(BN, dict) else None), (BN.get("photo") if isinstance(BN, dict) else None)
        okb = isinstance(BN, dict) and sd(BN.get("acts"), 80, 160) and sd(BN.get("msg"), 60, 400) and sd(BN.get("chk"), 60, 200) and sd(BN.get("out", {}), 40, 300) \
            and isinstance(TK, list) and 1 <= len(TK) <= 12 and all(okt(t) for t in TK) and len({t["id"] for t in TK}) == len(TK) \
            and (PH is None or (isinstance(PH, dict) and bool(re.match(r"^data/[a-z0-9]{2,12}/s\d{2,3}\.webp$", str(PH.get("src") or ""))) and oks(PH.get("pos", ""), 0, 20) and oks(PH.get("t", ""), 0, 200)))
        if okb: doc["bench"] = BN
        else: bad += 1; print("🧫 نصوص المحطة العملية (bench) مو سليمة")
    size = len(json.dumps(doc, ensure_ascii=False).encode())
    dup = len({x.get("k") for x in L1}) != len(L1) or len({x.get("k") for x in L2}) != len(L2) or len({x.get("k") for x in L3}) != len(L3)
    if not re.match(r"^[a-z0-9]{2,12}$", sid_) or not L1 or bad or dup or size > 900000:
        print("🧫 ملف المحاكي مو سليم — ما انكتب شي · عناصر غلط:", bad, "· تكرار:", dup, "· الحجم:", size)
    else:
        db.document(f"qbank/_spot_{sid_}").set({**doc, "updatedAt": firestore.SERVER_TIMESTAMP})
        db.document("config/public").set({"spv": v}, merge=True)
        db.collection("audit").add({"actor": "system", "actorName": "📥 استيراد", "action": "spot_set", "target": sid_,
                                    "detail": f"محاكي المحطات: {len(L1)} Spot · {len(L2)} Oral · {len(L3)} Handling", "at": firestore.SERVER_TIMESTAMP})
        print("🧫 محاكي المحطات:", len(L1), "Spot ·", len(L2), "Oral ·", len(L3), "Handling ·", len(L4), "فيديو ·", len(HN), "مختبر بيه طبيعة أسئلة ·", len(FO), "بيه «أهم شي» ·", (f"🧫 بنچ {len(doc['bench']['tasks'])} مهام ·" if doc.get("bench") else ""), "الحجم", size // 1024, "KB")
# 🔬 تمرين الأمراض العملي (طلب حسن 2026-12-15): qbank/_px_<id> = {id, title, topics, items} — نفس شكل js/pathx.js
#   المحتوى من الملازم العملية بس. config/public.pxv = رقم نسخته (التلفون يحتفظ بيه لحد ما يتغيّر). السجل العام أعداد بس.
PX = P.get("px")
if PX:
    import re as _re
    pid, T, IT = str(PX.get("id") or ""), PX.get("topics") or [], PX.get("items") or []
    # 📚 المادة النظرية (📚 الدراسة 22/12 — kind "mcq"، js/pathx.js): حقول البطاقة من fld (نص أو قائمة)، وجداول أكثر، وإعدادات الخانة (السياق، الخطة، البلو برنت…)
    THX = PX.get("kind") == "mcq"
    FK = [str(f[0]) for f in (PX.get("fld") or []) if isinstance(f, list) and len(f) == 2 and _re.match(r"^[a-z]{1,4}$", str(f[0]))] if THX else []
    # صفحة المختبر (خانة الامتحان 15/12): lab · hand · ov · fl[] · ki[[مصطلح، معنى]] · sec[[عنوان، ids]] · tb[{t, c[], r[[]]}] · lk[[id، id]] — كلها اختيارية
    _s = lambda v, n: isinstance(v, str) and len(v) <= n
    _ids = lambda L: isinstance(L, list) and len(L) <= 60 and all(isinstance(i, str) and _re.match(r"^[a-z0-9]{1,8}$", i) for i in L)
    okTb = lambda b: isinstance(b, dict) and _s(b.get("t"), 120) and isinstance(b.get("c"), list) and 1 <= len(b["c"]) <= 5 and all(_s(c, 80) for c in b["c"]) \
        and isinstance(b.get("r"), list) and 1 <= len(b["r"]) <= 12 and all(isinstance(r, list) and len(r) == len(b["c"]) and all(_s(c, 400) for c in r) for r in b["r"])
    # 📚 «حل من المصادر» (📚 الدراسة 22/12 — م26 وافق): sq = [{b كتاب, r الفصول, n عدد، x [[رقم، ليش يعوفه]]، w [[رقم، ملاحظة]]}] — أرقام وملاحظاتنا بس، مو نص الكتاب
    _pr = lambda L, m, a, z: isinstance(L, list) and len(L) <= m and all(isinstance(x, list) and len(x) == 2 and _s(x[0], a) and x[0] and _s(x[1], z) for x in L)
    okSq = lambda L: isinstance(L, list) and len(L) <= 10 and all(isinstance(q, dict) and _s(q.get("b"), 60) and q.get("b") and _s(q.get("r", ""), 160)
        and isinstance(q.get("n", 0), int) and 0 <= q.get("n", 0) <= 999 and _pr(q.get("x", []), 40, 12, 160) and _pr(q.get("w", []), 20, 12, 400) for q in L)
    okT = lambda t: isinstance(t, dict) and _re.match(r"^[a-z]{2,8}$", str(t.get("k") or "")) and isinstance(t.get("n"), str) and 0 < len(t["n"]) <= 60 and t.get("h") in (0, 1) and len(str(t.get("re") or "")) <= 80 \
        and (t.get("lab") is None or (isinstance(t["lab"], int) and 0 < t["lab"] <= 20)) and _s(t.get("hand", ""), 120) and _s(t.get("ov", ""), 1500) \
        and isinstance(t.get("fl", []), list) and len(t.get("fl", [])) <= 8 and all(_s(x, 300) for x in t.get("fl", [])) \
        and isinstance(t.get("ki", []), list) and len(t.get("ki", [])) <= 12 and all(isinstance(x, list) and len(x) == 2 and _s(x[0], 80) and _s(x[1], 600) for x in t.get("ki", [])) \
        and isinstance(t.get("sec", []), list) and len(t.get("sec", [])) <= 10 and all(isinstance(x, list) and len(x) == 2 and _s(x[0], 80) and _ids(x[1]) for x in t.get("sec", [])) \
        and isinstance(t.get("tb", []), list) and len(t.get("tb", [])) <= (24 if THX else 8) and all(okTb(b) for b in t.get("tb", [])) \
        and (t.get("w") is None or (isinstance(t["w"], int) and 0 <= t["w"] <= 200)) and _s(t.get("ask", ""), 80) and _s(t.get("bn", ""), 120) and _s(t.get("more", ""), 200) \
        and isinstance(t.get("lk", []), list) and len(t.get("lk", [])) <= (24 if THX else 12) and all(_ids(x) and len(x) == 2 for x in t.get("lk", [])) \
        and okSq(t.get("sq", []))
    _sl = lambda v: (isinstance(v, str) and len(v) <= 1500) or (THX and isinstance(v, list) and len(v) <= 14 and all(_s(z, 400) and z for z in v))   # نص، أو قائمة (النظري)
    okQ = lambda q: isinstance(q, list) and 3 <= len(q) <= 4 and all(isinstance(z, str) and 0 < len(z) <= 1500 for z in q[:3])
    okI = lambda x: isinstance(x, dict) and _re.match(r"^[a-z0-9]{1,8}$", str(x.get("id") or "")) and isinstance(x.get("n"), str) and 0 < len(x["n"]) <= 120 \
        and all(isinstance(x.get(k, ""), str) and len(x.get(k, "")) <= 1500 for k in ("i", "g", "m", "c", "p", "tr", "fx")) and all(okQ(q) for q in x.get("q") or []) \
        and all(_sl(x.get(k, "")) for k in ["x", *FK]) and _s(x.get("pg", ""), 60) \
        and (not x.get("img") or _re.match(r"^data/[a-z0-9]{2,12}/[\w.-]{1,40}\.(?:webp|jpe?g|png)$", str(x["img"]))) and all(x.get(k) is None or (isinstance(x[k], int) and 0 < x[k] < 10000) for k in ("w", "h"))
    # 📜 «أسئلة السنوات» (16/12): past[{id, src, n, t, st?, b[[حرف، فرع]], a[جواب لكل فرع], f (1 = جواب الملف), nt?[], ar?, it?[حالات], o?, img?, w?, h?}] · ps{src: {n, d}}
    PS, PA = PX.get("ps") or {}, PX.get("past") or []
    okS = isinstance(PS, dict) and len(PS) <= 8 and all(_re.match(r"^[a-z0-9]{1,6}$", str(k)) and isinstance(s, dict) and _s(s.get("n"), 80) and _s(s.get("d", ""), 300) for k, s in PS.items())
    IDS, TK = {x.get("id") for x in IT}, {t.get("k") for t in T}
    okP = lambda x: isinstance(x, dict) and _re.match(r"^[a-z0-9]{1,12}$", str(x.get("id") or "")) and x.get("src") in PS and _s(x.get("n", ""), 20) and x.get("t") in TK \
        and _s(x.get("st", ""), 300) and isinstance(x.get("b"), list) and 1 <= len(x["b"]) <= 4 and all(isinstance(b, list) and len(b) == 2 and _s(b[0], 4) and _s(b[1], 300) for b in x["b"]) \
        and isinstance(x.get("a"), list) and len(x["a"]) == len(x["b"]) and all(isinstance(a, str) and 0 < len(a) <= 1500 for a in x["a"]) and x.get("f", 0) in (0, 1) and x.get("o", 0) in (0, 1) \
        and isinstance(x.get("nt", []), list) and len(x.get("nt", [])) <= 6 and all(_s(z, 900) for z in x.get("nt", [])) and _s(x.get("ar", ""), 400) \
        and isinstance(x.get("it", []), list) and len(x.get("it", [])) <= 4 and all(i in IDS for i in x.get("it", [])) \
        and (not x.get("img") or _re.match(r"^data/[a-z0-9]{2,12}/[\w.-]{1,40}\.(?:webp|jpe?g|png)$", str(x["img"]))) and all(x.get(k) is None or (isinstance(x[k], int) and 0 < x[k] < 10000) for k in ("w", "h"))
    okPA = isinstance(PA, list) and len(PA) <= 300 and okS and all(okP(x) for x in PA) and len({x["id"] for x in PA}) == len(PA)
    if not _re.match(r"^[a-z0-9]{2,12}$", pid) or not T or not IT or not all(okT(t) for t in T) or not all(okI(x) for x in IT) \
            or len({x["id"] for x in IT}) != len(IT) or {x.get("t") for x in IT} - {t["k"] for t in T} or not okPA:
        print("🔬 ملف تمرين الأمراض مو سليم — ما انكتب شي", "" if okPA else "(أسئلة السنوات)")
    else:
        doc = {"id": pid, "title": str(PX.get("title") or "")[:80], "v": int(PX.get("v") or 1), "topics": T, "items": IT, **({"past": PA, "ps": PS} if PA else {}), **({"cr": 1} if PX.get("cr") else {})}   # 🔁 cr: «راجع قبل ما تكمل» (📚 الدراسة 17/12)
        if THX:   # 📚 إعدادات الخانة النظرية (js/pathx.js TH): نصوص قصيرة وقوائم صغيرة بس
            _j = lambda v, n: len(json.dumps(v, ensure_ascii=False)) <= n
            for k, n in (("ctx", 80), ("skm", 30), ("subj", 40), ("ask", 80), ("foot", 300), ("pnote", 200)):
                if _s(PX.get(k), n): doc[k] = PX[k]
            for k, n in (("fld", 1200), ("mast", 800), ("card", 1200), ("plan", 1200), ("exam", 300), ("lc", 600), ("find", 400), ("lec", 200), ("sh", 2000), ("plans", 3000), ("mcq", 400000), ("mps", 2000)):
                if isinstance(PX.get(k), (dict, list)) and _j(PX[k], n): doc[k] = PX[k]
            doc["kind"] = "mcq"
            # ✍️ MCQ (📚 الدراسة 22/12): كل سؤال {id, t قسم، q, o[2–5], a, x?, nt[]?, src, n, h? (🔁 بكم ملف سابق 2–9)} — اللي مو سليم ما ينكتب (الباقي يبقى)
            _okM = lambda q: isinstance(q, dict) and _re.match(r"^[a-z0-9]{1,8}$", str(q.get("id") or "")) and q.get("t") in {t["k"] for t in T} and _s(q.get("q"), 1500) and q.get("q") \
                and isinstance(q.get("o"), list) and 2 <= len(q["o"]) <= 5 and all(_s(z, 400) and z for z in q["o"]) and isinstance(q.get("a"), int) and 0 <= q["a"] < len(q["o"]) \
                and _s(q.get("x", ""), 600) and isinstance(q.get("nt", []), list) and len(q.get("nt", [])) <= 3 and all(_s(z, 400) for z in q.get("nt", [])) and _s(q.get("src", ""), 12) and _s(str(q.get("n", "")), 12) \
                and (q.get("h") is None or (isinstance(q["h"], int) and 2 <= q["h"] <= 9))
            if "mcq" in doc and not (isinstance(doc["mcq"], list) and all(_okM(q) for q in doc["mcq"]) and len({q["id"] for q in doc["mcq"]}) == len(doc["mcq"])):
                print("✍️ أسئلة MCQ مو سليمة — ما انكتبت (باقي الخانة انكتب)"); doc.pop("mcq")
            if "mcq" in doc: print(f"✍️ MCQ: {len(doc['mcq'])} سؤال")
            # 🩺 الكيسات (📚 الدراسة 31/12، js/pathx.js CS): cs = {p: {قسم: [أرقام MCQ]}, L: [{id, t, s ≤1500, q: [{id, q, o[2–5], a, x?, nt[]?}] 1–5}]} ≤ 250 ألف حرف — اللي مو سليم ما ينكتب
            CSX = PX.get("cs")
            if CSX is not None:
                _TK, _MI = {t["k"] for t in T}, {q["id"] for q in doc.get("mcq", [])}
                _okQ = lambda q: isinstance(q, dict) and _re.match(r"^[a-z0-9]{1,8}$", str(q.get("id") or "")) and _s(q.get("q"), 600) and q.get("q") and isinstance(q.get("o"), list) and 2 <= len(q["o"]) <= 5 \
                    and all(_s(z, 300) and z for z in q["o"]) and isinstance(q.get("a"), int) and 0 <= q["a"] < len(q["o"]) and _s(q.get("x", ""), 600) and isinstance(q.get("nt", []), list) and len(q.get("nt", [])) <= 2 and all(_s(z, 500) for z in q.get("nt", []))
                _ids = [q["id"] for c in (CSX.get("L") or []) if isinstance(c, dict) for q in (c.get("q") or []) if isinstance(q, dict)] if isinstance(CSX, dict) else []
                ok = isinstance(CSX, dict) and isinstance(CSX.get("p", {}), dict) and all(k in _TK and isinstance(L, list) and all(i in _MI for i in L) for k, L in CSX.get("p", {}).items()) \
                    and isinstance(CSX.get("L"), list) and 0 < len(CSX["L"]) <= 300 and all(isinstance(c, dict) and _re.match(r"^[a-z0-9]{1,8}$", str(c.get("id") or "")) and c.get("t") in _TK and _s(c.get("s"), 1500) and c.get("s")
                        and isinstance(c.get("q"), list) and 1 <= len(c["q"]) <= 5 and all(_okQ(q) for q in c["q"]) for c in CSX["L"]) \
                    and len(set(_ids)) == len(_ids) and not (set(_ids) & _MI) and len({c["id"] for c in CSX["L"]}) == len(CSX["L"]) and len(json.dumps(CSX, ensure_ascii=False)) <= 250000
                if ok: doc["cs"] = {"p": CSX.get("p", {}), "L": CSX["L"]}; print(f"🩺 الكيسات: {len(CSX['L'])} كيس · {len(_ids)} سؤال · 🔁 {sum(len(x) for x in CSX.get('p', {}).values())} سنوات")
                else: print("🩺 الكيسات مو سليمة — ما انكتبت (باقي الخانة انكتب)")
            # 📡 «رادار الامتحان» (📚 الدراسة 24/12): an = {v, ord[], src{}, n{}, sec{}, rep[], L[], C[], cq[]} — مراجع لأسطر البطاقات (رقم السطر + بدايته)
            #    وأرقام أسئلة الخانة بس (ولا نص سؤال ولا جواب)، ≤ 200 ألف حرف. اللي مو سليم ما ينكتب (الباقي يبقى)
            AN = PX.get("an")
            if AN is not None:
                MI = {q["id"] for q in doc.get("mcq", [])}
                _in = lambda L, S: isinstance(L, list) and all(isinstance(x, str) and x in S for x in L)
                def _okAn(A):
                    try:
                        ok = isinstance(A.get("ord"), list) and len(A["ord"]) <= 8 and isinstance(A.get("src"), dict) and all(_s(v, 40) for v in A["src"].values()) \
                            and isinstance(A.get("rep", []), list) and len(A.get("rep", [])) <= 12 \
                            and all(isinstance(r, dict) and _s(r.get("t"), 120) and _s(r.get("d"), 900) and _s(r.get("i", ""), 8) and _in(r.get("ex", []), MI) for r in A.get("rep", [])) \
                            and isinstance(A.get("L"), list) and 0 < len(A["L"]) <= 60
                        for l in A["L"]:
                            ok = ok and isinstance(l, dict) and _re.match(r"^[a-z0-9]{1,6}$", str(l.get("k") or "")) and l.get("s") in TK and _s(l.get("t"), 80) and _s(l.get("a"), 80) \
                                and isinstance(l.get("ln", []), list) and len(l.get("ln", [])) <= 40 \
                                and all(isinstance(e, list) and len(e) == 5 and e[0] in IDS and isinstance(e[1], int) and 0 <= e[1] < 80 and _s(e[2], 40) and e[3] in ("q", "c") for e in l.get("ln", [])) \
                                and _in([x[0] for x in l.get("pq", [])], MI) and _in(l.get("zq", []), MI) and _in(l.get("mq", []), MI) \
                                and all(isinstance(r, list) and r and r[0] in IDS for r in (l.get("mx") or {}).get("r", []))
                        return bool(ok and all(isinstance(c, list) and len(c) == 5 and c[1] in IDS for c in A.get("C", [])) and _in(A.get("cq", []), MI))
                    except Exception: return False
                if isinstance(AN, dict) and _j(AN, 200000) and _okAn(AN): doc["an"] = AN; print(f"📡 الرادار: {len(AN['L'])} محاضرة · {len(AN.get('C') or [])} مرشح")
                else: print("📡 الرادار مو سليم — ما انكتب (باقي الخانة انكتب)")
            # 🔑 «إذا إجاك… شنو تختار» (📚 الدراسة 26/12): ik = {v, L: {<محاضرة الرادار>: [{c دلالة, p اختيار, l [بطاقة, سطر, بدايته], m شلون تحفظها, h?}]}}
            #    «اختار» لازم جزء حرفي من سطر البطاقة (م16)، و«شلون تحفظها» عراقي والمصطلح إنگليزي (بلا تعريب — 27/12). اللي مو سليم ما ينكتب (الباقي يبقى)
            IK = PX.get("ik")
            if IK is not None and "an" in doc:
                AK, IBY = {l["k"] for l in doc["an"]["L"]}, {x["id"]: x for x in IT}
                def _ikLine(it, n):
                    L = [str(it.get("n") or it["id"])] + [str(x) for f in FK for x in (it.get(f) if isinstance(it.get(f), list) else [it.get(f)] if it.get(f) else [])] \
                        + [f"{q[1]} {q[2]}" for q in (it.get("q") or []) if isinstance(q, list) and len(q) >= 3]
                    return L[n] if isinstance(n, int) and 0 <= n < len(L) else None
                def _okIk(K):
                    try:
                        if not (isinstance(K.get("L"), dict) and 0 < len(K["L"]) <= 60 and set(K["L"]) <= AK): return False
                        for R in K["L"].values():
                            if not (isinstance(R, list) and 0 < len(R) <= 30): return False
                            for r in R:
                                it = IBY.get((r.get("l") or [None])[0]); t = it and _ikLine(it, r["l"][1])
                                if not (t and _s(r.get("c"), 160) and _s(r.get("p"), 120) and r["p"] in t and t.startswith(str(r["l"][2])) and _s(r.get("m"), 300)
                                        and r.get("h", 1) == 1): return False
                        return True
                    except Exception: return False
                if isinstance(IK, dict) and _j(IK, 120000) and _okIk(IK): doc["ik"] = IK; print(f"🔑 إذا إجاك: {sum(len(v) for v in IK['L'].values())} قاعدة")
                else: print("🔑 «إذا إجاك» مو سليم — ما انكتب (باقي الخانة انكتب)")
            # 🌙 «ليلة الامتحان» (📚 الدراسة 27/12): nt = {v, q: {<محاضرة الرادار>: [أرقام أسئلة MCQ]}, hy: {<محاضرة>: [[بطاقة، سطر، بدايته، نوع]]}} — أسئلة المحطة السريعة (الرقم لازم موجود بـ mcq) و⚡ High yield MCQ points
            NT = PX.get("nt")
            if NT is not None and "an" in doc:
                AK2, MI2 = {l["k"] for l in doc["an"]["L"]}, {q["id"] for q in doc.get("mcq", [])}
                ok = isinstance(NT, dict) and isinstance(NT.get("q"), dict) and set(NT["q"]) <= AK2 and all(isinstance(v, list) and len(v) <= 40 and set(v) <= MI2 for v in NT["q"].values()) \
                    and isinstance(NT.get("hy", {}), dict) and set(NT.get("hy", {})) <= AK2 and all(isinstance(v, list) and len(v) <= 20 and all(isinstance(e, list) and len(e) == 4 and e[0] in IDS and isinstance(e[1], int) and 0 < e[1] < 80 and _s(e[2], 40) and _re.match(r"^[qdaxsoc]{1,2}$", str(e[3])) for e in v) for v in NT.get("hy", {}).values())   # ⚡ High yield: [بطاقة، سطر، بدايته، نوع]
                if ok and _j(NT, 60000): doc["nt"] = NT; print(f"🌙 ليلة الامتحان: {len(NT['q'])} محطة")
                else: print("🌙 «ليلة الامتحان» مو سليمة — ما انكتبت (باقي الخانة انكتب)")
        if len(json.dumps(doc, ensure_ascii=False)) > 900000: print("🔬 تمرين الأمراض كبير جداً — ما انكتب")
        else:
            old = db.document(f"qbank/_px_{pid}").get().to_dict() or {}   # 📚 ملفات الطلاب واختيار القفل (xf · crc) يبقون من استيراد لاستيراد
            db.document(f"qbank/_px_{pid}").set({**doc, **{k: old[k] for k in ("xf", "crc", "xs") if k in old}, "updatedAt": firestore.SERVER_TIMESTAMP})
            db.document("config/public").set({"pxv": v}, merge=True)
            db.collection("audit").add({"actor": "system", "actorName": "📥 استيراد", "action": "px_set", "target": pid,
                                        "detail": f"{'وضع الامتحان النظري' if THX else 'تمرين الأمراض العملي'}: {len(IT)} {'بطاقة' if THX else 'حالة'} · {len(T)} موضوع · {len(PA)} سؤال سنوات", "at": firestore.SERVER_TIMESTAMP})
            print("🔬 تمرين الأمراض العملي:", len(IT), "حالة ·", len(T), "موضوع ·", len(PA), "سؤال سنوات")
# 🧒×3 «ثلاث شروحات جاهزة» مكتوبة بالمحادثة (حسن 27/12: «سويهن هنا الشروحات وارفعهن ميحتاج استخدام الذكاء الاصطناعي»):
#   x3 = {px, items: {<i:id | t:k>: {a, b, c}}} — كل وحدة أسطر "رقم السطر\tالسطر الإنگليزي\tالشرح العراقي والمصطلح إنگليزي (بلا تعريب)"
#   ← qbank/_eli_x3.px.<px>.<0-5> (نفس تقسيم js/eli3.js shard) دمج ويا الموجود، ok = 1، ورقمه بـ config/public.eliq. السجل أرقام بس.
X3 = P.get("x3")
if isinstance(X3, dict):
    import re as _r3
    _p3 = str(X3.get("px") or ""); _I = X3.get("items") or {}
    def _sh(k):
        h = 0
        for ch in str(k): h = (h * 31 + ord(ch)) % 1000003
        return h % 6
    def _ok3(t):
        R = [l.split("\t") for l in t.split("\n")] if isinstance(t, str) and 0 < len(t) <= 30000 else []
        return bool(R) and all(len(r) == 3 and r[0].isdigit() and 0 < len(r[1]) <= 1500 and 4 <= len(r[2]) <= 600 and _r3.search(r"[\u0600-\u06FF]", r[2]) for r in R)
    good = {k: {"a": v["a"], "b": v["b"], "c": v["c"], "g": 1, "m": "chat"} for k, v in _I.items() if _r3.match(r"^[it]:[\w.-]{1,40}$", str(k)) and isinstance(v, dict) and all(_ok3(v.get(z)) for z in "abc")} \
        if _r3.match(r"^[a-z0-9]{2,12}$", _p3) and isinstance(_I, dict) and db.document(f"qbank/_px_{_p3}").get().exists else {}
    if good:
        v3, eq = int(datetime.now(timezone.utc).timestamp() * 1000), {}
        for sh in sorted({_sh(k) for k in good}):
            ref = db.document(f"qbank/_eli_x3.px.{_p3}.{sh}"); cur = (ref.get().to_dict() or {}).get("items") or {}
            cur.update({k: x for k, x in good.items() if _sh(k) == sh}); ref.set({"v": v3, "at": v3, "ok": 1, "items": cur}); eq[f"x3~px~{_p3}~{sh}"] = v3
        for sh in range(6):   # الأجزاء الفارغة هم إلها رقم (حتى التلفون يعرف إنه ماكو شي بيها بلا ما ينتظر)
            k = f"x3~px~{_p3}~{sh}"
            if k not in eq and not db.document(f"qbank/_eli_x3.px.{_p3}.{sh}").get().exists: db.document(f"qbank/_eli_x3.px.{_p3}.{sh}").set({"v": v3, "at": v3, "ok": 1, "items": {}}); eq[k] = v3
        db.document("config/public").set({"eliq": eq}, merge=True)
        db.collection("audit").add({"actor": "system", "actorName": "📥 استيراد", "action": "x3_set", "target": _p3, "detail": f"🧒×3 ثلاث شروحات: {len(good)} فقرة", "at": firestore.SERVER_TIMESTAMP})
    print(f"🧒×3 ثلاث شروحات: {len(good)} فقرة انكتبت · {len(_I) - len(good)} ما عبرت الفحص")
# 🎯 «أسئلة ممكنة من هالبطاقة» بالزبدة (📚 31/12، حسن: «الزبدة يتفسخ لي الصفحة… شكو سؤال ممكن يجي من هاي الصفحة») — مكتوبة بالمحادثة:
#   zq = {px, items: {<بطاقة>: {qs: [{q, o[2–5], a, ln}]}}} ← qbank/_eli_zq.px.<px>.<0-5> (نفس _sh فوگ = zsh بـ js/zbda.js) دمج، ok = 1، ورقمه بـ config/public.eliq. السجل أرقام بس.
ZQI = P.get("zq")
if isinstance(ZQI, dict):
    import re as _rq
    _pq = str(ZQI.get("px") or ""); _IQ = ZQI.get("items") or {}
    def _shq(k):
        h = 0
        for ch in str(k): h = (h * 31 + ord(ch)) % 1000003
        return h % 6
    _okq = lambda q: isinstance(q, dict) and isinstance(q.get("q"), str) and 0 < len(q["q"]) <= 1500 and isinstance(q.get("o"), list) and 2 <= len(q["o"]) <= 5 \
        and all(isinstance(z, str) and 0 < len(z) <= 400 for z in q["o"]) and isinstance(q.get("a"), int) and 0 <= q["a"] < len(q["o"]) and isinstance(q.get("ln", 0), int) and 0 <= q.get("ln", 0) <= 99
    goodq = {k: {"qs": [{"q": q["q"], "o": q["o"], "a": q["a"], "ln": q.get("ln", 0)} for q in v["qs"]], "m": "chat"} for k, v in _IQ.items()
             if _rq.match(r"^[\w.-]{1,40}$", str(k)) and isinstance(v, dict) and isinstance(v.get("qs"), list) and 0 < len(v["qs"]) <= 8 and all(_okq(q) for q in v["qs"])} \
        if _rq.match(r"^[a-z0-9]{2,12}$", _pq) and isinstance(_IQ, dict) and db.document(f"qbank/_px_{_pq}").get().exists else {}
    if goodq:
        vq, eqq = int(datetime.now(timezone.utc).timestamp() * 1000), {}
        for sh in range(6):
            ref = db.document(f"qbank/_eli_zq.px.{_pq}.{sh}"); cur = (ref.get().to_dict() or {}).get("items") or {}
            cur.update({k: x for k, x in goodq.items() if _shq(k) == sh}); ref.set({"v": vq, "at": vq, "ok": 1, "items": cur}); eqq[f"zq~px~{_pq}~{sh}"] = vq
        db.document("config/public").set({"eliq": eqq}, merge=True)
        db.collection("audit").add({"actor": "system", "actorName": "📥 استيراد", "action": "zq_set", "target": _pq, "detail": f"🎯 أسئلة ممكنة بالزبدة: {sum(len(x['qs']) for x in goodq.values())} سؤال · {len(goodq)} بطاقة", "at": firestore.SERVER_TIMESTAMP})
    print(f"🎯 أسئلة ممكنة بالزبدة: {len(goodq)} بطاقة انكتبت · {len(_IQ) - len(goodq)} ما عبرت الفحص")
# 📚 ملف من الطلاب بخانة امتحان (حسن 18/12، tools/exam/xfile.py): xf = {px, id, t, s, by, k, n, np, v, pg{مختبر: صفحة}}
#   الـ PDF مشفّر بالمستودع (__/c/xf/<id>.bin بمفتاح k) — المفتاح ينحفظ بالحزمة qbank/_px_<px>.xf (يقراها المقبولين بس). السجل العام أرقام بس.
#   pxo = {px, crc: 0|1}: 🔒 الطالب يختار بأول فتحة: النظام الحالي لو القفل (js/pathx.js modeView)
import re as _re2, subprocess as _sp
# الـ .bin لازم يكون بالمستودع (الـ checkout هنا بس .github — فنسأل git عنه بدل القرص)
_bin = lambda p: os.path.exists(p) or _sp.run(["git", "ls-tree", "--name-only", "HEAD", "--", p], capture_output=True, text=True).stdout.strip() == p
XF, PXO, XS = P.get("xf"), P.get("pxo"), P.get("xs")
for _o in [o for o in (XF, PXO, XS) if o]:
    _px = str(_o.get("px") or "")
    _ref = db.document(f"qbank/_px_{_px}") if _re2.match(r"^[a-z0-9]{2,12}$", _px) else None
    if not _ref or not _ref.get().exists: print("📚 الخانة مو موجودة — ما انكتب شي"); continue
    if _o is XF:
        try: _k = base64.b64decode(str(XF.get("k") or ""))
        except Exception: _k = b""
        _pg = XF.get("pg") or {}
        ok = _re2.match(r"^[a-z0-9]{2,16}$", str(XF.get("id") or "")) and isinstance(XF.get("t"), str) and 0 < len(XF["t"]) <= 120 and isinstance(XF.get("s", ""), str) and len(XF.get("s", "")) <= 30 \
            and isinstance(XF.get("by", ""), str) and len(XF.get("by", "")) <= 80 and len(_k) == 32 and isinstance(XF.get("n"), int) and isinstance(XF.get("np"), int) and 0 < XF["np"] <= 2000 and isinstance(XF.get("v"), int) \
            and isinstance(_pg, dict) and len(_pg) <= 20 and all(_re2.match(r"^[a-z]{2,8}$", str(a)) and isinstance(b, int) and 0 < b <= XF["np"] for a, b in _pg.items()) \
            and _bin(f"__/c/xf/{XF['id']}.bin")
        if not ok: print("📚 ملف الطلاب مو سليم — ما انكتب شي"); continue
        L = [x for x in (_ref.get().to_dict() or {}).get("xf") or [] if x.get("id") != XF["id"]] + [{a: XF[a] for a in ("id", "t", "s", "by", "k", "n", "np", "v", "pg") if a in XF}]
        _ref.set({"xf": L[-6:], "updatedAt": firestore.SERVER_TIMESTAMP}, merge=True)
        db.collection("audit").add({"actor": "system", "actorName": "📥 استيراد", "action": "px_file", "target": _px, "detail": f"ملف بخانة الامتحان: {XF['np']} صفحة · {round(XF['n'] / 1e6, 1)} MB", "at": firestore.SERVER_TIMESTAMP})
        print("📚 ملف بخانة الامتحان:", XF["np"], "صفحة ·", round(XF["n"] / 1e6, 1), "MB")
    elif _o is XS:   # 📚 أسئلة الملف تحت حالاتها: ينربط كل إدخال بحالة بالاسم (كلمات m)، بنفس المختبر أول — السجل أرقام بس
        _s2 = lambda v, n: isinstance(v, str) and 0 < len(v) <= n
        _f, _l, _E = str(XS.get("f") or ""), str(XS.get("lab") or ""), XS.get("e") or []
        okE = lambda e: isinstance(e, dict) and isinstance(e.get("m"), list) and 0 < len(e["m"]) <= 4 and all(isinstance(ks, list) and 0 < len(ks) <= 4 and all(isinstance(k, str) and _re2.match(r"^[a-z0-9 ]{2,30}$", k) for k in ks) for ks in e["m"]) \
            and isinstance(e.get("q", []), list) and len(e.get("q", [])) <= 12 and all(isinstance(p, list) and len(p) == 2 and _s2(p[0], 300) and _s2(p[1], 900) for p in e.get("q", [])) \
            and all(isinstance(e.get(k, []), list) and len(e.get(k, [])) <= 6 and all(_s2(t, 600) for t in e.get(k, [])) for k in ("n", "w"))
        if not (_re2.match(r"^[a-z0-9]{2,16}$", _f) and _re2.match(r"^[a-z]{2,8}$", _l) and isinstance(_E, list) and 0 < len(_E) <= 80 and all(okE(e) for e in _E)): print("📚 أسئلة الملف مو سليمة — ما انكتب شي"); continue
        _doc = _ref.get().to_dict() or {}; _IT = _doc.get("items") or []
        _nm = lambda t: " " + _re2.sub(r"[^a-z0-9]+", " ", str(t).lower()) + " "
        _hit = lambda e, L: [x for x in L if any(all(k in _nm(x.get("n")) for k in ks) for ks in e["m"])]
        # 2) ما لكى بالاسم؟ يدوّر بكلام الحالة نفسها (الوصف، Gross، Micro، السبب…) بنفس المختبر، وبعدين بكل المختبرات — ويقبل بس إذا حالة وحدة
        _tx = lambda x: _nm(" ".join(str(x.get(k) or "") for k in ("n", "i", "g", "m", "c", "x", "p", "tr")))
        _hit2 = lambda e, L: [x for x in L if any(all(k in _tx(x) for k in ks) for ks in e["m"])]
        rec, miss, by2 = [], [], []
        for i, e in enumerate(_E, 1):
            LL = [x for x in _IT if x.get("t") == _l]
            h = _hit(e, LL) or (lambda a: a if len(a) == 1 else [])(_hit(e, _IT))
            if not h:
                h = (lambda a: a if len(a) == 1 else [])(_hit2(e, LL)) or (lambda a: a if len(a) == 1 else [])(_hit2(e, _IT))
                if h: by2.append(i)
            if not h: miss.append(f"#{i} {[len(_hit(e, LL)), len(_hit(e, _IT)), len(_hit2(e, LL)), len(_hit2(e, _IT))]}"); continue   # أرقام بس: اسم بالمختبر · اسم بالكل · كلام بالمختبر · كلام بالكل
            rec += [{"id": x["id"], "f": _f, "l": _l, **{k: e[k] for k in ("q", "n", "w") if e.get(k)}} for x in h]
        L = [x for x in _doc.get("xs") or [] if not (x.get("f") == _f and x.get("l") == _l)] + rec
        _ref.set({"xs": L[:400], "updatedAt": firestore.SERVER_TIMESTAMP}, merge=True)
        print(f"📚 أسئلة الملف ({_l}): {len(_E) - len(miss)}/{len(_E)} انربطت بـ {len(rec)} حالة" + (f" · بكلام الحالة: {by2}" if by2 else "") + (f" · ما انربطت: {miss}" if miss else ""))
    else:
        if PXO.get("crc") not in (0, 1): print("🔒 اختيار القفل مو سليم — ما انكتب شي"); continue
        _ref.set({"crc": PXO["crc"], "updatedAt": firestore.SERVER_TIMESTAMP}, merge=True)
        print("🔒 اختيار النظام بالخانة:", "شغّال" if PXO["crc"] else "طافي")
    db.document("config/public").set({"pxv": v}, merge=True)
# 🎯 «مادة الامتحان» (طلب حسن 2026-12-09): site/examScope.scopes[key] = {secs:[{s,k,c,ids}], note, fmt, by} — نفس شكل js/examscope.js
#   key = "<start>|<title>" (examKey). المحاضرات تنختار من الموجود فعلاً: قسم + (ids صريحة، أو الكل ناقص skip_n/skip_re).
#   auto: ويّا ids تنكتب القاعدة نفسها (xn/xre) — أي محاضرة تنرفع بعدين تدخل وحدها، والمستثنى يبقى برا (js/examscope.js ruleOut)
#   fmt (اختياري): شكل الامتحان [{i: إيموجي, t: سطر}] ≤ 10 أسطر. drop: مفاتيح قديمة لنفس الامتحان تنشال (مثلاً تبدّل تاريخ بدايته).
#   dry: ما يكتب شي. العناوين والملاحظات تروح للتقرير المشفّر (scope.json) بس — السجل العام أعداد بس.
SC = P.get("scopes") or []
if SC:
    import re
    OUT = os.path.join(os.environ.get("RUNNER_TEMP", "/tmp"), "o"); os.makedirs(OUT, exist_ok=True)
    sref = db.document("site/examScope"); scopes = dict((sref.get().to_dict() or {}).get("scopes") or {})
    rep, did = {"keys_before": sorted(scopes), "before": {k: x for k, x in scopes.items() if k[:7] >= "2026-12"}, "ops": []}, []
    num = lambda l: l.get("number") if isinstance(l.get("number"), (int, float)) else 999
    for op in SC:
        key, sid = str(op.get("key") or ""), subs.get(op.get("subject"))
        if not re.match(r"^\d{4}-\d{2}-\d{2}\|.{2,80}$", key) or not sid: print("🎯 مفتاح أو مادة مو صالحة"); continue
        allL = [{"id": d.id, **(d.to_dict() or {})} for d in db.collection("lectures").where("subject", "==", sid).stream()]
        # 📚 أكثر من قسم بنفس الامتحان (📚 الدراسة 22/12 — الأدوية النظري): secs[{section, kind?, ids?, skip_n?, skip_re?}] — بدونها = القسم الواحد مثل قبل
        SO = [x for x in op["secs"] if isinstance(x, dict)][:12] if isinstance(op.get("secs"), list) and op["secs"] else [op]
        fmt = [{"i": str(f.get("i") or "")[:4], "t": str(f.get("t") or "")[:220]} for f in (op.get("fmt") or []) if isinstance(f, dict) and f.get("t")][:10]
        pxk = str(op["px"]) if re.match(r"^[a-z0-9]{2,12}$", str(op.get("px") or "")) else ""
        old = scopes.get(key) if op.get("keep") else None
        if isinstance(op.get("ex_ids"), list) and not (old and old.get("secs")): print("🎯 ex_ids بلا مادة امتحان موجودة — ما انكتب شي"); continue
        if old and old.get("secs") and isinstance(op.get("ex_ids"), list):   # ✂️ keep + ex_ids (📚 الدراسة 22/12): تبقى مثل ما هي ناقص محاضرات معيّنة (مثلاً مكان فارغ بلا ملف)
            xi = {str(i) for i in op["ex_ids"]}; cut = sum(len([i for i in g.get("ids") or [] if i in xi]) for g in old["secs"])
            old = {**old, "secs": [g for g in ({**g, "ids": [i for i in g.get("ids") or [] if i not in xi]} for g in old["secs"]) if g["ids"] or g.get("xn") or g.get("xre")]}
            print(f"✂️ انشالت {cut} محاضرة من مادة الامتحان" + (" · بيها قاعدة تلقائية — راجعها" if any(g.get("xn") or g.get("xre") for g in old["secs"]) else ""))
        if old and old.get("secs"):   # keep: مادة امتحان موجودة (حددتها الممثلية) تبقى مثل ما هي — ينضاف بس ربط الخانة (px)، وشكل الامتحان إذا ما عنده
            rep["ops"].append({"key": key, "kept": True, "secs": len(old["secs"]), "dry": bool(op.get("dry"))}); print(f"🎯 مادة الامتحان موجودة ({len(old['secs'])} قسم) — تبقى، وينضاف الربط بس")
            if op.get("dry"): continue
            scopes[key] = {**old, **({"px": pxk} if pxk else {}), **({"fmt": fmt} if fmt and not old.get("fmt") else {})}
            did.append((key, sum(len(x.get("ids") or []) for x in old["secs"]), False)); continue
        inc, rows, miss, sds = [], [], [], []
        auto = bool(op.get("auto")) and not isinstance(op.get("ids"), list)
        for so in SO:
            kind, sec = so.get("kind") or op.get("kind") or "practical", str(so.get("section") or "عام")
            L = sorted([l for l in allL if l.get("kind") == kind and ((l.get("section") or "").strip() or "عام") == sec], key=lambda l: (num(l), l.get("order") or 0))
            rx = re.compile(so["skip_re"], re.I) if so.get("skip_re") else None
            skipN, want = set(so.get("skip_n") or []), so.get("ids")
            one = []
            for l in L:
                why = ("not listed" if l["id"] not in want else "") if isinstance(want, list) else \
                      ("number" if l.get("number") in skipN else ("title" if rx and rx.search(str(l.get("title") or "")) else ""))
                rows.append({"id": l["id"], "c": sec, "n": l.get("number"), "t": l.get("title"), "files": len(l.get("links") or []), "target": l.get("target"), **({"skip": why} if why else {})})
                if not why: one.append(l["id"])
            miss += [i for i in want if i not in {l["id"] for l in L}] if isinstance(want, list) else []
            # ids الحالية تنكتب ويّا القاعدة دائماً: التلفونات اللي على نسخة قديمة تقراها (الجديدة تمشي بالقاعدة)
            if one: sds.append({"s": sid, "k": kind, "c": sec, "ids": one, **({"xn": sorted(skipN)} if auto and skipN else {}), **({"xre": str(so["skip_re"])[:80]} if auto and so.get("skip_re") else {})})
            inc += one
        bank = {b: x for b, x in ((S.get(sid) or {}).get("b") or {}).items()}
        rep["ops"].append({"key": key, "rows": rows, "include": len(inc), "missing_ids": miss, "sections": sorted({f'{l.get("kind")}|{(l.get("section") or "").strip() or "عام"}' for l in allL}), "bank": bank, "dry": bool(op.get("dry"))})
        print(f"🎯 {'تجربة' if op.get('dry') else 'مادة امتحان'}: {len(inc)} محاضرة بـ {len(sds)} قسم · شكل الامتحان {len(fmt)} سطر" + (f" · {len(miss)} معرّف مو موجود" if miss else ""))
        if op.get("dry") or not inc or miss: continue
        scopes[key] = {"secs": sds, "note": str(op.get("note") or "").strip()[:300], **({"fmt": fmt} if fmt else {}),
                       **({"spot": str(op["spot"])} if re.match(r"^[a-z0-9]{2,12}$", str(op.get("spot") or "")) else {}),
                       **({"px": pxk} if pxk else {}), "by": "الممثلية"}
        for k in op.get("drop") or []:
            if k != key: scopes.pop(k, None)
        did.append((key, len(inc), auto))
    if did:
        sref.set({"scopes": scopes, "updatedAt": firestore.SERVER_TIMESTAMP})
        db.document("config/public").set({"contentVer": v}, merge=True)
        for k, n, a in did: db.collection("audit").add({"actor": "system", "actorName": "📥 استيراد", "action": "exam_scope", "target": k, "detail": f"{n} محاضرة" + (" · تلقائي" if a else ""), "at": firestore.SERVER_TIMESTAMP})
        print("🎯 انكتبت مادة", len(did), "امتحان · المفاتيح هسه:", len(scopes))
    rep["keys_after"] = sorted(scopes)
    json.dump(rep, open(os.path.join(OUT, "scope.json"), "w"), ensure_ascii=False, indent=1, default=str)

# ✏️ عناوين المحاضرات (📚 الدراسة 22/12 — حسن: «صلحلي اخطاء المنصة مال 33 ملزمة»): lecs = [{id, title}] — العنوان بس (≤ 140)
#   لمحاضرات مرحلتنا، ويرفع lv.<المادة> (نفس state.js bump) حتى التلفونات تجيب القائمة الجديدة. العنوان القديم بسجل العمليات بس.
LC = [x for x in (P.get("lecs") or []) if isinstance(x, dict)][:60]
if LC:
    import re
    ok, sj = 0, set()
    for x in LC:
        lid, t = str(x.get("id") or ""), str(x.get("title") or "").strip()
        if not re.match(r"^[A-Za-z0-9_-]{6,40}$", lid) or not 2 <= len(t) <= 140: continue
        r = db.document(f"lectures/{lid}"); d = r.get(); dd = d.to_dict() or {}
        if not d.exists or dd.get("subject") not in subs.values() or dd.get("title") == t: continue
        r.update({"title": t}); ok += 1; sj.add(dd["subject"])
        db.collection("audit").add({"actor": "system", "actorName": "📥 استيراد", "action": "lecture_title", "target": lid, "detail": f"«{str(dd.get('title') or '')[:80]}» ← «{t[:80]}»", "at": firestore.SERVER_TIMESTAMP})
    if sj: db.document("config/public").set({"lv": {s_: v for s_ in sj}}, merge=True)
    print(f"✏️ عناوين المحاضرات: {ok}/{len(LC)}")
