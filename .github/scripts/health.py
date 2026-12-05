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
# 📨 طريق التنبيه الاحتياطي (يشتغل حتى لو Firestore واقف): أسرار GitHub إذا مضبوطة، وإلا النسخة المشفّرة
#    .github/tg-alert.enc اللي يكتبها «فحص التلگرام» اليومي (tg_doctor.py) — مفتاحها مشتق من حساب الخدمة فما تنفك إلا هنا
ENV_TG = (os.environ.get("TG_TOKEN") or "").strip(), (os.environ.get("TG_CHAT") or "").strip()
def _tg_file():
    try:
        import base64, hashlib
        from cryptography.hazmat.primitives.ciphers.aead import AESGCM
        j = json.load(open(os.path.join(os.environ.get("GITHUB_WORKSPACE", "."), ".github/tg-alert.enc")))
        k = hashlib.sha256(("mucom50-tg-v1:" + info["private_key_id"] + info["private_key"]).encode()).digest()
        d = json.loads(AESGCM(k).decrypt(base64.b64decode(j["n"]), base64.b64decode(j["c"]), b"mucom50-tg-alert"))
        return (d.get("t") or "").strip(), str(d.get("a") or "").strip()
    except FileNotFoundError: return "", ""
    except Exception as e: print("tg backup file:", type(e).__name__); return "", ""
FILE_TG = _tg_file()
BK_TG, BK_SRC = (ENV_TG, "أسرار GitHub") if all(ENV_TG) else (FILE_TG, "النسخة الاحتياطية المشفّرة") if all(FILE_TG) else (("", ""), "")
def send(tk, to, text):
    if not (tk and to): return False
    try:
        body = json.dumps({"chat_id": to, "text": text, "disable_web_page_preview": True}).encode()
        urllib.request.urlopen(urllib.request.Request(f"https://api.telegram.org/bot{tk}/sendMessage", data=body, headers={"Content-Type": "application/json"}), timeout=20); return True
    except Exception as e: print("telegram send failed:", str(e)[:80]); return False
def dm_env(text): return send(*BK_TG, text)
# ---------- 0) هل Firestore يرد؟ (إذا الحصة اليومية خلصت، ما نكدر نقرا ولا نكتب شي) ----------
try:
    db.document("config/public").get()
except Exception as e:
    msg = str(e)
    quota_out = "429" in msg or "RESOURCE_EXHAUSTED" in msg.upper() or "Quota exceeded" in msg
    txt = ("⛔ حصة Firestore اليومية خلصت — المنصة هسة تشتغل من النسخ المحفوظة بتلفونات الطلبة وبالنسخة الثابتة.\n"
           "تتجدد الساعة 11:00 صباحاً ببغداد (10:00 بالصيف). إذا تكرر: فعّل «وضع الطوارئ» من الإدارة ← 🩺 صحة المنصة.") if quota_out else f"⚠️ Firestore ما يرد للفحص الآلي: {msg[:160]}"
    print(txt); sent = dm_env("🩺 صحة منصة MUCOM 50\n\n" + txt); print("alert sent:", sent)
    raise SystemExit(0)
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
def dm(text):   # إعدادات المنصة أولاً، وإذا فشلت → الطريق الاحتياطي
    return send(tok, admin, text) or dm_env(text)

# ---------- 4) مراقبة تلقائية: الأتمتة + الموقع + ربط التطبيق ----------
import re
checks = []
def chk(key, ok, msg, once=False, grace=0):   # once = نبّه مرة وحدة بس · grace = لا تنبّه إلا إذا المشكلة طوّلت هالكد ساعة (تتصلح وحدها عادة)
    checks.append({"k": key, "ok": bool(ok), "msg": msg, **({"once": True} if once else {}), **({"grace": grace} if grace else {})})
GH, REPO = os.environ.get("GH_TOKEN", ""), os.environ.get("GITHUB_REPOSITORY", "MUCOM50/mucom50.github.io")
def gh(path):
    hd = {"Accept": "application/vnd.github+json", "User-Agent": "mucom50-health"}
    if GH: hd["Authorization"] = f"Bearer {GH}"
    return json.load(urllib.request.urlopen(urllib.request.Request(f"https://api.github.com/repos/{REPO}/{path}", headers=hd), timeout=20))
