# 🩺 صحة المنصة — يشتغل كل ساعة من GitHub Actions (health.yml)
#  1) استهلاك Firestore اليوم (قراءة/كتابة/حذف) من Cloud Monitoring — إذا الحساب عنده صلاحية
#  2) الأخطاء اللي صارت بتلفونات الطلبة (diag) → إشعار للممثل إذا اكو شي جديد
#  3) تنبيه إذا الاستهلاك قرّب من حد الخطة المجانية
#  النتيجة تنكتب بـ config/health ويشوفها الكادر بلوحة «🩺 صحة المنصة»
#  🧠 «العقل» (brain.py): تصليح (2) مزوّد إضافي واگف ينزل لآخر القائمة لحد ما يرجع · تصليح (3) خلل عند طالبين+ خلال ساعة بعد تحديث = إشعار بس
#     · و«العين» المشفّرة (BRAIN_EYE ← artifact brain-eye) اللي auto.py يجمعها كل نص ساعة — بلا قراءات زايدة
import os, json, urllib.request, urllib.parse, urllib.error
from datetime import datetime, timezone, timedelta
from zoneinfo import ZoneInfo
import firebase_admin
from firebase_admin import credentials, firestore, messaging

info = json.loads(os.environ["SA"])
firebase_admin.initialize_app(credentials.Certificate(info))
db = firestore.client()
now = datetime.now(timezone.utc)
# 🔔 التنبيهات توصل «إشعار» على تلفون الممثل: موضوع FCM اسمه t_ops (أجهزة حساب الإدارة تشترك بيه تلقائياً تحت).
#    ما يحتاج أي ربط أو بوت، ويوصل حتى لو حصة Firestore خالصة (الإشعارات ما تمر بـ Firestore).
SITE = "https://mucom50.github.io/"
def notify(title, body, tag="health", renotify=True):
    try:
        messaging.send(messaging.Message(topic="t_ops", webpush=messaging.WebpushConfig(
            headers={"Urgency": "high", "TTL": "86400"},
            notification=messaging.WebpushNotification(title=title, body=body[:700], icon=SITE + "icons/icon-192.png", badge=SITE + "icons/badge-96.png",
                                                       tag=tag, renotify=renotify, direction="rtl", language="ar"),
            fcm_options=messaging.WebpushFCMOptions(link=SITE))))
        return True
    except Exception as e: print("notify failed:", type(e).__name__, str(e)[:120]); return False
# ---------- 0) هل Firestore يرد؟ (إذا الحصة اليومية خلصت، ما نكدر نقرا ولا نكتب شي) ----------
try:
    db.document("config/public").get()
except Exception as e:
    msg = str(e)
    quota_out = "429" in msg or "RESOURCE_EXHAUSTED" in msg.upper() or "Quota exceeded" in msg
    txt = ("⛔ حصة Firestore اليومية خلصت — المنصة هسة تشتغل من النسخ المحفوظة بتلفونات الطلبة وبالنسخة الثابتة.\n"
           "تتجدد الساعة 11:00 صباحاً ببغداد (10:00 بالصيف). إذا تكرر: فعّل «وضع الطوارئ» من الإدارة ← 🩺 صحة المنصة.") if quota_out else f"⚠️ Firestore ما يرد للفحص الآلي: {msg[:160]}"
    print(txt); sent = notify("⛔ حصة Firestore خلصت" if quota_out else "⚠️ Firestore ما يرد", txt, tag="quota", renotify=False); print("alert sent:", sent)   # نفس الإشعار يتحدّث بهدوء كل ساعة بدل ما يرن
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
    g = groups.setdefault(k, {"n": 0, "users": set(), "src": e.get("src", ""), "tab": e.get("tab", ""), "ver": e.get("ver", ""), "t0": e.get("at")})
    g["n"] += 1; g["users"].add(e.get("uid", ""))
# تنظيف: نحذف الأقدم من 7 أيام (دفعة صغيرة بكل تشغيل)
try:
    old = list(db.collection("diag").where("at", "<", now - timedelta(days=7)).limit(200).stream())
    if old:
        b = db.batch(); [b.delete(d.reference) for d in old]; b.commit(); print("diag cleaned", len(old))
