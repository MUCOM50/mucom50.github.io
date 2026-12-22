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
import os, sys, json, base64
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
    kd = firestore.client().document("config/ckey").get().to_dict() or {}
    if not kd.get("k"): sys.exit("ماكو مفتاح محتوى")
    aes = AESGCM(base64.b64decode(kd["k"]))
    rule = {"match": req.get("match") or [], "not": req.get("not") or []}
    T = DA.targets(aes, {"subjects": [rule], "rest": False})
    os.makedirs("out", exist_ok=True)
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
