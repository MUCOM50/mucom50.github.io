# نسخة ثابتة من محتوى المنصة على GitHub Pages حتى الطلاب ما يصرفون قراءات Firestore:
#   __/anns.json + __/ai/*.jpg   التبليغات «العامة» بس (يظهر بالصفحة العامة) — المستودع عام، فما ينحط بيها غير اللي الكادر علّمه عام
#                                (تبليغات «كل الدفعة» الباقية تروح مشفّرة لـ __/c/ag/all.enc — بيها أسماء ودرجات أحياناً)
#   __/site.json                  الواجهة العامة
#   __/c/meta.json                أرقام النسخ بس (بدون محتوى)
#   __/c/*.enc                    المواد والمحاضرات وبنك الأسئلة — مشفّرة AES-GCM، المفتاح بـ config/ckey (يقراه طالب الدفعة المقبول بس)
# ما يعيد البناء إلا للجزء اللي تغيّر رقم نسخته بـ config/public
import json, os, base64, re
from datetime import datetime, timezone
import firebase_admin
from firebase_admin import credentials, firestore
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

firebase_admin.initialize_app(credentials.Certificate(json.loads(os.environ["SA"])))
db = firestore.client()
now = datetime.now(timezone.utc)
ms = lambda t: int(t.timestamp() * 1000) if hasattr(t, "timestamp") else (t or 0)
os.makedirs("__/ai", exist_ok=True); os.makedirs("__/c/lec", exist_ok=True); os.makedirs("__/c/qb", exist_ok=True)
def jload(p, d):
    try: return json.load(open(p))
    except Exception: return d
def clean(v):
    if hasattr(v, "timestamp"): return ms(v)
    if isinstance(v, dict): return {k: clean(x) for k, x in v.items()}
    if isinstance(v, list): return [clean(x) for x in v]
    if isinstance(v, (str, int, float, bool)) or v is None: return v
    return str(v)
pub = db.document("config/public").get().to_dict() or {}
changed = False

# ---------- 0) مفتاح التشفير ----------
kd = db.document("config/ckey").get().to_dict() or {}
if not kd.get("k"):
    kd = {"k": base64.b64encode(os.urandom(32)).decode(), "at": now}
    db.document("config/ckey").set(kd); print("new content key")
aes = AESGCM(base64.b64decode(kd["k"]))
def enc(path, obj):
    iv = os.urandom(12)
    ct = aes.encrypt(iv, json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode(), None)
    open(path, "w").write(base64.b64encode(iv + ct).decode())

meta = jload("__/c/meta.json", {})
if meta.get("kat") != str(kd.get("at")): meta = {}
fv = dict(meta.get("fv") or {})
def encf(path, obj):
    enc("__/c/" + path + ".enc", obj); fv[path] = ms(datetime.now(timezone.utc))
agAt = meta.get("agAt"); agList = meta.get("ag") or []

# ---------- 1) التبليغات العامة + الواجهة + تبليغات الكروبات (مشفّرة) ----------
ver = pub.get("annVer") or 0
if not ver:
    ver = ms(now); db.document("config/public").set({"annVer": ver}, merge=True)
old = jload("__/anns.json", {})
if not (old.get("ver") == ver and old.get("fmt") == 2 and old.get("list") is not None and os.path.exists("__/site.json") and meta.get("agAt")):
    out, grp = [], {}
    # 🛡️ الملف العام (__/anns.json بمستودع عام + تاريخ git) = التبليغات اللي الكادر علّمها «يظهر بالصفحة العامة» بس
    for d in db.collection("announcements").where("public", "==", True).stream():
        a = d.to_dict(); exp = a.get("expiresAt")
        out.append({"id": d.id, "title": a.get("title", ""), "body": a.get("body", ""), "category": a.get("category", "general"), "target": a.get("target", "all"),
                    "pinned": bool(a.get("pinned")), "requireAck": bool(a.get("requireAck")), "public": bool(a.get("public")), "links": a.get("links") or [],
                    "expiresAt": ms(exp) if exp else None, "createdAt": ms(a.get("createdAt")), "updatedAt": ms(a.get("updatedAt")) if a.get("updatedAt") else None,
                    "authorName": a.get("authorName", ""), "createdBy": a.get("createdBy", ""), "img": bool(a.get("img")), "imgs": int(a.get("imgs") or (1 if a.get("img") else 0))})
    out.sort(key=lambda x: -x["createdAt"]); out = out[:60]
    keep = set()
    for a in out:
        if not a["img"]: continue
        got = 0
        for k in range(min(a["imgs"] or 1, 10)):
            key = a["id"] + (f"__{k}" if k else ""); f = f"__/ai/{key}.jpg"
            if os.path.exists(f) and not a.get("updatedAt"): keep.add(f); got += 1; continue
            im = (db.document(f"annimg/{key}").get().to_dict() or {}).get("d", "")
            if "," in im: open(f, "wb").write(base64.b64decode(im.split(",", 1)[1])); keep.add(f); got += 1
            else: break
        a["imgs"] = got; a["img"] = got > 0
    for f in os.listdir("__/ai"):
        if f"__/ai/{f}" not in keep: os.remove(f"__/ai/{f}")
    json.dump({"ver": ver, "fmt": 2, "at": ms(now), "stage": pub.get("currentStage") or 3, "list": out}, open("__/anns.json", "w"), ensure_ascii=False)
    # تبليغات «كل الدفعة» غير العامة: مشفّرة للطلبة المقبولين بس (نفس طريقة تبليغات الكروبات)
    for d in db.collection("announcements").where("target", "==", "all").stream():
        a = d.to_dict()
        if not a.get("public"): grp.setdefault("all", []).append({"id": d.id, **clean(a)})
    for d in db.collection("announcements").where("target", "!=", "all").stream():
        a = d.to_dict(); t = a.get("target", "")
        if not re.match(r"^[A-Z][0-9]?$", t): continue
        grp.setdefault(t, []).append({"id": d.id, **clean(a)})
    os.makedirs("__/c/ag", exist_ok=True)
    for f in os.listdir("__/c/ag"):
        if f[:-4] not in grp: os.remove(f"__/c/ag/{f}"); fv.pop("ag/" + f[:-4], None)
    for t, L in grp.items():
        L.sort(key=lambda x: -(x.get("createdAt") or 0)); encf(f"ag/{t}", L[:60 if t == "all" else 30])
    agAt = ms(now); agList = sorted(grp.keys())
    print("group anns", {t: len(L) for t, L in grp.items()})
    json.dump(clean(db.document("site/home").get().to_dict() or {}), open("__/site.json", "w"), ensure_ascii=False)
    print("anns built", len(out)); changed = True