except Exception as e:
    print("diag clean:", e)

# ---------- 2ب) طابور «المراجعة» بالبنك: بلاغات الطلاب (🚩 خطأ بسؤال · 👎 شرح ذكاء اصطناعي غلط) والأسئلة الجديدة ----------
#    عدد بس — لا نص بلاغ ولا اسم بالإشعار أو بالسجل (المستودع عام)
qlast = H.get("qrepAt") or (now - timedelta(hours=1))
qnew = []
try:
    qnew = [d.to_dict() for d in db.collection("questions").where("createdAt", ">", qlast).order_by("createdAt").limit(200).stream()]
except Exception as e:
    print("review queue read:", e)

# ---------- 3) تنبيه الممثل: إشعار على تلفونه ----------
def dm(text): return notify("🩺 صحة المنصة", text)
# أجهزة حساب الإدارة تشترك بموضوع t_ops وحدها (push.yml لمن الممثل يفتح المنصة والإشعارات مفعّلة) — هنا بس نشوف إذا اشترك جهاز
ops = {}
try: ops = db.document("config/push").get().to_dict() or {}
except Exception as e: print("push state:", e)

# ---------- 4) مراقبة تلقائية: الأتمتة + الموقع + ربط التطبيق ----------
import re
checks = []
dep_at, site_ver, ai_st, brain_fix, brain_red, rqc = None, "", [], [], [], {}   # 🧠 للعقل (العين)
def chk(key, ok, msg, once=False, grace=0):   # once = نبّه مرة وحدة بس · grace = لا تنبّه إلا إذا المشكلة طوّلت هالكد ساعة (تتصلح وحدها عادة)
    checks.append({"k": key, "ok": bool(ok), "msg": msg, **({"once": True} if once else {}), **({"grace": grace} if grace else {})})
GH, REPO = os.environ.get("GH_TOKEN", ""), os.environ.get("GITHUB_REPOSITORY", "MUCOM50/mucom50.github.io")
def gh(path):
    hd = {"Accept": "application/vnd.github+json", "User-Agent": "mucom50-health"}
    if GH: hd["Authorization"] = f"Bearer {GH}"
    return json.load(urllib.request.urlopen(urllib.request.Request(f"https://api.github.com/repos/{REPO}/{path}", headers=hd), timeout=20))
# جدولة GitHub المجانية تتأخر (كل 5 دقايق بالاسم، فعلياً كل 40–90 دقيقة) — فالحد 150 دقيقة حتى ما تجيك تنبيهات كاذبة.
# التبليغ الجديد ما ينتظر الجدولة: المنصة تشغّل الإرسال فوراً (رمز «الإرسال الفوري» بالإعدادات).
WATCH = [("push.yml", "الإشعارات", 150), ("anns.yml", "النسخة الثابتة للتبليغات والمحتوى", 150),
         ("backup.yml", "النسخ الاحتياطي اليومي", 27 * 60), ("news.yml", "الأخبار الطبية", 27 * 60),
         ("isle.yml", "جزيرة الكنز (تحدي اليوم والتصحيح)", 150),
         ("pages.yml", "فحص الموقع قبل النشر", 30 * 24 * 60, 1),   # 4) أول فشل ينبّه (تحديث فيه خطأ ما ينشر)
         ("aiprep.yml", "شرح «🧒» الجاهز للدفعة (يتولّد كل ليلة)", 27 * 60),
         ("ops-watch.yml", "التنبيه الفوري بالطلبات على تلفونك", 8 * 60)]
