# 💾 نسخ احتياطي واسترجاع Firestore — مشفّر ومجرّب
#
#   backup:  python3 fsbackup.py backup <daily|weekly> <outdir>
#   restore: python3 fsbackup.py restore <bundle.tar> [--only users,roster] [--prefix users/abc] [--apply] [--code-file F | --sa-key]
#   verify:  python3 fsbackup.py verify <bundle.tar> --sa-key        (يفك ويتأكد من البصمة بدون ما يكتب شي)
#   tg:      python3 fsbackup.py tg <bundle.tar>                     (نسخة خارج GitHub: ملف مشفّر لمحادثة الأدمن بالتلكرام)
#
# التشفير: مفتاح AES عشوائي لكل نسخة، ملفوف مرتين:
#   (1) بمفتاح الاسترجاع العام android/recovery/recovery-pub.pem  ← ينفك برمز الاسترجاع (عند الممثل)
#   (2) بمفتاح مشتق من سر FIREBASE_SA                               ← حتى GitHub يكدر يسترجع بدون ما أحد يكتب الرمز
# الملفات: manifest.json (أرقام فقط، بدون بيانات) + data.bin + key.rec + key.ci  داخل tar واحد
import json, os, sys, gzip, hashlib, base64, subprocess, tempfile, tarfile, datetime
from datetime import timezone

REC_PUB = os.path.join(os.path.dirname(__file__), "..", "..", "android", "recovery", "recovery-pub.pem")
REC_KEY = os.path.join(os.path.dirname(__file__), "..", "..", "android", "recovery", "recovery-key.p8.pem")
KNOWN_GROUPS = ["tokens", "done", "notes", "saved", "meta", "reads", "reacts", "rows", "contribs", "votes", "m"]
DAILY_SKIP_TOP = {"audit", "diag", "hubpicd"}          # كبيرة أو قابلة للتعويض → أسبوعي بس
DAILY_SKIP_GROUPS = {"reads", "done", "tokens"}        # كبيرة/تنعاد تلقائياً → أسبوعي بس
DISCOVER_IN = ["users", "announcements", "lectures", "polls", "personalInfo", "league"]

def client(project=None):
    from google.cloud import firestore
    if os.environ.get("FIRESTORE_EMULATOR_HOST"):
        from google.auth.credentials import AnonymousCredentials
        return firestore.Client(project=project or os.environ.get("BK_PROJECT", "demo-bk"), credentials=AnonymousCredentials())
    import firebase_admin
    from firebase_admin import credentials, firestore as fa
    if not firebase_admin._apps: firebase_admin.initialize_app(credentials.Certificate(json.loads(os.environ["SA"])))
    return fa.client()

# ---------- تحويل أنواع Firestore لـ JSON والعكس ----------
def enc(v):
    from google.cloud.firestore_v1 import DocumentReference, GeoPoint
    if isinstance(v, datetime.datetime): return {"__fs": "ts", "v": v.astimezone(timezone.utc).isoformat()}
    if isinstance(v, DocumentReference): return {"__fs": "ref", "v": v.path}
    if isinstance(v, GeoPoint): return {"__fs": "geo", "v": [v.latitude, v.longitude]}
    if isinstance(v, (bytes, bytearray)): return {"__fs": "b", "v": base64.b64encode(bytes(v)).decode()}
    if isinstance(v, dict): return {k: enc(x) for k, x in v.items()}
    if isinstance(v, (list, tuple)): return [enc(x) for x in v]
    return v
def dec(v, db):
    from google.cloud.firestore_v1 import GeoPoint
    if isinstance(v, dict):
        t = v.get("__fs")
        if t == "ts" and len(v) == 2: return datetime.datetime.fromisoformat(v["v"])
        if t == "ref" and len(v) == 2: return db.document(v["v"])
        if t == "geo" and len(v) == 2: return GeoPoint(*v["v"])
        if t == "b" and len(v) == 2: return base64.b64decode(v["v"])
        return {k: dec(x, db) for k, x in v.items()}
    if isinstance(v, list): return [dec(x, db) for x in v]
    return v

def ci_key():
    sa = os.environ.get("SA") or os.environ.get("BK_FAKE_SA", "")
    if not sa: raise SystemExit("SA missing")
    return hashlib.sha256(("mucom50-backup-v1:" + sa).encode()).hexdigest()
def run(*a, **k): subprocess.run(a, check=True, **k)

