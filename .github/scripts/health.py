# 🩺 صحة المنصة — يشتغل كل ساعة من GitHub Actions (health.yml)
#  1) استهلاك Firestore اليوم (قراءة/كتابة/حذف) من Cloud Monitoring — إذا الحساب عنده صلاحية
#  2) الأخطاء اللي صارت بتلفونات الطلبة (diag) → ملخص للممثل على التلگرام إذا اكو شي جديد
#  3) تنبيه إذا الاستهلاك قرّب من حد الخطة المجانية
#  النتيجة تنكتب بـ config/health ويشوفها الكادر بلوحة «🩺 صحة المنصة»
import os, json, urllib.request, urllib.parse
from datetime import datetime, timezone, timedelta
from zoneinfo import ZoneInfo
import firebase_admin
from firebase_admin import credentials, firestore

info = json.loads(os.environ["SA"])
firebase_admin.initialize_app(credentials.Certificate(info))
db = firestore.client()
now = datetime.now(timezone.utc)
LIMITS = {"read": 50000, "write": 20000, "delete": 20000}

# ---------- 1) الاستهلاك (اليوم يبدي منتصف الليل بتوقيت المحيط الهادي = 11:00 صباحاً ببغداد) ----------
usage, uerr = None, ""
try:
    from google.oauth2 import service_account
    from google.auth.transport.requests import AuthorizedSession
    cr = service_account.Credentials.from_service_account_info(info, scopes=["https://www.googleapis.com/auth/monitoring.read"])
    ses = AuthorizedSession(cr)
    pt = now.astimezone(ZoneInfo("America/Los_Angeles"))
    start = pt.replace(hour=0, minute=0, second=0, microsecond=0).astimezone(timezone.utc)
    usage = {"since": start.isoformat()}
    for k in ("read", "write", "delete"):
        r = ses.get(f"https://monitoring.googleapis.com/v3/projects/{info['project_id']}/timeSeries", params={
            "filter": f'metric.type="firestore.googleapis.com/document/{k}_count"',
            "interval.startTime": start.isoformat().replace("+00:00", "Z"), "interval.endTime": now.isoformat().replace("+00:00", "Z"),
            "aggregation.alignmentPeriod": f"{max(60, int((now - start).total_seconds()))}s",
            "aggregation.perSeriesAligner": "ALIGN_SUM", "aggregation.crossSeriesReducer": "REDUCE_SUM"}, timeout=30)
        if r.status_code != 200: raise RuntimeError(f"{r.status_code} {r.text[:160]}")
        ts = r.json().get("timeSeries") or []
        usage[k] = int(sum(int(p["value"].get("int64Value", 0)) for t in ts for p in t.get("points", [])))
    print("usage", usage)
except Exception as e:
    uerr = str(e)[:200]; usage = None
    print("usage unavailable:", uerr.replace("{", "(").replace("}", ")").replace('"', "'"), "| sa:", info.get("client_email", "").split("@")[0][:30])

# ---------- 2) أخطاء تلفونات الطلبة ----------
href = db.document("config/health"); H = href.get().to_dict() or {}
last = H.get("diagAt") or (now - timedelta(hours=1))
errs = []
try:
    errs = [d.to_dict() | {"id": d.id} for d in db.collection("diag").where("at", ">", last).order_by("at").limit(300).stream()]
except Exception as e:
    print("diag read:", e)
groups = {}
for e in errs:
    k = (e.get("kind", "err"), (e.get("msg") or "")[:120])
    g = groups.setdefault(k, {"n": 0, "users": set(), "src": e.get("src", ""), "tab": e.get("tab", ""), "ver": e.get("ver", "")})
    g["n"] += 1; g["users"].add(e.get("uid", ""))
# تنظيف: نحذف الأقدم من 7 أيام (دفعة صغيرة بكل تشغيل)
try:
    old = list(db.collection("diag").where("at", "<", now - timedelta(days=7)).limit(200).stream())
    if old:
        b = db.batch(); [b.delete(d.reference) for d in old]; b.commit(); print("diag cleaned", len(old))
except Exception as e:
    print("diag clean:", e)

# ---------- 3) تنبيه الممثل ----------
pv = db.document("config/private").get().to_dict() or {}
tok, admin = (pv.get("tgToken") or "").strip(), str(pv.get("tgAdmin") or "").strip()
def dm(text):
    if not (tok and admin): return False
    try:
        body = json.dumps({"chat_id": admin, "text": text, "disable_web_page_preview": True}).encode()
        urllib.request.urlopen(urllib.request.Request(f"https://api.telegram.org/bot{tok}/sendMessage", data=body, headers={"Content-Type": "application/json"}), timeout=20)
        return True
    except Exception as e:
        print("dm failed", e); return False

lines = []
quota = {k: n for k, n in groups.items() if k[0] == "quota"}
bugs = {k: n for k, n in groups.items() if k[0] != "quota"}
if quota:
    n = len(set().union(*[g["users"] for g in quota.values()]))
    lines.append(f"⚡ {n} طالب واجهوا ضغط بالمنصة (السيرفر ما رد / الحصة اليومية خلصت). المنصة كمّلت تعرض المحفوظ بتلفوناتهم.")
for (kind, msg), g in sorted(bugs.items(), key=lambda kv: -kv[1]["n"])[:6]:
    lines.append(f"🐞 {msg}\n   × {g['n']} مرة · {len(g['users'])} طالب · خانة {g['tab'] or '—'} · {g['src'][:80]}")
day = now.astimezone(ZoneInfo("America/Los_Angeles")).strftime("%Y-%m-%d")
warned = dict(H.get("warned") or {})
if usage:
    for k, lim in LIMITS.items():
        pct = usage.get(k, 0) / lim
        lvl = 90 if pct >= .9 else 70 if pct >= .7 else 0
        if lvl and warned.get(f"{day}:{k}", 0) < lvl:
            lines.insert(0, f"📊 استهلاك {'القراءة' if k == 'read' else 'الكتابة' if k == 'write' else 'الحذف'} اليوم وصل {int(pct * 100)}% ({usage[k]:,} من {lim:,}). يتجدد الساعة 11:00 صباحاً ببغداد.")
            warned[f"{day}:{k}"] = lvl
if lines:
    dm("🩺 صحة منصة MUCOM 50\n\n" + "\n\n".join(lines) + "\n\nالتفاصيل: الإدارة ← 🩺 صحة المنصة")

top = [{"kind": k[0], "msg": k[1], "n": g["n"], "users": len(g["users"]), "src": g["src"][:120], "tab": g["tab"], "ver": g["ver"]} for k, g in sorted(groups.items(), key=lambda kv: -kv[1]["n"])[:12]]
recent = (H.get("recent") or [])
if top: recent = (top + recent)[:20]
warned = {k: v for k, v in warned.items() if k.startswith(day)}
# آخر نشر للتلگرام (config/push ما ينقرا من تلفون الكادر، فننسخ الحالة هنا)
tgs = {}
try:
    pp = db.document("config/push").get().to_dict() or {}
    if pp.get("tgLast"): tgs = {"last": pp.get("tgLast"), "ok": bool(pp.get("tgLastOk", True)), "err": str(pp.get("tgLastErr") or "")[:200]}
except Exception as e:
    print("push state:", e)
href.set({"at": now, "usage": usage, "usageErr": uerr, "tg": tgs or None, "limits": LIMITS, "diagAt": (errs[-1]["at"] if errs else last),
          "lastHour": top, "recent": recent, "warned": warned}, merge=True)
print("health ok", len(errs), "errors")