for wf, label, maxmin, *mf in WATCH:
    try:
        runs = gh(f"actions/workflows/{wf}/runs?per_page=8&exclude_pull_requests=true").get("workflow_runs", [])
        done = [r for r in runs if r.get("status") == "completed"]
        if not done: continue   # workflow جديد ما خلص ولا تشغيل بعد: لا تنبيه كاذب
        okr = [r for r in done if r.get("conclusion") == "success"]
        # 🔔 ops-watch: كل تشغيلة ~5:40 ساعة، والساعيّة اللي تنتظر وراها تنلغي ← آخر 8 ممكن كلها «ملغية» وهو شغّال (إنذار كاذب 22/12) ← نسأل عن آخر نجاح مباشرة
        if not okr: okr = gh(f"actions/workflows/{wf}/runs?status=success&per_page=1&exclude_pull_requests=true").get("workflow_runs", [])
        live = wf == "ops-watch.yml" and any(r.get("status") == "in_progress" for r in runs)   # يسمع هسة = شغّال، مهما كان عمر آخر نجاح
        last_ok = datetime.fromisoformat(okr[0]["updated_at"].replace("Z", "+00:00")) if okr else None
        fails = 0
        for r in done:
            if r.get("conclusion") == "success": break
            if r.get("conclusion") in ("failure", "timed_out", "startup_failure"): fails += 1
        if wf == "pages.yml": dep_at = last_ok   # 🧠 وقت آخر نشر (تصليح 3)
        age = int((now - last_ok).total_seconds() / 60) if last_ok else None
        msg = (f"آخر نجاح قبل {age} دقيقة" if age is not None and age < 120 else f"آخر نجاح قبل {age // 60} ساعة" if age is not None else "ماكو تشغيل ناجح بعد") + (f" · {fails} فشل متتالي" if fails else "")
        if live: msg = "يسمع هسة · " + msg
        chk(f"wf:{wf}", (live or (last_ok is not None and age <= maxmin)) and fails < (mf[0] if mf else 2), f"{label}: {msg}" + (" — آخر تحديث بيه خطأ وما انتشر" if fails and mf else ""))
    except Exception as e:
        print("gh check", wf, e)
def fetch(u): return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "mucom50-health"}), timeout=20).read().decode("utf-8", "replace")
try:
    v = re.search(r"mucom50-v(\d+)", fetch(f"https://mucom50.github.io/sw.js?h={int(now.timestamp())}"))
    chk("site", True, f"الموقع يفتح (نسخة v{v.group(1) if v else '?'})"); site_ver = f"v{v.group(1)}" if v else ""
except Exception as e: chk("site", False, f"الموقع ما يفتح: {str(e)[:80]}")
try:
    al = fetch("https://mucom50.github.io/.well-known/assetlinks.json")
    chk("assetlinks", "8B:09:A7:19:12:F8" in al, "ربط تطبيق الأندرويد بالموقع" + ("" if "8B:09:A7:19:12:F8" in al else " مفقود — التطبيق راح يطلع بيه شريط رابط"))
except Exception as e: chk("assetlinks", False, f"ملف ربط التطبيق ما ينقرا: {str(e)[:60]}")
# تنبيهات الإدارة توصل؟ (لازم جهاز واحد على الأقل من حساب الإدارة مفعّل الإشعارات)
try:   # 🔔 كم طالب فعّل الإشعارات (عدّ بدون أسماء: قراءة وحدة لكل 1000)
    from google.cloud.firestore_v1.base_query import FieldFilter
    pn = db.collection("pushu").count().get()[0][0].value
    ap = db.collection("users").where(filter=FieldFilter("status", "==", "approved")).count().get()[0][0].value
    chk("pushreach", True, f"الإشعارات: مفعّلة عند {pn} من {ap} طالب مقبول ({round(100 * pn / ap) if ap else 0}%)")
except Exception as e: print("pushreach", type(e).__name__)
chk("ops", bool(ops.get("opsAt")), "إشعارات الإدارة: تلفونك يستلم التنبيهات" if ops.get("opsAt") else
    "إشعارات الإدارة: تلفونك بعده ما مشترك — افتح المنصة من تلفونك وخلي الإشعارات مفعّلة", once=True, grace=24)