cver, lv, qv, qVer = pub.get("contentVer") or 0, pub.get("lv") or {}, pub.get("qv") or {}, pub.get("qVer") or 0
nm = {"kat": str(kd.get("at")), "cver": cver, "lv": dict(meta.get("lv") or {}), "qv": dict(meta.get("qv") or {}), "qVer": meta.get("qVer")}

if meta.get("cver") != cver or not os.path.exists("__/c/subs.enc"):
    subs = [{"id": d.id, **clean(d.to_dict())} for d in db.collection("subjects").stream()]
    encf("subs", subs); nm["cver"] = cver; changed = True
    nm["subs"] = [s["id"] for s in subs]; print("subjects", len(subs))
else:
    nm["subs"] = meta.get("subs") or []
for sid in nm["subs"]:
    want = lv.get(sid, 0)
    if (meta.get("lv") or {}).get(sid) == want and os.path.exists(f"__/c/lec/{re.sub(r'[^A-Za-z0-9_-]', '_', sid)}.enc"): continue
    L = [{"id": d.id, **clean(d.to_dict())} for d in db.collection("lectures").where("subject", "==", sid).stream()]
    encf(f"lec/{re.sub(r'[^A-Za-z0-9_-]', '_', sid)}", L); nm["lv"][sid] = want; changed = True; print("lectures", sid, len(L))

if meta.get("qVer") != qVer or not os.path.exists("__/c/qidx.enc"):
    idx = clean(db.document("qbank/_index").get().to_dict() or {"subjects": {}})
    # الطلبة يضيفون أسئلة مباشرة للحزم (بدون ما يكدرون يعدّلون الفهرس) — هنا نصحّح أعداد الفهرس ونضيف الحزم الجديدة
    try:
        fix = False; subs_i = idx.setdefault("subjects", {})
        for d in db.collection("qbank").stream():
            if d.id.startswith(("pp__", "lx__", "_")): continue
            x = d.to_dict() or {}; sj = x.get("subject")
            if not sj: continue
            b = subs_i.setdefault(sj, {}).setdefault("b", {}); n = len(x.get("qs") or [])
            cur = b.get(d.id) or {}
            if cur.get("n") != n: b[d.id] = {"kind": x.get("kind") or cur.get("kind"), "section": x.get("section") or cur.get("section"), "n": n}; fix = True
        if fix: db.document("qbank/_index").set({"subjects": subs_i}, merge=True); print("qidx reconciled")
    except Exception as e: print("reconcile failed", e)
    encf("qidx", idx); nm["qVer"] = qVer; changed = True
    ids = set(); [ids.update(((s or {}).get("b") or {}).keys()) for s in (idx.get("subjects") or {}).values()]; ids.update((idx.get("papers") or {}).keys())
    for bid in ids:
        want = qv.get(bid, 0); f = f"__/c/qb/{re.sub(r'[^A-Za-z0-9_-]', '_', bid)}.enc"
        if (meta.get("qv") or {}).get(bid) == want and os.path.exists(f): continue
        d = db.document(f"qbank/{bid}").get()
        if d.exists: encf("qb/" + re.sub(r'[^A-Za-z0-9_-]', '_', bid), clean(d.to_dict())); nm["qv"][bid] = want
        elif os.path.exists(f): os.remove(f)
    nm["qv"] = {k: v for k, v in nm["qv"].items() if k in ids}
    print("qbank", len(ids))

# ---------- 3) عداد التفاعلات (قراءة وحدة بكل تشغيل) ----------
rx = clean(db.document("stats/rx").get().to_dict() or {"a": {}})
rxs = json.dumps(rx.get("a") or {}, sort_keys=True)
if rxs != meta.get("rxh") or not os.path.exists("__/c/rx.enc"):
    encf("rx", {"a": rx.get("a") or {}}); changed = True
nm["rxh"] = rxs; nm["agAt"] = agAt; nm["ag"] = agList; nm["fv"] = fv
if changed or nm != {k: meta.get(k) for k in nm}:
    nm["at"] = ms(now); json.dump(nm, open("__/c/meta.json", "w"))
    print("meta written")
else:
    print("unchanged")
