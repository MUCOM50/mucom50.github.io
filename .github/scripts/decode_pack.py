#!/usr/bin/env python3
# 📘 أداة DECODE المحلية (محادثة «DECODE» — .github/DECODE.md). تشتغل بجهاز اللي يكتب الملزمة، مو بالـ Actions:
#   check  <pkg.json>                      يفحص صيغة الحزمة (v1) ويطبع ملخص
#   qc     <pkg.json> <source.pdf>         المرحلة 7: يطابق كل كلمة إنگليزية بالمصدر ويا نص الـ PDF نفسه (pdftotext)
#                                          + يحسب بصمة الـ PDF (src.sha) وعدد صفحاته ويحدّثها بالحزمة
#   draft  <pkg.json> [--key K]            يشفّر المسودة ← __/dcd/<id>.enc ويطبع رابط المراجعة (#decode=<id>.<مفتاح>)
#                                          المفتاح عشوائي إذا ما انطى — ينحفظ عند الكاتب بس، ما ينحط بالمستودع
#   seal   <publish.json>                  المرحلة 8: {"items":[{"id","k","ok":{"at","by"}}]} ← .github/import/decode.enc
#                                          (مختوم بمفتاح qimport العام؛ ينفك بس بـ decode.py داخل الـ Action). يحسب h (بصمة المسودة)
#                                          لكل ملزمة، فأي تعديل بعد الموافقة ما ينشر لحد موافقة جديدة.
import base64, hashlib, json, os, re, subprocess, sys
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey, X25519PublicKey
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives import hashes, serialization

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
IMPORT_PUB = "kBa752oPaMTdNcpYjiJRL+X0zvXFhGUVqu5C0V5xqFI="   # المفتاح العام اللي يطبعه workflow qimport (نفس الخاص المشتق من FIREBASE_SA)
ID = re.compile(r"^[a-z0-9][a-z0-9-]{1,58}$")
B64U = lambda b: base64.urlsafe_b64encode(b).decode().rstrip("=")
UB64 = lambda s: base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))
EN_KINDS = {"h", "h4", "p", "ul", "ol", "tbl", "fig", "note"}
AR_KINDS = {"h", "h4", "p", "ul", "ol", "tbl", "key", "mech", "trap", "clin", "ext", "note"}
SEC = {"integ", "hy", "cmp", "mem", "trap", "recall", "mcq"}

def die(m): print("❌", m); sys.exit(1)
def load(p): return json.load(open(p, encoding="utf-8"))

def check(P, quiet=False):
    err = []
    if P.get("v") != 1: err.append("v لازم 1")
    if not ID.match(str(P.get("id", ""))): err.append("id: حروف صغيرة وأرقام و-")
    for k in ("title", "subj"):
        if not str(P.get(k, "")).strip(): err.append(f"{k} فارغ")
    src = P.get("src") or {}
    if not src.get("fid"): err.append("src.fid (ملف درايف المعتمد) ناقص")
    L = P.get("lecture")
    if not isinstance(L, list) or not L: err.append("lecture فارغ")
    seen = set()
    for i, pg in enumerate(L or []):
        p = pg.get("p")
        if not isinstance(p, int) or p < 1: err.append(f"lecture[{i}].p لازم رقم صفحة")
        if p in seen: err.append(f"صفحة {p} مكررة")
        seen.add(p)
        for side, kinds in (("en", EN_KINDS), ("ar", AR_KINDS)):
            for j, b in enumerate(pg.get(side) or []):
                ks = set(b) & kinds
                if len(ks) != 1: err.append(f"ص {p} {side}[{j}]: نوع واحد من {sorted(kinds)}")
                if "fig" in b and not (isinstance(b["fig"], list) and len(b["fig"]) == 4 and all(isinstance(v, (int, float)) and 0 <= v <= 1 for v in b["fig"]) and b["fig"][0] < b["fig"][2] and b["fig"][1] < b["fig"][3]):
                    err.append(f"ص {p} fig لازم [x0,y0,x1,y1] بين 0 و 1")
        if "t" in pg and not (isinstance(pg["t"], str) and pg["t"].strip()): err.append(f"ص {p}: t (عنوان التنقّل) لازم نص")
        if not pg.get("orig") and not pg.get("en"): err.append(f"ص {p}: ماكو مصدر إنگليزي (وما معلّمة orig)")
        if not pg.get("ar"): err.append(f"ص {p}: ماكو شرح عراقي")
        r = pg.get("recall")
        if r is not None and not (isinstance(r, dict) and r.get("q") and r.get("a")): err.append(f"ص {p}: recall لازم q و a")
    for s in ((P.get("review") or {}).get("sections") or []):
        if s.get("t") not in SEC: err.append(f"review: نوع قسم {s.get('t')} مو معروف")
        if s.get("t") == "mcq":
            for q in s.get("items") or []:
                o = q.get("o")
                if not (isinstance(o, list) and 2 <= len(o) <= 6 and isinstance(q.get("a"), int) and 0 <= q["a"] < len(o) and q.get("q")): err.append(f"mcq ناقص: {str(q.get('q'))[:40]}")
                if q.get("p") is not None and q["p"] not in seen: err.append(f"mcq يأشّر على صفحة {q['p']} مو موجودة")
    if err: die("الحزمة بيها مشاكل:\n  - " + "\n  - ".join(err))
    if not quiet:
        n_ar = sum(len(pg.get("ar") or []) for pg in L); n_fig = sum(1 for pg in L for b in pg.get("en") or [] if "fig" in b)
        rv = (P.get("review") or {}).get("sections") or []
        print(f"✓ {P['id']}: {len(L)} صفحة · {n_ar} قطعة شرح · {n_fig} صورة · ملف المراجعة {len(rv)} قسم")