# 🎆 ألعاب رأس السنة (Realtime Database بـ REST): المتصفح يكدر يوصل؟ (CORS) — فحص بس، بدون قراءة أي بيانات.
#    (عدّاد «المتصلين هسة» انشال من المنصة بطلب حسن 2026-12-11، فما نعدّ أجهزة بعد.)
try:
    RT = f"https://{info['project_id']}-default-rtdb.firebaseio.com"
    pre = urllib.request.urlopen(urllib.request.Request(f"{RT}/fw/x.json", method="OPTIONS", headers={
        "Origin": "https://mucom50.github.io", "Access-Control-Request-Method": "PATCH", "User-Agent": "mucom50-health"}), timeout=20)
    ao, am = pre.headers.get("Access-Control-Allow-Origin") or "", (pre.headers.get("Access-Control-Allow-Methods") or "").upper()
    cors = ao in ("*", "https://mucom50.github.io") and "PATCH" in am
    print("rtdb cors:", "ok" if cors else f"no (origin={ao!r} methods={am!r})")
    chk("rtdb", cors, "ألعاب رأس السنة: المتصفح يوصل لـ Realtime Database" if cors else
        "ألعاب رأس السنة: المتصفح ما يكدر يوصل لـ Realtime Database (CORS) — الصواريخ تطلع بس عدّاد الدفعة ما ينحسب", grace=2)
