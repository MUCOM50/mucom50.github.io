#!/usr/bin/env python3
"""📦 «جيب الملازم» (🎓 وضع الامتحان — حسن 22/12: «الملازم كلها مرفوعة للمنصة، اخذها من هناك»).

ملازم مادة وحدة من المنصة (نفس محاضراتها ونفس ملفات درايف اللي يفتحها الطالب) ← مشفّرة لمحادثة الكتابة بس.
- الطلب `.github/handouts/request.json` = {"pub": "<X25519 عام، base64>", "match": ["pharm"], "not": ["lab"]}
  ماكو أسرار بالطلب: المفتاح العام بس، والخاص يبقى عند المحادثة اللي طلبت (ولا ينحط بالمستودع).
- القراءة: `config/ckey` (قراءة وحدة — مفتاح قائمة المحاضرات المشفّرة `__/c/lec/*.enc`) + تنزيل درايف بصلاحية قراءة بس
  (نفس `decode_auto.drive_bytes`).
- الناتج: كل ملزمة ملف `out/NN.json` مختوم بـ `seal_for` (X25519 + AES-GCM) — ينفك بس بالمفتاح الخاص.
  الـ workflow يدزّها لفرع مؤقت `handouts` (ثوب واحد بلا تاريخ)، والمحادثة تمسحه بعد ما تاخذها.
- السجل: عدد وحجم وطرق التنزيل بس — ولا عنوان ولا رابط ولا نص.
"""
import os, re, sys, json, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import decode_auto as DA


def main():
    req = json.load(open(DA.J(".github", "handouts", "request.json"), encoding="utf-8"))
    pub = str(req.get("pub") or "")
    if len(base64.b64decode(pub)) != 32: sys.exit("المفتاح العام مو X25519")
    import firebase_admin
    from firebase_admin import credentials, firestore
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    firebase_admin.initialize_app(credentials.Certificate(json.loads(os.environ["SA"])))
    os.makedirs("out", exist_ok=True)
    kd = {} if req.get("docs") else (firestore.client().document("config/ckey").get().to_dict() or {})
    if not kd.get("k") and not req.get("docs"): sys.exit("ماكو مفتاح محتوى")
    if req.get("docs"):   # 🔎 «docs»: مراجعة محتوى وضع الامتحان وشرحه/ترجمته الجاهزة (_px_… و_eli_…) — وثائق دراسة بس، مختومة، والسجل عدد بس
        out = {}
        for d in list(req["docs"])[:6]:
            if not re.fullmatch(r"_(?:px|eli)_[\w.]{1,60}", str(d)): sys.exit("وثيقة مو مسموحة")
            out[d] = firestore.client().document("qbank/" + d).get().to_dict() or {}
        json.dump(DA.seal_for(pub, {"docs": json.loads(json.dumps(out, default=str))}), open("out/000.json", "w"))
        print(f"🔎 {len(out)} وثيقة · فارغة {sum(1 for x in out.values() if not x)}"); return
    aes = AESGCM(base64.b64decode(kd["k"]))
    rule = {"match": req.get("match") or [], "not": req.get("not") or []}
    os.makedirs("out", exist_ok=True)
    if req.get("list"):   # 📋 «list»: كل محاضرات المادة (حتى اللي بلا ملف أو ملفها ما ينزل) — بلا روابط: نوع الرابط وهل ينزل وأول بايتاته بس
        subs = DA.unseal(aes, DA.J("__/c/subs.enc")); low = lambda s: (str(s.get("name", "")) + " " + str(s.get("id", ""))).lower()
        out, bad = [], 0
        for s in subs:
            if not any(str(m).lower() in low(s) for m in rule["match"]) or any(str(x).lower() in low(s) for x in rule["not"]): continue
            f = DA.J("__/c/lec", __import__("re").sub(r"[^A-Za-z0-9_-]", "_", s["id"]) + ".enc")
            for l in (DA.unseal(aes, f) if os.path.exists(f) else []):
                ln = []
                for x in l.get("links") or []:
                    u = str((x or {}).get("url", "")); m = DA.DRV.search(u); r = {"label": str((x or {}).get("label", ""))[:40], "drive": bool(m), "host": u.split("/")[2] if u.count("/") > 2 else ""}
                    if m:
                        try: b = DA.drive_bytes(m.group(1)); r.update(ok=True, kb=len(b) // 1024, head=b[:8].hex())
                        except Exception as e: r.update(ok=False, err=str(getattr(e, "code", "") or type(e).__name__)[:20]); bad += 1
                    ln.append(r)
                out.append({"subj": s.get("name") or s["id"], **{k: l.get(k) for k in ("id", "title", "section", "kind", "number", "numTo", "order", "date", "target", "hidden")}, "links": ln})
        json.dump(DA.seal_for(pub, {"list": out}), open("out/000.json", "w"))
        print(f"📋 {len(out)} محاضرة · روابط درايف ما تنزل {bad}"); return
    T = DA.targets(aes, {"subjects": [rule], "rest": False})
    n = size = miss = 0
    for subj, lec, fid in T:
        try: pdf = DA.drive_bytes(fid)
        except Exception: miss += 1; continue
        n += 1; size += len(pdf)
        box = {"subj": subj, "lec": {k: v for k, v in lec.items() if k != "links"}, "fid": fid, "pdf": base64.b64encode(pdf).decode()}
        json.dump(DA.seal_for(pub, box), open(f"out/{n:03d}.json", "w"))
    print(f"📦 {n} ملزمة · {size / 1e6:.1f} MB · ما نزلت {miss} · الطرق {DA.OKW} · الأخطاء {DA.CODES}")
    if not n: sys.exit(1)


if __name__ == "__main__":
    main()