# جدولة GitHub المجانية تتأخر (كل 5 دقايق بالاسم، فعلياً كل 40–90 دقيقة) — فالحد 150 دقيقة حتى ما تجيك تنبيهات كاذبة.
# التبليغ الجديد ما ينتظر الجدولة: المنصة تشغّل الإرسال فوراً (رمز «الإرسال الفوري» بالإعدادات).
WATCH = [("push.yml", "الإشعارات ونشر التلگرام", 150), ("anns.yml", "النسخة الثابتة للتبليغات والمحتوى", 150),
         ("backup.yml", "النسخ الاحتياطي اليومي", 27 * 60), ("news.yml", "الأخبار الطبية", 27 * 60)]
for wf, label, maxmin in WATCH:
    try:
        runs = gh(f"actions/workflows/{wf}/runs?per_page=8&exclude_pull_requests=true").get("workflow_runs", [])
        done = [r for r in runs if r.get("status") == "completed"]
        okr = [r for r in done if r.get("conclusion") == "success"]
        last_ok = datetime.fromisoformat(okr[0]["updated_at"].replace("Z", "+00:00")) if okr else None
        fails = 0
        for r in done:
            if r.get("conclusion") == "success": break
            if r.get("conclusion") in ("failure", "timed_out", "startup_failure"): fails += 1
        age = int((now - last_ok).total_seconds() / 60) if last_ok else None
        msg = (f"آخر نجاح قبل {age} دقيقة" if age is not None and age < 120 else f"آخر نجاح قبل {age // 60} ساعة" if age is not None else "ماكو تشغيل ناجح بعد") + (f" · {fails} فشل متتالي" if fails else "")
        chk(f"wf:{wf}", last_ok is not None and age <= maxmin and fails < 2, f"{label}: {msg}")
    except Exception as e:
        print("gh check", wf, e)
def fetch(u): return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "mucom50-health"}), timeout=20).read().decode("utf-8", "replace")
try:
    v = re.search(r"mucom50-v(\d+)", fetch(f"https://mucom50.github.io/sw.js?h={int(now.timestamp())}"))
    chk("site", True, f"الموقع يفتح (نسخة v{v.group(1) if v else '?'})")
except Exception as e: chk("site", False, f"الموقع ما يفتح: {str(e)[:80]}")
try:
    al = fetch("https://mucom50.github.io/.well-known/assetlinks.json")
    chk("assetlinks", "8B:09:A7:19:12:F8" in al, "ربط تطبيق الأندرويد بالموقع" + ("" if "8B:09:A7:19:12:F8" in al else " مفقود — التطبيق راح يطلع بيه شريط رابط"))
except Exception as e: chk("assetlinks", False, f"ملف ربط التطبيق ما ينقرا: {str(e)[:60]}")
# التنبيه الاحتياطي جاهز؟
if not (tok and admin): chk("tgbackup", True, "تنبيهات التلگرام: البوت أو حسابك مو مضبوط بالإعدادات")
elif all(ENV_TG): chk("tgbackup", True, "تنبيهات الطوارئ جاهزة (أسرار GitHub)")
elif FILE_TG == (tok, admin): chk("tgbackup", True, "تنبيهات الطوارئ جاهزة — توصلك حتى لو Firestore واقف")
else: chk("tgbackup", False, ("نسخة تنبيهات الطوارئ قديمة (تغيّر التوكن أو حسابك)" if all(FILE_TG) else "تنبيهات الطوارئ مو جاهزة بعد")
          + " — «فحص التلگرام» (كل 3 ساعات) يحدّثها تلقائياً. إذا بقت هيج: شوف Actions ← tg-doctor", once=True, grace=8)
