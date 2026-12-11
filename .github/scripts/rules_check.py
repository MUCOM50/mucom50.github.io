# 🔎 أي نسخة من قواعد Firestore منشورة هسة؟ يقارن البصمة بس (محتوى القواعد ما يطلع من السيرفر)
# آخر فحص يدوي: 2026-12-07 17:47Z (بعد تفعيل Drive API بمفتاح المتصفح)
#    + نشاط دوري الكروبات: هل كتابات الطلاب الحقيقية دا تنقبل بعد نشر v3؟ (أرقام مجمّعة بس، بدون أسماء)
import json, os, hashlib
from google.oauth2 import service_account
from google.auth.transport.requests import AuthorizedSession
KNOWN = {
    "dbbd87747ae53977dad4dff00f417435a6358c43d89cdebfdb53f9bbbc0b3816": "v1 — نسخة الزون (قبل تشديد الدوري)",
    "cfe1e246139dda10541f99a766d92314a65f559a2164bce747aaedbdc45f1cc6": "v2 — الدوري مشدّد (بدون سجل الطالب)",
    "11f6d1759f94c2e5a77aa60298470364395e619ea704ab1984405a4e0761bda8": "v3 — الدوري مشدّد + سجل لكل طالب",
    "5e4d53fabecfe1d176544a19e3cd2495216e99a46271ea66fac39307bbe6d703": "v4 — v3 + جزيرة الكنز",
    "c055a27e37e433a842464bbf5d080185d1148bcafcfb1c19ff3a4c65256596ed": "v5 — v4 + خزنة الطالب (السيرفر يقبل بس قطع النسخة _vault)",
    "e2bd41e8f5ee34d51f0994e26813c63585b2f2371a0c33fb5d362343ae7806fd": "v6 — v5 + أمان (صور data: بس، الزائر يشوف العام بس، حدود أحجام، رقم حزمة وحدة للطالب)",
    "2ae6c70afc700c0efb1496afb5c918c8a7a2112cdde6a86fd6d420cf187c6e48": "v6.1 — v6 + معرّف الحزمة لحد 200 حرف ولازم موجودة، ووقت السيرفر لإضافات الطلاب",
    "4f6ff919ea9e43731805f7ecd0a245c0f644243836c01fc6224a73c280b82dd1": "v6.2 — v6.1 + الصلاحيات (الدور، ليدر، الأذونات) يغيّرها الممثل بس",
    "ce7f163131095eab22b61a8495314bda524759097f1b01b6331860c2108a10fb": "v6.3 — v6.2 + رقم نسخة الحزمة يرتفع بس ويا كتابة الحزمة نفسها (الطالب والليدر)",
    "9e2468995e65730b4e023fb20b0ae7b7ad004225610debe59945654ffbb9c5bc": "v6.4 — v6.3 + ملاحظات الطلبة بيها لحد 4 صور (وملاحظة بصورة بس) + 🎄 شجرة الدفعة (كرة وحدة لكل طالب مقبول)",
    "f980607eff3328f485869b56c34a7402bcdb3bbf1f45158373f46cbdd2acaa15": "v6.9 — v6.8 + 🎨 لوحة الدفعة (pix/main): مربع واحد بكل كتابة، عدّاد يومي وفاصل، الكادر بس يعرف منو لوّن؛ 🎆 ألعاب نارية رأس السنة (fw/{y}): بوقتها بس، مجموع الدفعة بقراءة وحدة",
    "dccb1ee53b5f9c2c5ef1f1608685945dbc58175d24e785af9199d119e9abdd10": "v6.10 ✅ — v6.9 − 🧱 لوحة الدفعة (pix/main انشالت من المنصة، صارت مسكّرة)؛ 🎆 ألعاب رأس السنة (fw/{y}) مثل ما هي",
    "f0edb4dc140ada4ed9a50cc03d0de7844b35c6cf3f45b2039a07a63466acb948": "v6.8 — v6.7 + 🎅 Secret Santa (santa/main): التسجيل بعدّاد المجموعة، كل سانتا يشوف الشخص اللي طلعله بس، الكشف ينفتح وحده بوقته، رسائل مجهولة بين الطرفين بس، وجدار ذكريات بعد الكشف",
    "22cfb9a95e6c5a6d3d1508489e2857b521519dab1bab4a3c364b9f38d951fc91": "v6.7 — v6.6 + 🛡️ حد 60 صورة باليوم للطالب، زرّين طوارئ (رفع الطلاب، التسجيل الجديد)، الحساب المرفوض ينقطع كلياً",
    "7ad0af7dc404d2bc17b5cda841b24e02f07547c3a5a2a73cc29cff5297cf3525": "v6.6 — v6.5 + 🛡️ الدرجات بس لصاحب الكود الحاجز، ما ينحجز كود محجوز، سجل الأخطاء/الإشعارات/التوكنات تحتاج حساب بالمنصة",
    "fde328cafa4bce5a05e45f84606e548f8687e1054875873e0b4071a94465ec84": "v6.5 — v6.4 + 🎄 الكرة باسم الطالب الحقيقي بس (أول اسم أو أول اسمين من اسمه بالحساب؛ «مجهول» انشال)",
}
info = json.loads(os.environ["SA"]); pid = info["project_id"]
ses = AuthorizedSession(service_account.Credentials.from_service_account_info(info, scopes=["https://www.googleapis.com/auth/firebase.readonly"]))
rel = ses.get(f"https://firebaserules.googleapis.com/v1/projects/{pid}/releases/cloud.firestore", timeout=30)
if rel.status_code != 200: raise SystemExit(f"release: {rel.status_code} {rel.text[:200]}")
R = rel.json(); rs = ses.get(f"https://firebaserules.googleapis.com/v1/{R['rulesetName']}", timeout=30).json()
src = "\n".join(f.get("content", "") for f in rs.get("source", {}).get("files", []))
norm = "\n".join(l.rstrip() for l in src.replace("\r\n", "\n").strip().split("\n"))
h = hashlib.sha256(norm.encode()).hexdigest()
import re
red = norm; seen = []
for e in re.findall(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", norm):
    if e not in seen: seen.append(e)
for i, e in enumerate(seen): red = red.replace(e, f"<email-{i + 1}>")
KNOWN_R = {"15b74d1fd7f7cc736921e7cf1b6c13ffa62973c6718473338f6562771b47bf49": "v6 ⚠️ النص بدون الإيميل يطابق، بس البصمة الكاملة لا — تأكد إن إيميل المالك ما تغيّر",
           "f2f8e0d0535cb5315fffca7d372bdaef96ad1da1541e5ccbb869955e53e59e3f": "v6.1 ⚠️ النص بدون الإيميل يطابق، بس البصمة الكاملة لا",
           "7dd5296a5c5b923a77f78e6fde0810cbea5f25a6fcc858250635a339aad9a617": "v6.2 ⚠️ النص بدون الإيميل يطابق، بس البصمة الكاملة لا",
           "86ce9c03a1060032c1beb3f461c79a676274cd8e089f33e1f685cde4c31f3dc3": "v6.3 ⚠️ النص بدون الإيميل يطابق، بس البصمة الكاملة لا",
           "7fcefbaacacf1b6ce139e7d8aa6d49e0dab125b28625e085686b0c4db03b8b88": "v6.4 ⚠️ النص بدون الإيميل يطابق، بس البصمة الكاملة لا",
           "c417af8b23e503d932762807f0c83853217e1ca486f6008bc40117fdada37341": "v6.5 ⚠️ النص بدون الإيميل يطابق، بس البصمة الكاملة لا",
           "70054a9f8e86817f3a409fdbb3cd8bb914c213edcb2b96847ba4deb4837ab805": "v6.6 ⚠️ النص بدون الإيميل يطابق، بس البصمة الكاملة لا",
           "6cb67c9e09d03a8b987fa8e02d7a618a1a7714e2c072331c5f8b6fb49639619c": "v6.7 ⚠️ النص بدون الإيميل يطابق، بس البصمة الكاملة لا"}
out = {"live": KNOWN.get(h) or KNOWN_R.get(hashlib.sha256(red.encode()).hexdigest(), "نسخة غير معروفة (مو وحدة من نسخنا)"), "sha": h[:16], "updated": R.get("updateTime"),
       "hasLeague": "match /league/{wk}" in src, "hasLeagueMember": "match /m/{u}" in src, "lines": src.count("\n") + 1}
try:   # نشاط الدوري: آخر أسبوعين — مجموع كل كروب + كم سجل طالب انكتب بعد آخر نشر للقواعد
    import firebase_admin
    from datetime import datetime
    from firebase_admin import credentials, firestore
    from google.cloud.firestore_v1.base_query import FieldFilter
    firebase_admin.initialize_app(credentials.Certificate(info)); db = firestore.client()
    ut = (R.get("updateTime") or "").rstrip("Z"); b, _, frac = ut.partition(".")
    since = datetime.fromisoformat(b + ("." + frac[:6].ljust(6, "0") if frac else "") + "+00:00") if ut else None
    from datetime import timedelta
    from zoneinfo import ZoneInfo
    today = datetime.now(ZoneInfo("Asia/Baghdad")).date(); fri = today - timedelta(days=(today.weekday() - 4) % 7)   # الأسبوع يبدي الجمعة (نفس js/zgame.js)
    lg = []
    for wk in (fri, fri - timedelta(days=7)):
        w = db.document(f"league/{wk.isoformat()}").get()
        if not w.exists: lg.append({"wk": w.id, "exists": False}); continue
        d = w.to_dict() or {}; m = w.reference.collection("m")
        tot = m.count().get()[0][0].value
        new_ = m.where(filter=FieldFilter("at", ">", since)).count().get()[0][0].value if since else None
        lg.append({"wk": w.id, "A": d.get("A", 0), "B": d.get("B", 0), "subs": {k: v for k, v in d.items() if len(k) == 2}, "members": tot, "membersSinceRules": new_})
    out["league"] = lg
    # خزنة الطالب (v5): هل نسخ الطلاب الاحتياطية دا تنقبل بعد آخر نشر؟ — فحص يدوي بس (push) لأنه يقرا مستند لكل طالب
    if os.environ.get("GITHUB_EVENT_NAME") == "push" and since:
        us = [d.id for d in db.collection("users").select([]).stream()]
        have = newer = 0
        for i in range(0, len(us), 300):
            for snap in db.get_all([db.document(f"users/{u}/notes/_vault0") for u in us[i:i + 300]]):
                if not snap.exists: continue
                have += 1; at = (snap.to_dict() or {}).get("updatedAt")
                if at and at > since: newer += 1
        out["vault"] = {"users": len(us), "withBackup": have, "backupsSinceRules": newer}
    # 📄 قارئ الملازم داخل المنصة: هل الملزمة تنزل للمتصفح مباشرة من Drive بمفتاح الموقع العام (بدون أي حمل على Firebase)؟
    #    فحص يدوي بس. ما ينطبع أي رابط أو معرّف ملف — بس الحالة، وعدد الروابط حسب النوع.
    if os.environ.get("GITHUB_EVENT_NAME") == "push":
        try:
            import re as _r, urllib.request, urllib.error
            key = _r.search(r'apiKey:\s*"([^"]+)"', open(os.path.join(os.environ.get("GITHUB_WORKSPACE", "."), "js/config.js"), encoding="utf-8").read()).group(1)
            DRV = _r.compile(r"drive\.google\.com/(?:file/d/|open\?id=|uc\?(?:.*&)?id=)([\w-]{20,})")
            kinds, fids, n = {}, [], 0
            for d in db.collection("lectures").stream():
                n += 1
                for l in (d.to_dict() or {}).get("links") or []:
                    u, lab = str(l.get("url", "")), str(l.get("label", ""))[:12]
                    m = DRV.search(u); k = ("drive:" + lab) if m else ("other:" + (_r.sub(r"^https?://(www\.)?", "", u).split("/")[0][:30] or "?"))
                    kinds[k] = kinds.get(k, 0) + 1
                    if m and lab.upper() == "PDF" and len(fids) < 3: fids.append(m.group(1))
            res = []
            for fid in fids:
                req = urllib.request.Request(f"https://www.googleapis.com/drive/v3/files/{fid}?alt=media&key={key}", headers={"Origin": "https://mucom50.github.io", "Referer": "https://mucom50.github.io/", "Range": "bytes=0-1023"})
                try:
                    with urllib.request.urlopen(req, timeout=25) as r:
                        res.append({"status": r.status, "pdf": r.read(1024)[:4] == b"%PDF", "cors": r.headers.get("Access-Control-Allow-Origin"), "len": r.headers.get("Content-Range", "")[-12:]})
                except urllib.error.HTTPError as e:
                    j = e.read(3000).decode("utf-8", "ignore")
                    res.append({"status": e.code, "reason": (_r.search(r'"reason":\s*"([^"]+)"', j) or [None, ""])[1], "msg": (_r.search(r'"message":\s*"([^"]{0,120})', j) or [None, ""])[1], "cors": e.headers.get("Access-Control-Allow-Origin")})
            out["drive"] = {"lectures": n, "links": dict(sorted(kinds.items(), key=lambda x: -x[1])[:14]), "probe": res}
        except Exception as e: out["driveErr"] = f"{type(e).__name__}: {str(e)[:120]}"
except Exception as e: out["leagueErr"] = f"{type(e).__name__}: {str(e)[:160]}"
print(json.dumps({k: v for k, v in out.items() if k not in ("league",)}, ensure_ascii=False))
print("league weeks:", [(x["wk"], x.get("members"), x.get("membersSinceRules")) for x in out.get("league", [])])
if os.environ.get("OUT"):
    json.dump(out, open(os.path.join(os.environ["OUT"], "live.json"), "w"), ensure_ascii=False, indent=1, default=str)
