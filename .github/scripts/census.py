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
# 🔐 الجلسات (طلب حسن 2026-12-09: «ليش يطلعنا تسجيل خروج؟») — أعداد بس، بلا أسماء ولا إيميلات
#   Firebase Auth: وقت إنشاء الحساب، آخر دخول (Google من جديد)، آخر تجديد للجلسة. دخول جديد لحساب قديم = الجلسة ضاعت بجهازه (أو جهاز جديد)
try:
    from firebase_admin import auth as fauth
    nowms = int(datetime.now(timezone.utc).timestamp() * 1000); D = 86400000
    ap = {d.id: (d.to_dict() or {}) for d in U.select(["status", "role"]).stream()}
    A = []
    for u in fauth.list_users().iterate_all():
        m = u.user_metadata
        A.append({"c": m.creation_timestamp or 0, "s": m.last_sign_in_timestamp or 0, "r": getattr(m, "last_refresh_timestamp", None) or 0,
                  "ok": (ap.get(u.uid) or {}).get("status") == "approved", "staff": (ap.get(u.uid) or {}).get("role") in ("admin", "assistant"), "dis": u.disabled})
    bag = lambda ms: datetime.fromtimestamp((ms + 3 * 3600000) / 1000, timezone.utc).strftime("%m-%d")  # يوم بغداد
    act = [a for a in A if a["ok"] and a["r"] >= nowms - 7 * D]
    days = {}
    for a in A:
        if not a["ok"] or a["s"] < nowms - 14 * D: continue
        k = bag(a["s"]); x = days.setdefault(k, {"signin": 0, "oldAcct": 0})
        x["signin"] += 1
        if a["s"] - a["c"] > 2 * D: x["oldAcct"] += 1  # حساب عمره أكثر من يومين ورجع سجّل دخول
    out["auth"] = {
        "users": len(A), "approved": sum(a["ok"] for a in A), "disabled": sum(a["dis"] for a in A),
        "active7": len(act),
        "active7_signin7": sum(a["s"] >= nowms - 7 * D for a in act),
        "active7_old_signin7": sum(a["s"] >= nowms - 7 * D and a["s"] - a["c"] > 7 * D for a in act),
        "active7_signin2": sum(a["s"] >= nowms - 2 * D for a in act),
        "signinByDay": dict(sorted(days.items())),
        "staffSignin": sorted(bag(a["s"]) + " " + datetime.fromtimestamp((a["s"] + 3 * 3600000) / 1000, timezone.utc).strftime("%H:%M") for a in A if a["staff"]),
    }
except Exception as e:
    out["auth"] = {"err": str(e)[:200]}
# 🩺 أخطاء التلفونات آخر 7 أيام (diag): مجمّعة حسب النوع والرسالة — تبين إذا اكو أخطاء تخزين أو دخول
try:
    from collections import Counter
    since = datetime.now(timezone.utc).timestamp() - 7 * 86400
    dg = [d.to_dict() or {} for d in db.collection("diag").order_by("at", direction=firestore.Query.DESCENDING).limit(300).stream()]
    dg = [x for x in dg if getattr(x.get("at"), "timestamp", lambda: 0)() >= since]
    out["diag7"] = {"n": len(dg), "top": [f"{n}× {k}" for k, n in Counter(f"{x.get('kind')} | {str(x.get('msg'))[:90]} | {x.get('src')}" for x in dg).most_common(25)],
                    "ua": [f"{n}× {k}" for k, n in Counter(str(x.get("ua"))[:60] for x in dg).most_common(8)]}
except Exception as e:
    out["diag7"] = {"err": str(e)[:200]}
pub = db.document("config/public").get().to_dict() or {}
out["configPublicKeys"] = sorted(pub.keys())
os.makedirs(sys.argv[1], exist_ok=True)
json.dump(out, open(os.path.join(sys.argv[1], "census.json"), "w"), ensure_ascii=False, indent=1)
tot = sum(v for v in out["top"].values() if isinstance(v, int)) + sum(v for v in out["groups"].values() if isinstance(v, int))
print("collections:", len(tops), "| docs (approx):", tot, "| staff:", len(out["staff"]), "| auth users:", (out.get("auth") or {}).get("users"))