except Exception as e: print("rtdb check:", type(e).__name__, str(e)[:80])
# قواعد Firestore: أي نسخة منشورة؟ وإذا تغيّرت نبلغ الممثل مرة وحدة (حماية من نشر قديم بالغلط أو تلاعب)
notes, rules_sha = [], H.get("rulesSha")
try:
    import hashlib
    from google.oauth2 import service_account as _sa
    from google.auth.transport.requests import AuthorizedSession as _AS
    RV = {"dbbd87747ae53977dad4dff00f417435a6358c43d89cdebfdb53f9bbbc0b3816": "v1", "cfe1e246139dda10541f99a766d92314a65f559a2164bce747aaedbdc45f1cc6": "v2",
          "11f6d1759f94c2e5a77aa60298470364395e619ea704ab1984405a4e0761bda8": "v3", "5e4d53fabecfe1d176544a19e3cd2495216e99a46271ea66fac39307bbe6d703": "v4",
          "c055a27e37e433a842464bbf5d080185d1148bcafcfb1c19ff3a4c65256596ed": "v5", "e2bd41e8f5ee34d51f0994e26813c63585b2f2371a0c33fb5d362343ae7806fd": "v6", "2ae6c70afc700c0efb1496afb5c918c8a7a2112cdde6a86fd6d420cf187c6e48": "v6.1", "4f6ff919ea9e43731805f7ecd0a245c0f644243836c01fc6224a73c280b82dd1": "v6.2", "ce7f163131095eab22b61a8495314bda524759097f1b01b6331860c2108a10fb": "v6.3", "9e2468995e65730b4e023fb20b0ae7b7ad004225610debe59945654ffbb9c5bc": "v6.4", "fde328cafa4bce5a05e45f84606e548f8687e1054875873e0b4071a94465ec84": "v6.5", "7ad0af7dc404d2bc17b5cda841b24e02f07547c3a5a2a73cc29cff5297cf3525": "v6.6", "22cfb9a95e6c5a6d3d1508489e2857b521519dab1bab4a3c364b9f38d951fc91": "v6.7", "f0edb4dc140ada4ed9a50cc03d0de7844b35c6cf3f45b2039a07a63466acb948": "v6.8", "f980607eff3328f485869b56c34a7402bcdb3bbf1f45158373f46cbdd2acaa15": "v6.9", "dccb1ee53b5f9c2c5ef1f1608685945dbc58175d24e785af9199d119e9abdd10": "v6.10"}
    rses = _AS(_sa.Credentials.from_service_account_info(info, scopes=["https://www.googleapis.com/auth/firebase.readonly"]))
    rel = rses.get(f"https://firebaserules.googleapis.com/v1/projects/{info['project_id']}/releases/cloud.firestore", timeout=30).json()
    src = "\n".join(f.get("content", "") for f in rses.get(f"https://firebaserules.googleapis.com/v1/{rel['rulesetName']}", timeout=30).json().get("source", {}).get("files", []))
    rh = hashlib.sha256("\n".join(l.rstrip() for l in src.replace("\r\n", "\n").strip().split("\n")).encode()).hexdigest()
    # v6+ تنعرف ببصمة النص بعد إخفاء الإيميلات (نفس rules_build.py) — حتى ما نحتاج النص الحقيقي بالمستودع
    import re as _re
    _n = "\n".join(l.rstrip() for l in src.replace("\r\n", "\n").strip().split("\n")); _seen = []
    for _e in _re.findall(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", _n):
        if _e not in _seen: _seen.append(_e)
    for _i, _e in enumerate(_seen): _n = _n.replace(_e, f"<email-{_i + 1}>")
    RVR = {"15b74d1fd7f7cc736921e7cf1b6c13ffa62973c6718473338f6562771b47bf49": "v6", "f2f8e0d0535cb5315fffca7d372bdaef96ad1da1541e5ccbb869955e53e59e3f": "v6.1", "7dd5296a5c5b923a77f78e6fde0810cbea5f25a6fcc858250635a339aad9a617": "v6.2", "86ce9c03a1060032c1beb3f461c79a676274cd8e089f33e1f685cde4c31f3dc3": "v6.3", "7fcefbaacacf1b6ce139e7d8aa6d49e0dab125b28625e085686b0c4db03b8b88": "v6.4", "c417af8b23e503d932762807f0c83853217e1ca486f6008bc40117fdada37341": "v6.5", "70054a9f8e86817f3a409fdbb3cd8bb914c213edcb2b96847ba4deb4837ab805": "v6.6", "6cb67c9e09d03a8b987fa8e02d7a618a1a7714e2c072331c5f8b6fb49639619c": "v6.7", "3a55f35030a2c9d629e92198f08ada869ba64e0712f782362a588bb3780b3286": "v6.8"}   # تطابق النص بدون الإيميل بس (قبل تثبيت البصمة الحقيقية، أو الإيميل تغيّر)
    _rl = RVR.get(hashlib.sha256(_n.encode()).hexdigest())
    lab = RV.get(rh) or (f"{_rl} ⚠️ (البصمة بدون الإيميل بس — تأكد إن إيميل المالك بالقواعد ما تغيّر)" if _rl else "نسخة جديدة"); old_league = lab in ("v1", "v2")
    chk("rules", not old_league, f"قواعد Firestore: {lab}" + (" — قسم الدوري القديم رجع (يتجمد لمن تمتلي الكروبات ويتلاعب بيه). رجّع v3 من Actions ← rules-publish" if old_league else " ✓"), once=True)
    if rules_sha and rules_sha != rh:
        upd = (rel.get("updateTime") or "")[:16].replace("T", " ")
        notes.append(f"📝 قواعد Firestore تغيّرت: صارت {lab} (نُشرت {upd} UTC). إذا مو انت أو الفريق نشرها، افتح Firebase ← Firestore ← Rules وراجع فوراً.")
    rules_sha = rh
except Exception as e: print("rules check:", type(e).__name__)
# 🧠 الذكاء الاصطناعي (2026-12-12، «يتحمل الضغط»): كل مفتاح يشتغل؟ — فحص بدون ما نصرف من حصة التوليد
#    (معلومات النموذج / قائمة النماذج بس). المفتاح يروح بالـ header وما ينطبع. مفتاح وقف = إشعار لتلفونك (بعد ساعة، حتى ما ينبّه على عطل لحظي)
try:
    AI = db.document("config/ai").get().to_dict() or {}
    def _probe(url, hd):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "mucom50-health", **hd}), timeout=20); return r.status
        except urllib.error.HTTPError as e: return e.code
        except Exception: return 0
    WHY = {400: "المفتاح غلط", 401: "المفتاح غلط", 403: "المفتاح موقوف أو الخدمة مو مفعّلة", 404: "اسم النموذج غلط", 429: "خالص حده هسة (يرجع وحده)"}
    if AI.get("key") and AI.get("enabled") is not False:
        _m = str(AI.get("model") or "gemini-flash-latest")[:60]
        _c = _probe(f"https://generativelanguage.googleapis.com/v1beta/models/{_m}", {"x-goog-api-key": AI["key"]})
        ai_st.append({"id": "gemini", "name": "Gemini", "ok": _c in (200, 429), "code": _c})
        chk("ai:gemini", _c in (200, 429), f"الذكاء الاصطناعي (Gemini · {_m}): " + ("يشتغل ✓" if _c == 200 else WHY.get(_c, f"ما يرد ({_c})"))
            + ("" if _c in (200, 429) else " — بدّله من الإدارة ← الإعدادات ← المساعد الذكي"), grace=1)
    elif AI.get("enabled") is False: chk("ai:gemini", True, "الذكاء الاصطناعي: موقّف من الإعدادات")
    else: chk("ai:gemini", False, "الذكاء الاصطناعي: ماكو مفتاح Gemini بالإعدادات", once=True)
    import brain
    _xs = [x for x in (AI.get("extra") or []) if isinstance(x, dict) and x.get("key") and not x.get("off")]
    _codes = {}
    for _i, x in enumerate(_xs):
        _n = str(x.get("name") or x.get("preset") or f"مزوّد {_i + 1}")[:30]
        if x.get("kind") == "anthropic": _u, _h = "https://api.anthropic.com/v1/models", {"x-api-key": x["key"], "anthropic-version": "2023-06-01"}
        else: _u, _h = re.sub(r"/chat/completions/?$", "", str(x.get("url") or "")) + "/models", {"Authorization": f"Bearer {x['key']}"}
        if not _u.startswith("https://"): continue
        _c = _probe(_u, _h); _kh = brain.kh(x["key"]); _codes[_kh] = _c; _dn = _c in (400, 401, 403)
        ai_st.append({"id": "x" + _kh, "name": _n, "ok": _c in (200, 429), "code": _c, "down": _dn})
        # المفتاح بالبصمة (مو بالترتيب): العقل يحرّك الواگف لآخر القائمة، فالترتيب يتغيّر
        chk(f"ai:x:{_kh}", _c in (200, 429), f"مزوّد ذكاء إضافي ({_n}): " + ("يشتغل ✓" if _c == 200 else WHY.get(_c, f"ما يرد ({_c})"))
            + (" · 🧠 نزل لآخر القائمة لحد ما يرجع" if _dn else ""), grace=2)
    # 🧠 «العقل» — تصليح (2): الواگف (400/401/403) ينزل لآخر القائمة، واللي رجع يرجع لمكانه — بـ transaction حتى ما يمسح تعديل الإدارة بنفس اللحظة
    if brain.ai_reorder(AI.get("extra") or [], _codes, now.isoformat())[1]:
        @firestore.transactional
        def _reorder(tr):
            cur = db.document("config/ai").get(transaction=tr).to_dict() or {}
            new, fx = brain.ai_reorder(cur.get("extra") or [], _codes, now.isoformat())
            if fx: tr.set(db.document("config/ai"), {"extra": new}, merge=True)
            return fx
        try:
            for _t in _reorder(db.transaction()): brain_fix.append({"p": "ai", "t": _t}); print("🧠", _t.split("«")[0], "(مزوّد)")
        except Exception as e: print("🧠 ai reorder:", type(e).__name__)
    chk("ai:spread", True, f"الذكاء الاصطناعي: {1 + len(_xs) + (1 if AI.get('fbKey') else 0) if AI.get('key') else len(_xs)} مزوّد يتوزع عليهم الضغط"
        + ("" if _xs or AI.get("fbKey") else " — 💡 ضيف مفتاح Groq أو Cerebras مجاني حتى الضغط يتوزع"))