# ---------- النسخ ----------
def backup(mode, outdir):
    db = client(); now = datetime.datetime.now(timezone.utc)
    man = {"v": 1, "mode": mode, "at": now.isoformat(), "counts": {}, "skipped": [], "unknownGroups": [], "rowsSets": "all"}
    tmp = tempfile.mkdtemp(); raw = os.path.join(tmp, "data.ndjson.gz"); n = 0
    with gzip.open(raw, "wt", encoding="utf-8") as f:
        def put(snap):
            nonlocal n
            f.write(json.dumps({"p": snap.reference.path, "d": enc(snap.to_dict() or {})}, ensure_ascii=False) + "\n"); n += 1
            top = snap.reference.path.split("/")[0]; sub = snap.reference.path.split("/")[-2]
            key = top if snap.reference.path.count("/") == 1 else f"*/{sub}"
            man["counts"][key] = man["counts"].get(key, 0) + 1
        tops = sorted(c.id for c in db.collections())
        for c in tops:
            if mode == "daily" and c in DAILY_SKIP_TOP: man["skipped"].append(c); continue
            for s in db.collection(c).stream(): put(s)
        groups = list(KNOWN_GROUPS)
        if mode == "weekly":  # اكتشاف أي أقسام فرعية جديدة (مثلاً من ميزات جديدة)
            for c in DISCOVER_IN:
                if c not in tops: continue
                for d in db.collection(c).select([]).stream():
                    for sc in d.reference.collections():
                        if sc.id not in groups: groups.append(sc.id); man["unknownGroups"].append(f"{c}/*/{sc.id}")
        changed_sets = None
        if mode == "daily":  # الدرجات (rows) كبيرة: يومياً بس للمجموعات اللي تغيّرت آخر 26 ساعة
            since = now - datetime.timedelta(hours=26); changed_sets = []
            for d in db.collection("personalInfo").stream():
                v = (d.to_dict() or {}).get("v")
                if isinstance(v, datetime.datetime) and v >= since: changed_sets.append(d.id)
            man["rowsSets"] = changed_sets
        for g in groups:
            if mode == "daily" and g in DAILY_SKIP_GROUPS: man["skipped"].append(f"*/{g}"); continue
            if g == "rows" and changed_sets is not None:
                for sid in changed_sets:
                    for s in db.collection(f"personalInfo/{sid}/rows").stream(): put(s)
                continue
            for s in db.collection_group(g).stream(): put(s)
    man["docs"] = n
    man["sha256"] = hashlib.sha256(open(raw, "rb").read()).hexdigest()
    # تشفير
    key = os.path.join(tmp, "k"); open(key, "w").write(os.urandom(32).hex())
    run("openssl", "enc", "-aes-256-cbc", "-pbkdf2", "-iter", "200000", "-salt", "-pass", f"file:{key}", "-in", raw, "-out", os.path.join(tmp, "data.bin"))
    pub = os.environ.get("BK_REC_PUB", REC_PUB)
    run("openssl", "pkeyutl", "-encrypt", "-pubin", "-inkey", pub, "-pkeyopt", "rsa_padding_mode:oaep", "-pkeyopt", "rsa_oaep_md:sha256", "-in", key, "-out", os.path.join(tmp, "key.rec"))
    run("openssl", "enc", "-aes-256-cbc", "-pbkdf2", "-iter", "200000", "-salt", "-pass", "env:BK_CI_KEY", "-in", key, "-out", os.path.join(tmp, "key.ci"), env={**os.environ, "BK_CI_KEY": ci_key()})
    os.remove(key); os.remove(raw)
    json.dump(man, open(os.path.join(tmp, "manifest.json"), "w"), indent=1)
    os.makedirs(outdir, exist_ok=True)
    name = f"mucom50-backup-{now.strftime('%Y-%m-%d')}-{mode}.tar"
    with tarfile.open(os.path.join(outdir, name), "w") as t:
        for fn in ["manifest.json", "data.bin", "key.rec", "key.ci"]: t.add(os.path.join(tmp, fn), arcname=fn)
    json.dump(man, open(os.path.join(outdir, "manifest.json"), "w"), indent=1)
    print(f"backup {mode}: {n} docs → {name} ({os.path.getsize(os.path.join(outdir, name)) // 1024} KB)")
    return os.path.join(outdir, name), man