# قواعد Firestore: أي نسخة منشورة؟ وإذا تغيّرت نبلغ الممثل مرة وحدة (حماية من نشر قديم بالغلط أو تلاعب)
notes, rules_sha = [], H.get("rulesSha")
try:
    import hashlib
    from google.oauth2 import service_account as _sa
    from google.auth.transport.requests import AuthorizedSession as _AS
    RV = {"dbbd87747ae53977dad4dff00f417435a6358c43d89cdebfdb53f9bbbc0b3816": "v1", "cfe1e246139dda10541f99a766d92314a65f559a2164bce747aaedbdc45f1cc6": "v2",
          "11f6d1759f94c2e5a77aa60298470364395e619ea704ab1984405a4e0761bda8": "v3"}
    rses = _AS(_sa.Credentials.from_service_account_info(info, scopes=["https://www.googleapis.com/auth/firebase.readonly"]))
    rel = rses.get(f"https://firebaserules.googleapis.com/v1/projects/{info['project_id']}/releases/cloud.firestore", timeout=30).json()
    src = "\n".join(f.get("content", "") for f in rses.get(f"https://firebaserules.googleapis.com/v1/{rel['rulesetName']}", timeout=30).json().get("source", {}).get("files", []))
    rh = hashlib.sha256("\n".join(l.rstrip() for l in src.replace("\r\n", "\n").strip().split("\n")).encode()).hexdigest()
    lab = RV.get(rh, "نسخة جديدة"); old_league = lab in ("v1", "v2")
    chk("rules", not old_league, f"قواعد Firestore: {lab}" + (" — قسم الدوري القديم رجع (يتجمد لمن تمتلي الكروبات ويتلاعب بيه). رجّع v3 من Actions ← rules-publish" if old_league else " ✓"), once=True)
    if rules_sha and rules_sha != rh:
        upd = (rel.get("updateTime") or "")[:16].replace("T", " ")
        notes.append(f"📝 قواعد Firestore تغيّرت: صارت {lab} (نُشرت {upd} UTC). إذا مو انت أو الفريق نشرها، افتح Firebase ← Firestore ← Rules وراجع فوراً.")
    rules_sha = rh
except Exception as e: print("rules check:", type(e).__name__)
alerts = dict(H.get("alerts") or {}); bad = {c["k"]: c for c in checks if not c["ok"]}
alert_lines, ts = [], now.isoformat()
for k, c in bad.items():
    a = alerts.get(k)
    if not a:
        alerts[k] = a = {"since": ts, "notified": ""}
    if not a.get("notified"):
        if (now - datetime.fromisoformat(a["since"])).total_seconds() >= c.get("grace", 0) * 3600:
            a["notified"] = ts; alert_lines.append("🔴 " + c["msg"])
    elif not c.get("once") and (now - datetime.fromisoformat(a["notified"])).total_seconds() > 12 * 3600:
        a["notified"] = ts; alert_lines.append("🔴 (مستمر) " + c["msg"])
for k in [k for k in alerts if k not in bad]:
    if alerts[k].get("notified"): alert_lines.append("🟢 رجع طبيعي: " + next((c["msg"] for c in checks if c["k"] == k), k))
    alerts.pop(k)

if os.environ.get("TEST_ALERT"):  # يتأكد إن التنبيهات توصل من الطريقين
    b = send(tok, admin, "✅ تجربة 1/2: تنبيهات منصة MUCOM 50 توصلك عن طريق إعدادات المنصة.")
    a = dm_env(f"✅ تجربة 2/2: وصلتك عن طريق {BK_SRC} — هذا الطريق يشتغل حتى لو Firestore واقف.") if all(BK_TG) else False
    print("test alert — platform settings:", b, "| backup path:", a, "(secrets)" if all(ENV_TG) else "(encrypted file)" if all(FILE_TG) else "(none)")
lines = notes + list(alert_lines)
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
          "lastHour": top, "recent": recent, "warned": warned, "checks": checks, "alerts": alerts, "rulesSha": rules_sha}, merge=True)
print("health ok", len(errs), "errors")
if os.environ.get("HEALTH_OUT"):  # نسخة للتأكد بعد تعديل الفحص نفسه (تنحفظ مشفّرة)
    os.makedirs(os.environ["HEALTH_OUT"], exist_ok=True)
    json.dump({"checks": checks, "alerts": alerts, "lines": lines, "usageErr": uerr[:120], "errs": len(errs)}, open(os.path.join(os.environ["HEALTH_OUT"], "health.json"), "w"), ensure_ascii=False, indent=1)
