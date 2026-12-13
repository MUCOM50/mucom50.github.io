# 📘 نشر ملازم DECODE (المرحلة 8 من DECODE v4.2 — بعد موافقة حسن). محادثة «DECODE»، المرجع .github/DECODE.md
#   .github/import/decode.enc (مختوم بمفتاح qimport العام، ينفك هنا بس بالخاص المشتق من FIREBASE_SA)
#     = {"items": [{"id", "k": مفتاح المسودة, "h": بصمة المسودة المعتمدة, "ok": {"at", "by"}}]}
#   لكل ملزمة معتمدة: يفك __/dcd/<id>.enc ← يتأكد إنها نفس النسخة اللي انوافق عليها (h) ← يشفّرها بمفتاح المحتوى (config/ckey)
#   ← __/c/dc/<id>.enc + __/c/dc/index.enc (القائمة) + __/c/dc/meta.json (أرقام النسخ بس، بدون محتوى).
#   مسودة تبدّلت بعد الموافقة ما تنشر (تبقى النسخة المنشورة القديمة) لحد موافقة جديدة. واللي انشال من القائمة ينشال من __/c/dc/.
#   السجل العام: أعداد بس (ولا عنوان ولا محتوى).
import base64, hashlib, json, os, sys
from datetime import datetime, timezone
from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey, X25519PublicKey
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

ROOT = os.environ.get("GITHUB_WORKSPACE", ".")
J = lambda *p: os.path.join(ROOT, *p)
UB64 = lambda s: base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))
info = json.loads(os.environ["SA"])
priv = X25519PrivateKey.from_private_bytes(hashlib.sha256(("mucom50-qimport-v1:" + info["private_key_id"] + info["private_key"]).encode()).digest())

req_path = J(".github/import/decode.enc")
items = []
if os.path.exists(req_path):
    E = json.load(open(req_path))
    shared = priv.exchange(X25519PublicKey.from_public_bytes(base64.b64decode(E["epk"])))
    key = HKDF(algorithm=hashes.SHA256(), length=32, salt=None, info=b"mucom50-decode").derive(shared)
    items = json.loads(AESGCM(key).decrypt(base64.b64decode(E["n"]), base64.b64decode(E["c"]), b"mucom50-decode")).get("items") or []

import firebase_admin
from firebase_admin import credentials, firestore
firebase_admin.initialize_app(credentials.Certificate(info)); db = firestore.client()
kd = db.document("config/ckey").get().to_dict() or {}
if not kd.get("k"): print("ماكو مفتاح محتوى بعد (build_static يسويه) — ننتظر"); sys.exit(0)
ck = AESGCM(base64.b64decode(kd["k"])); kat = str(kd.get("at"))

out_dir = J("__/c/dc"); os.makedirs(out_dir, exist_ok=True)
try: old = json.load(open(J("__/c/dc/meta.json")))
except Exception: old = {}
def seal(obj):
    iv = os.urandom(12)
    return base64.b64encode(iv + ck.encrypt(iv, json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode(), None)).decode()
def unseal_pub(path):   # النسخة المنشورة قبل (حتى نبقيها إذا المسودة تبدّلت بعد الموافقة)
    b = base64.b64decode(open(path).read().strip())
    return json.loads(ck.decrypt(b[:12], b[12:], None))

index, vers, stats = [], {}, {"pub": 0, "kept": 0, "wait": 0, "bad": 0, "gone": 0}
for it in items:
    pid = it.get("id", ""); f = J("__/dcd", pid + ".enc"); dst = J("__/c/dc", pid + ".enc")
    P = None
    try:
        txt = open(f).read().strip()
        if hashlib.sha256(txt.encode()).hexdigest() != it.get("h"):
            stats["wait"] += 1   # تبدّلت بعد الموافقة ← تبقى المنشورة القديمة (إذا اكو)
            if os.path.exists(dst) and old.get("kat") == kat: P = unseal_pub(dst); stats["kept"] += 1
        else:
            b = base64.b64decode(txt); P = json.loads(AESGCM(UB64(it["k"])).decrypt(b[:12], b[12:], None))
            P["ok"] = it.get("ok") or {}; P["stage"] = 8; stats["pub"] += 1
    except Exception as e:
        stats["bad"] += 1; print("خطأ بملزمة:", type(e).__name__)
    if not P: continue
    body = json.dumps(P, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    ver = hashlib.sha256((body + kat).encode()).hexdigest()[:12]
    if old.get("items", {}).get(pid) != ver or not os.path.exists(dst): open(dst, "w").write(seal(P))
    vers[pid] = ver
    src = P.get("src") or {}
    index.append({"id": pid, "lec": P.get("lec", ""), "fid": src.get("fid", ""), "subj": P.get("subj", ""), "title": P.get("title", ""),
                  "pages": len(P.get("lecture") or []), "ver": ver})

for fn in os.listdir(out_dir):   # اللي انشال من القائمة
    if fn.endswith(".enc") and fn != "index.enc" and fn[:-4] not in vers: os.remove(os.path.join(out_dir, fn)); stats["gone"] += 1
iv_body = json.dumps(index, ensure_ascii=False, sort_keys=True)
iver = hashlib.sha256((iv_body + kat).encode()).hexdigest()[:12] if index else ""
if index:
    if old.get("index") != iver or not os.path.exists(J("__/c/dc/index.enc")): open(J("__/c/dc/index.enc"), "w").write(seal(index))
elif os.path.exists(J("__/c/dc/index.enc")): os.remove(J("__/c/dc/index.enc"))
meta = {"v": 1, "kat": kat, "index": iver, "items": vers}
if {k: old.get(k) for k in meta} != meta:
    meta["at"] = int(datetime.now(timezone.utc).timestamp() * 1000)
    json.dump(meta, open(J("__/c/dc/meta.json"), "w"), separators=(",", ":"))
print(f"DECODE: منشورة {len(vers)} · جديدة/محدّثة {stats['pub']} · تنتظر موافقة جديدة {stats['wait']} (بقت القديمة {stats['kept']}) · انشالت {stats['gone']} · أخطاء {stats['bad']}")
