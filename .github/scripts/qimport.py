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
        kind, sec = op.get("kind") or "practical", str(op.get("section") or "عام")
        allL = [{"id": d.id, **(d.to_dict() or {})} for d in db.collection("lectures").where("subject", "==", sid).stream()]
        L = sorted([l for l in allL if l.get("kind") == kind and ((l.get("section") or "").strip() or "عام") == sec], key=lambda l: (num(l), l.get("order") or 0))
        rx = re.compile(op["skip_re"], re.I) if op.get("skip_re") else None
        skipN, want = set(op.get("skip_n") or []), op.get("ids")
        inc, rows = [], []
        for l in L:
            why = ("not listed" if l["id"] not in want else "") if isinstance(want, list) else \
                  ("number" if l.get("number") in skipN else ("title" if rx and rx.search(str(l.get("title") or "")) else ""))
            rows.append({"id": l["id"], "n": l.get("number"), "t": l.get("title"), "files": len(l.get("links") or []), "target": l.get("target"), **({"skip": why} if why else {})})
            if not why: inc.append(l["id"])
        miss = [i for i in want if i not in {l["id"] for l in L}] if isinstance(want, list) else []
        fmt = [{"i": str(f.get("i") or "")[:4], "t": str(f.get("t") or "")[:220]} for f in (op.get("fmt") or []) if isinstance(f, dict) and f.get("t")][:10]
        bank = {b: x for b, x in ((S.get(sid) or {}).get("b") or {}).items()}
        rep["ops"].append({"key": key, "rows": rows, "include": len(inc), "missing_ids": miss, "sections": sorted({f'{l.get("kind")}|{(l.get("section") or "").strip() or "عام"}' for l in allL}), "bank": bank, "dry": bool(op.get("dry"))})
        print(f"🎯 {'تجربة' if op.get('dry') else 'مادة امتحان'}: {len(inc)} من {len(L)} محاضرة · شكل الامتحان {len(fmt)} سطر" + (f" · {len(miss)} معرّف مو موجود" if miss else ""))
        if op.get("dry") or not inc or miss: continue
        auto = bool(op.get("auto")) and not isinstance(want, list)
        # ids الحالية تنكتب ويّا القاعدة دائماً: التلفونات اللي على نسخة قديمة تقراها (الجديدة تمشي بالقاعدة)
        sd = {"s": sid, "k": kind, "c": sec, "ids": inc, **({"xn": sorted(skipN)} if auto and skipN else {}), **({"xre": str(op["skip_re"])[:80]} if auto and op.get("skip_re") else {})}
        scopes[key] = {"secs": [sd], "note": str(op.get("note") or "").strip()[:300], **({"fmt": fmt} if fmt else {}), "by": "الممثلية"}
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