except Exception as e: print("ai check:", type(e).__name__)
try:   # 🤔 أسئلة البنك اللي الذكاء الاصطناعي يشك بجوابها المأشّر (aiprep.py) — معلومة للكادر، بدون إشعار
    _dq = (db.document("qbank/_eli_doubt").get().to_dict() or {}).get("items") or []
    if _dq: chk("ai:doubt", True, f"🤔 {len(_dq)} سؤال بالبنك الذكاء الاصطناعي يشك بجوابه المأشّر — تنراجع من بنك الأسئلة (يطلع للكادر)")
except Exception as e: print("doubt check:", type(e).__name__)
try:   # 🔎 تغطية «ليش؟» بالبنك (aiprep.py ← qbank/_eli_stats، أرقام بس) — معلومة للكادر، بدون إشعار
    _st = (db.document("qbank/_eli_stats").get().to_dict() or {}).get("g") or {}
    _qb = [x for k, x in _st.items() if k.startswith("qb~") and isinstance(x, dict)]
    if _qb:
        _n = sum(int(x.get("n") or 0) for x in _qb); _t = sum(min(int(x.get("t") or 0), int(x.get("n") or 0)) for x in _qb); _l = sum(int(x.get("lite") or 0) for x in _qb)
        chk("ai:cover", True, f"🔎 «ليش؟» جاهزة لـ {_t} من {_n} سؤال بالبنك" + (f" — {_l} لسه بالنموذج الخفيف وتنعاد بالأقوى بالليالي الجاية" if _l else " — كلها بالنموذج الأقوى ✓"))
