# 🧽 بيانات Firestore لـ 🧱 لوحة الدفعة (pix) — انشالت من المنصة، وحسن وافق على المسح (2026-12-11: «نظّفه كله»)
#   بـ commit على .github/cleanup/request.json بس: {"action": "pix-firestore", "at": "<وقت UTC>"} (طلب قديم ما يشتغل)
#   يمسح كل وثائق pix وكل اللي تحتها (b/board، u/{uid}) ويتأكد. السجل أعداد بس — ولا اسم ولا معرّف.
import json, os, sys
from datetime import datetime, timezone

ROOT = os.environ.get("GITHUB_WORKSPACE", ".")
REQ = json.load(open(os.path.join(ROOT, ".github/cleanup/request.json"), encoding="utf-8"))
try: age = (datetime.now(timezone.utc) - datetime.fromisoformat(str(REQ.get("at", "")).replace("Z", "+00:00"))).total_seconds()
except Exception: age = 1e9
if REQ.get("action") != "pix-firestore": print("⛔ أمر غير معروف — ما لمست شي"); sys.exit(1)
if not (-300 <= age <= 1800): print("⛔ الطلب قديم أو بدون وقت (at) — ما لمست شي"); sys.exit(1)

import firebase_admin
from firebase_admin import credentials, firestore
info = json.loads(os.environ["SA"]); firebase_admin.initialize_app(credentials.Certificate(info)); db = firestore.client()

def census():
    docs, subs = 0, {}
    for d in db.collection("pix").list_documents():
        if d.get().exists: docs += 1
        for c in d.collections():
            subs[c.id] = subs.get(c.id, 0) + len(list(c.list_documents()))
    return docs, subs
d0, s0 = census()
print(f"قبل: وثائق pix {d0} · " + (" · ".join(f"{k}: {v}" for k, v in sorted(s0.items())) or "ماكو تحتها شي"))
n = db.recursive_delete(db.collection("pix")) if (d0 or any(s0.values())) else 0
d1, s1 = census()
ok = not d1 and not any(s1.values())
print(("🧽 " if ok else "⛔ ") + f"انمسح {n} وثيقة من Firestore (pix)" + ("" if ok else f" — بعد اكو بقايا ({d1})!"))
sys.exit(0 if ok else 1)