# ---------- المرحلة 7: مطابقة المصدر حرفياً ----------
TOK = re.compile(r"[A-Za-z][A-Za-z0-9'’]*|\d+(?:\.\d+)?")   # الشارحة (-) فاصل: «disease-\nmodifying» بالـ PDF = «disease-modifying»
def toks(s): return [t.lower().replace("’", "'") for t in TOK.findall(s or "")]
def en_text(pg):
    out = []
    for b in pg.get("en") or []:
        for k in ("h", "h4", "p"):   # note = ملاحظة الكاتب (توثيق تصحيح)، مو من المصدر
            if k in b: out.append(b[k])
        for k in ("ul", "ol"):
            for i, x in enumerate(b.get(k) or [], 1):   # الـ ol ترقّم وحدها (1. 2. …) — الرقم جزء من نص المصدر
                out.append((f"{i} " if k == "ol" else "") + (x if isinstance(x, str) else " ".join([x.get("t", "")] + list(x.get("sub") or []))))
        for r in b.get("tbl") or []: out.extend(str(c) for c in r)
        if "fig" in b and b.get("cap"): out.append(b["cap"])
    return re.sub(r"\*\*", "", " ".join(out))
def qc(P, pdf):
    raw = open(pdf, "rb").read(); sha = hashlib.sha256(raw).hexdigest()
    n = int(re.search(r"Pages:\s+(\d+)", subprocess.run(["pdfinfo", pdf], capture_output=True, text=True).stdout).group(1))
    P.setdefault("src", {}).update({"sha": sha, "pages": n})
    total_miss, total_src, rows = 0, 0, []
    for pg in P["lecture"]:
        if pg.get("orig"): continue
        p = pg["p"]
        src = subprocess.run(["pdftotext", "-f", str(p), "-l", str(p), "-layout", pdf, "-"], capture_output=True, text=True).stdout
        S, E = toks(src), toks(en_text(pg))
        from collections import Counter
        cs, ce = Counter(S), Counter(E)
        miss = {t: c - ce[t] for t, c in cs.items() if c > ce[t]}
        extra = {t: c - cs[t] for t, c in ce.items() if c > cs[t]}
        m = sum(miss.values()); total_miss += m; total_src += len(S)
        rows.append((p, len(S), m, sorted(miss)[:12], sorted(extra)[:12]))
    print(f"📄 المصدر: {n} صفحة · sha {sha[:12]}…")
    for p, ns, m, miss, extra in rows:
        flag = "✓" if m == 0 and not extra else "⚠️"
        print(f"  {flag} ص {p}: {ns} كلمة بالمصدر · ناقص {m}" + (f" {miss}" if miss else "") + (f" · زايد {extra}" if extra else ""))
    flags = [{"p": p, "miss": miss, "extra": extra} for p, ns, m, miss, extra in rows if m or extra]
    P["qc"] = {"src_words": total_src, "missing": total_miss, "pages": len(rows), "flags": flags, "sha": sha[:12]}
    for f in flags:   # الكاتب يشوف الملاحظات الموثّقة جنب كل فرق
        notes = [b["note"] for pg in P["lecture"] if pg["p"] == f["p"] for b in pg.get("en") or [] if "note" in b]
        print(f"  📝 ص {f['p']}: " + (" | ".join(notes) if notes else "⚠️ فرق بدون ملاحظة موثّقة"))
    print(f"المجموع: ناقص {total_miss} من {total_src} كلمة")
    return P