except Exception as e: print("cover check:", type(e).__name__)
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

if os.environ.get("TEST_ALERT"):  # يتأكد إن التنبيهات توصل
    # 🧪 التجربة توصل بس لحساب حسن وحساب أحمد جاسم (بالـ uid، مو لموضوع t_ops) — شوف push_test.py
    import push_test
    print("test alert:", push_test.report(push_test.send_test(db, messaging, "✅ تجربة: تنبيهات المنصة", "تنبيهات «صحة المنصة» والطلبات الجديدة توصلك هنا كإشعار. التجربة توصل بس إلك ولأحمد جاسم.")))
lines = notes + list(alert_lines)
quota = {k: n for k, n in groups.items() if k[0] == "quota"}
# 🗣️ نفس تصنيف صفحة الصحة (js/health.js: explain): الإشعار بس للخلل اللي علينا؛ الباقي (نت ضعيف، رجع دخل، دخول بطيء…) يبين بالصفحة بلا إزعاج
def is_bug(kind, msg, src):
    if kind in ("quota", "session") or msg.startswith("lost:") or "session.js" in src: return False
    if msg.startswith("login:"): return bool(re.search(r"unauthorized-domain|invalid-api-key|internal-error|configuration|app-not-authorized", msg))
    if re.search(r"dynamically imported module|Importing a module script failed|ChunkLoad|QuotaExceeded|exceeded the quota|Failed to fetch|NetworkError|Load failed|network", msg, re.I): return False
    return True
def ar_title(msg, tab):
    t = f" بخانة {tab}" if tab and tab != "login" else ""
    if msg.startswith("login:"): return "🚨 خلل بإعدادات تسجيل الدخول (علينا)"
    if re.search(r"permission|insufficient permissions", msg, re.I): return f"🔒 السيرفر رفض عملية{t}"
    return f"🐞 خلل برمجي{t}"
bugs = {k: n for k, n in groups.items() if is_bug(k[0], k[1], n["src"])}
if quota:
    n = len(set().union(*[g["users"] for g in quota.values()]))
    lines.append(f"⚡ {n} طالب واجهوا ضغط بالمنصة (السيرفر ما رد / الحصة اليومية خلصت). المنصة كمّلت تعرض المحفوظ بتلفوناتهم.")
def after_upd(g):   # 🧠 «العقل» — تصليح (3): «يحتاج تصليح» عند طالبين أو أكثر خلال ساعة بعد تحديث (نفس النسخة المنشورة) = إشعار بس
    t0 = g.get("t0")
    try: return bool(dep_at and site_ver and g["ver"] == site_ver and len(g["users"]) >= 2 and t0 and dep_at <= t0 <= dep_at + timedelta(hours=1))
    except TypeError: return False
for (kind, msg), g in sorted(bugs.items(), key=lambda kv: -kv[1]["n"])[:6]:
    if after_upd(g):
        lines.append(f"🧠 بعد تحديث {site_ver} — {ar_title(msg, g['tab'])}: {len(g['users'])} طالب · {g['n']} مرة ← يحتاجك")
        import hashlib as _hl
        brain_red.append({"p": "phones", "k": f"bug:{site_ver}:{_hl.sha1(msg.encode()).hexdigest()[:6]}", "t": f"🐞 خلل بعد تحديث {site_ver} عند {len(g['users'])} طالب ({g['src'][:60]})"})
    else: lines.append(f"{ar_title(msg, g['tab'])}: {len(g['users'])} طالب · {g['n']} مرة")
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
    dm("\n".join(lines) + "\nالتفاصيل: الإدارة ← 🩺 صحة المنصة")
