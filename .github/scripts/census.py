# 📊 جرد Firestore (قراءة فقط): عدد الوثائق بكل قسم + تقدير حجم الصور + حسابات الكادر
# الكلفة: عدّ = قراءة وحدة لكل 1000 وثيقة، وعينة صغيرة للحجم، وقائمة الكادر بس (آخر تشغيل يدوي: 2026-12-07)
import json, os, sys
from datetime import datetime, timezone
import firebase_admin
from firebase_admin import credentials, firestore
firebase_admin.initialize_app(credentials.Certificate(json.loads(os.environ["SA"])))
db = firestore.client()
out = {"at": datetime.now(timezone.utc).isoformat(), "top": {}, "groups": {}, "size": {}, "users": {}, "staff": []}
def cnt(q):
    try: return q.count().get()[0][0].value
    except Exception as e: return f"err:{str(e)[:60]}"
tops = sorted(c.id for c in db.collections())
for c in tops: out["top"][c] = cnt(db.collection(c))
for g in ["tokens", "done", "notes", "saved", "meta", "reads", "reacts", "rows", "contribs", "votes", "m", "u"]:
    out["groups"][g] = cnt(db.collection_group(g))
# تقدير الحجم للأقسام الثقيلة (عينة 15 وثيقة)
for c in ["nimg", "hubpicd", "annimg", "hubpics", "qbank", "lectures", "announcements", "questions", "diag"]:
    if c not in out["top"] or not isinstance(out["top"][c], int) or not out["top"][c]: continue
    docs = list(db.collection(c).limit(15).stream())
    avg = sum(len(json.dumps(d.to_dict(), default=str)) for d in docs) / max(1, len(docs))
    out["size"][c] = {"n": out["top"][c], "avgKB": round(avg / 1024, 1), "estMB": round(out["top"][c] * avg / 1048576, 1)}
U = db.collection("users")
for st in ["approved", "pending", "rejected"]: out["users"][st] = cnt(U.where("status", "==", st))
for r in ["admin", "assistant", "leader"]:
    for d in U.where("role", "==", r).stream():
        x = d.to_dict() or {}
        out["staff"].append({"role": r, "name": x.get("officialName") or x.get("name"), "status": x.get("status"), "code": x.get("code"),
                             "group": x.get("subgroup"), "leaderOf": x.get("leaderOf", ""), "emailDomain": (x.get("email") or "@").split("@")[-1], "uid": d.id[:6]})
pub = db.document("config/public").get().to_dict() or {}
out["configPublicKeys"] = sorted(pub.keys())
os.makedirs(sys.argv[1], exist_ok=True)
json.dump(out, open(os.path.join(sys.argv[1], "census.json"), "w"), ensure_ascii=False, indent=1)
tot = sum(v for v in out["top"].values() if isinstance(v, int)) + sum(v for v in out["groups"].values() if isinstance(v, int))
print("collections:", len(tops), "| docs (approx):", tot, "| staff:", len(out["staff"]))