# ---------- المسودة ----------
def draft(P, key=None):
    check(P, quiet=True)
    k = UB64(key) if key else os.urandom(32)
    if len(k) != 32: die("المفتاح لازم 32 بايت (base64url)")
    iv = os.urandom(12)
    ct = AESGCM(k).encrypt(iv, json.dumps(P, ensure_ascii=False, separators=(",", ":")).encode(), None)
    os.makedirs(os.path.join(ROOT, "__/dcd"), exist_ok=True)
    out = os.path.join(ROOT, "__/dcd", P["id"] + ".enc")
    open(out, "w").write(base64.b64encode(iv + ct).decode())
    print(f"✓ {os.path.relpath(out, ROOT)} ({os.path.getsize(out)} بايت)")
    print(f"🔗 رابط المراجعة (للكادر — لا تنشره): https://mucom50.github.io/#decode={P['id']}.{B64U(k)}")
    return B64U(k)

# ---------- المرحلة 8: طلب النشر المختوم ----------
def seal(req):
    items = []
    for it in req.get("items") or []:
        if not ID.match(it.get("id", "")) or not it.get("k"): die(f"عنصر ناقص: {it}")
        f = os.path.join(ROOT, "__/dcd", it["id"] + ".enc")
        if not os.path.exists(f): die(f"المسودة مو موجودة: {f}")
        txt = open(f).read().strip()
        b = base64.b64decode(txt); AESGCM(UB64(it["k"])).decrypt(b[:12], b[12:], None)   # المفتاح يفتحها فعلاً
        ok = it.get("ok") or {}
        if not ok.get("at") or not ok.get("by"): die(f"{it['id']}: الموافقة (ok.at, ok.by) ناقصة — المرحلة 8")
        items.append({"id": it["id"], "k": it["k"], "h": hashlib.sha256(txt.encode()).hexdigest(), "ok": {"at": ok["at"], "by": ok["by"]}})
    body = json.dumps({"v": 1, "items": items}, ensure_ascii=False).encode()
    e = X25519PrivateKey.generate(); shared = e.exchange(X25519PublicKey.from_public_bytes(base64.b64decode(IMPORT_PUB)))
    key = HKDF(algorithm=hashes.SHA256(), length=32, salt=None, info=b"mucom50-decode").derive(shared)
    n = os.urandom(12); c = AESGCM(key).encrypt(n, body, b"mucom50-decode")
    epk = e.public_key().public_bytes(serialization.Encoding.Raw, serialization.PublicFormat.Raw)
    os.makedirs(os.path.join(ROOT, ".github/import"), exist_ok=True)
    out = os.path.join(ROOT, ".github/import/decode.enc")
    json.dump({"epk": base64.b64encode(epk).decode(), "n": base64.b64encode(n).decode(), "c": base64.b64encode(c).decode()}, open(out, "w"))
    print(f"✓ {os.path.relpath(out, ROOT)}: {len(items)} ملزمة معتمدة للنشر")

if __name__ == "__main__":
    a = sys.argv[1:]
    if not a: print(__doc__ or open(__file__).read().split("import")[0]); sys.exit(0)
    cmd = a[0]
    if cmd == "check": check(load(a[1]))
    elif cmd == "qc":
        P = qc(load(a[1]), a[2]); json.dump(P, open(a[1], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    elif cmd == "draft": draft(load(a[1]), a[a.index("--key") + 1] if "--key" in a else None)
    elif cmd == "seal": seal(load(a[1]))
    else: die("أمر مو معروف")