pend = [q for q in qnew if q.get("status") == "pending"]
try:   # ops-watch.yml نبّه عليها فوراً؟ ما نكرر
    ow = (db.document("config/opsWatch").get().to_dict() or {}).get("q") if pend else None
    if ow: pend = [q for q in pend if q.get("createdAt") and q["createdAt"] > ow]
except Exception as e: print("opsWatch read:", type(e).__name__)
if pend:
    rp = [q for q in pend if q.get("kind") == "report"]; ai = sum(1 for q in rp if q.get("src") in ("eli", "ox", "alt")); nq = len(pend) - len(rp); rqc = {"rp": len(rp), "nq": nq}
    parts = ([f"🚩 {len(rp)} بلاغ" + (f" ({ai} منها «👎 الشرح غلط»)" if ai else "")] if rp else []) + ([f"📥 {nq} سؤال جديد"] if nq else [])
    print("review queue:", len(rp), "reports,", nq, "questions"); notify("📋 تنتظر المراجعة", " · ".join(parts) + "\nالبنك ← «المراجعة»", tag="review")

top = [{"kind": k[0], "msg": k[1], "n": g["n"], "users": len(g["users"]), "src": g["src"][:120], "tab": g["tab"], "ver": g["ver"]} for k, g in sorted(groups.items(), key=lambda kv: -kv[1]["n"])[:12]]
recent = (H.get("recent") or [])
if top: recent = (top + recent)[:20]
warned = {k: v for k, v in warned.items() if k.startswith(day)}
href.set({"at": now, "usage": usage, "usageErr": uerr, "tg": firestore.DELETE_FIELD, "limits": LIMITS, "diagAt": (errs[-1]["at"] if errs else last), "qrepAt": (qnew[-1]["createdAt"] if qnew else qlast),
          "lastHour": top, "recent": recent, "warned": warned, "checks": checks, "alerts": alerts, "rulesSha": rules_sha}, merge=True)
print("health ok", len(errs), "errors")
# 🧠 «العقل»: عين هالساعة ← ملف مشفّر (health.yml يرفعه artifact brain-eye؛ auto.py يجمعه كل نص ساعة ويا النشر والامتحانات) — بلا أسماء ولا uid
if os.environ.get("BRAIN_EYE"):
    try:
        import brain
        eye = {"v": 1, "at": int(now.timestamp() * 1000), "ver": site_ver, "checks": [{"k": c["k"], "ok": c["ok"], "msg": c["msg"][:160]} for c in checks],
               "bugs": [{"msg": k[1][:160], "src": g["src"][:80], "tab": g["tab"], "ver": g["ver"], "u": len(g["users"]), "n": g["n"], "after": after_upd(g)}
                        for k, g in sorted(bugs.items(), key=lambda kv: -kv[1]["n"])[:8]],
               "quota": len(set().union(*[g["users"] for g in quota.values()])) if quota else 0,
               "usage": usage, "lim": LIMITS, "ai": ai_st, "fix": brain_fix, "red": brain_red, "rq": rqc}
        print("🧠 eye:", brain.eye_put(info, eye, os.environ["BRAIN_EYE"]))
    except Exception as e: print("🧠 eye:", type(e).__name__, str(e)[:120])
if os.environ.get("HEALTH_OUT"):  # نسخة للتأكد بعد تعديل الفحص نفسه (تنحفظ مشفّرة)
    os.makedirs(os.environ["HEALTH_OUT"], exist_ok=True)
    json.dump({"checks": checks, "alerts": alerts, "lines": lines, "usageErr": uerr[:120], "errs": len(errs)}, open(os.path.join(os.environ["HEALTH_OUT"], "health.json"), "w"), ensure_ascii=False, indent=1)