# ---------- الفك ----------
def open_bundle(path, code_file=None, use_sa=False):
    tmp = tempfile.mkdtemp()
    with tarfile.open(path) as t: t.extractall(tmp, filter="data")
    man = json.load(open(os.path.join(tmp, "manifest.json"))); key = os.path.join(tmp, "k")
    if use_sa:
        run("openssl", "enc", "-d", "-aes-256-cbc", "-pbkdf2", "-iter", "200000", "-pass", "env:BK_CI_KEY", "-in", os.path.join(tmp, "key.ci"), "-out", key, env={**os.environ, "BK_CI_KEY": ci_key()})
    else:
        priv = os.path.join(tmp, "p.pem")
        run("openssl", "pkey", "-in", os.environ.get("BK_REC_KEY", REC_KEY), "-passin", f"file:{code_file}", "-out", priv)
        run("openssl", "pkeyutl", "-decrypt", "-inkey", priv, "-pkeyopt", "rsa_padding_mode:oaep", "-pkeyopt", "rsa_oaep_md:sha256", "-in", os.path.join(tmp, "key.rec"), "-out", key)
        os.remove(priv)
    raw = os.path.join(tmp, "data.ndjson.gz")
    run("openssl", "enc", "-d", "-aes-256-cbc", "-pbkdf2", "-iter", "200000", "-pass", f"file:{key}", "-in", os.path.join(tmp, "data.bin"), "-out", raw)
    os.remove(key)
    got = hashlib.sha256(open(raw, "rb").read()).hexdigest()
    if got != man["sha256"]: raise SystemExit(f"⛔ البصمة ما تطابق — النسخة تالفة ({got[:12]} ≠ {man['sha256'][:12]})")
    return man, raw

def restore(path, only=None, prefix=None, apply=False, code_file=None, use_sa=False, project=None):
    man, raw = open_bundle(path, code_file, use_sa)
    db = client(project); todo = {}; batch = db.batch(); nb = 0; total = 0; size = 0
    with gzip.open(raw, "rt", encoding="utf-8") as f:
        for line in f:
            r = json.loads(line); p = r["p"]; top = p.split("/")[0]
            if only and top not in only and p.split("/")[-2] not in only: continue
            if prefix and not p.startswith(prefix): continue
            key = top if p.count("/") == 1 else f"*/{p.split('/')[-2]}"
            todo[key] = todo.get(key, 0) + 1; total += 1
            if apply:
                # الدفعة لازم تبقى تحت حد الطلب (~10MB) — الصور كبيرة، فنحسب الحجم مو بس العدد
                if nb and (nb >= 400 or size + len(line) > 4_000_000): batch.commit(); batch = db.batch(); nb = 0; size = 0
                batch.set(db.document(p), dec(r["d"], db)); nb += 1; size += len(line)
    if apply and nb: batch.commit()
    os.remove(raw)
    print(("✅ انكتب" if apply else "🔎 تجربة بدون كتابة —"), total, "وثيقة من نسخة", man["at"], man["mode"])
    for k in sorted(todo): print(f"   {k}: {todo[k]}")
    return todo

def tg(path):
    pv = client().document("config/private").get().to_dict() or {}
    tok, chat = (pv.get("tgToken") or "").strip(), str(pv.get("tgAdmin") or "").strip()
    if not tok or not chat: print("tg: ما مضبوط (tgToken/tgAdmin) — تخطّي"); return
    man = json.load(tarfile.open(path).extractfile("manifest.json"))
    import requests
    cap = (f"💾 نسخة احتياطية {('أسبوعية كاملة' if man['mode'] == 'weekly' else 'يومية')} — {man['at'][:10]}\n"
           f"{man['docs']} وثيقة · مشفّرة: تنفك برمز الاسترجاع بس. احتفظ بيها، لا تدزها لأحد.")
    with open(path, "rb") as f:
        r = requests.post(f"https://api.telegram.org/bot{tok}/sendDocument", data={"chat_id": chat, "caption": cap}, files={"document": (os.path.basename(path), f)}, timeout=120)
    print("tg:", r.status_code, (r.json().get("description") or "ok") if r.headers.get("content-type", "").startswith("application/json") else "")

if __name__ == "__main__":
    a = sys.argv[1:]
    opt = lambda k: (a[a.index(k) + 1] if k in a else None)
    if a[0] == "backup": backup(a[1], a[2])
    elif a[0] == "verify":
        man, raw = open_bundle(a[1], opt("--code-file"), "--sa-key" in a); os.remove(raw); print("✅ النسخة سليمة وتنفك:", man["docs"], "وثيقة", man["mode"], man["at"])
    elif a[0] == "tg": tg(a[1])
    elif a[0] == "restore":
        restore(a[1], set(opt("--only").split(",")) if opt("--only") else None, opt("--prefix"), "--apply" in a, opt("--code-file"), "--sa-key" in a, opt("--project"))
