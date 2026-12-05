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

# نص الملازم نفسها (حتى كل سؤال يتطابق ويه ملزمته) — كله داخل النتيجة المشفّرة، والسجل أعداد بس
import requests, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor
ids = sorted({l["id"] for x in out["lec"] for l in x["links"] if l["id"]})
T = os.path.join(os.environ["OUT"], "txt"); os.makedirs(T, exist_ok=True)
def grab(i):
    try:
        r = requests.get(f"https://drive.usercontent.google.com/download?id={i}&export=download&confirm=t", timeout=120, stream=True)
        b = b""
        for ch in r.iter_content(1 << 20):
            b += ch
            if len(b) > 90 << 20: return i, "big", 0
        if not b.startswith(b"%PDF"): return i, ("zip" if b[:2] == b"PK" else "notpdf"), len(b)
        with tempfile.NamedTemporaryFile(suffix=".pdf") as f:
            f.write(b); f.flush()
            subprocess.run(["pdftotext", "-enc", "UTF-8", f.name, os.path.join(T, i + ".txt")], timeout=120, check=True)
        n = len(open(os.path.join(T, i + ".txt"), encoding="utf-8", errors="ignore").read().strip())
        return i, ("ok" if n > 300 else "scan"), n
    except Exception as e:
        return i, "err:" + type(e).__name__, 0
with ThreadPoolExecutor(8) as ex: res = list(ex.map(grab, ids))
json.dump({i: [st, n] for i, st, n in res}, open(os.path.join(os.environ["OUT"], "txt.json"), "w"))
from collections import Counter
print("handouts:", len(ids), "|", dict(Counter(st.split(":")[0] for _, st, _ in res)))
