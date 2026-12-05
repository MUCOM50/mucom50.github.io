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
for b in P["bundles"]:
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
