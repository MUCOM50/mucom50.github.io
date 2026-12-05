# 📚 قائمة محاضرات المرحلة (عنوان، نظري/عملي، القسم، روابط الملزمة) — للمطوّر بس (النتيجة تتشفّر)
import os, json, re
import firebase_admin
from firebase_admin import credentials, firestore
firebase_admin.initialize_app(credentials.Certificate(json.loads(os.environ["SA"]))); db = firestore.client()
subs = {d.id: d.to_dict() or {} for d in db.collection("subjects").stream()}
out = {"subjects": {k: {"name": v.get("name"), "stage": v.get("stage"), "sections": v.get("sections")} for k, v in subs.items()}, "lec": []}
for d in db.collection("lectures").stream():
    x = d.to_dict() or {}
    s = subs.get(x.get("subject"), {})
    if s.get("stage") not in (3, "3"): continue
    links = []
    for l in x.get("links") or []:
        u = l if isinstance(l, str) else (l.get("url") or "")
        m = re.search(r"/d/([\w-]{20,})|[?&]id=([\w-]{20,})", u)
        links.append({"u": u[:200], "id": (m.group(1) or m.group(2)) if m else ""})
    out["lec"].append({"id": d.id, "s": s.get("name"), "k": x.get("kind"), "sec": x.get("section"), "n": x.get("number"), "t": x.get("title"), "links": links})
idx = db.document("qbank/_index").get().to_dict() or {}
out["qidx"] = {k: {b: {"kind": v.get("kind"), "section": v.get("section"), "n": v.get("n")} for b, v in ((s or {}).get("b") or {}).items()} for k, s in (idx.get("subjects") or {}).items()}
os.makedirs(os.environ["OUT"], exist_ok=True); json.dump(out, open(os.path.join(os.environ["OUT"], "lec.json"), "w"), ensure_ascii=False, indent=0, default=str)
print("lectures:", len(out["lec"]), "| subjects:", len(subs))
