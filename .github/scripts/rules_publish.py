# 🚀 ينشر قواعد Firestore بأمان — نقلتين بس مسموحة، وكل وحدة مقفولة بالبصمة:
#   league-v3 : المنشور هسة لازم يكون v1 بالضبط → نبدّل قسم «دوري الكروبات» بس بنسخة v3 (نفس LEAGUE_RULES بـ js/zgame.js)
#               والناتج لازم يطلع v3 بالضبط (نفس الملف اللي عند الممثل) — أي اختلاف = ما نلمس شي
#   isle-v4   : المنشور لازم يكون v3 بالضبط → نضيف قسم «جزيرة الكنز» (.github/rules/isle-v4.block) بآخر القواعد بس
#               والناتج لازم يطلع v4 بالضبط
#   vault-v5  : المنشور لازم يكون v4 بالضبط → نبدّل أقسام users الأربعة (done/notes/saved/meta) بس، حرفياً من .github/rules/vault-v5.json
#               (خزنة الطالب js/vault.js: السيرفر يقبل بس قطع النسخة _vault0..39) والناتج لازم يطلع v5 بالضبط
#   sec-*     : نسخ الأمان (sec-v6 من v5، sec-v6b من v6…): تبديلات حرفية من .github/rules/<action>.json
#               المنشور لازم = from بالضبط، والناتج (بعد إخفاء الإيميل) لازم = to_redacted بالضبط
#   rollback  : يرجّع النسخة اللي قبل المنشورة (v6 → v5 → v4 → v3 → v1) من النسخ المحفوظة بسيرفر Firebase
# القواعد ما تنحفظ بالمستودع (بيها إيميل المالك): تنقرا من السيرفر نفسه، وما ينطبع منها ولا سطر — التقرير الكامل يتشفّر
import json, os, re, sys, hashlib
from google.oauth2 import service_account
from google.auth.transport.requests import AuthorizedSession

V1 = "dbbd87747ae53977dad4dff00f417435a6358c43d89cdebfdb53f9bbbc0b3816"
V3 = "11f6d1759f94c2e5a77aa60298470364395e619ea704ab1984405a4e0761bda8"
V4 = "5e4d53fabecfe1d176544a19e3cd2495216e99a46271ea66fac39307bbe6d703"
V5 = "c055a27e37e433a842464bbf5d080185d1148bcafcfb1c19ff3a4c65256596ed"
V6 = "e2bd41e8f5ee34d51f0994e26813c63585b2f2371a0c33fb5d362343ae7806fd"
V6B = "2ae6c70afc700c0efb1496afb5c918c8a7a2112cdde6a86fd6d420cf187c6e48"
V6C = "4f6ff919ea9e43731805f7ecd0a245c0f644243836c01fc6224a73c280b82dd1"   # v6.2 = v6.1 + sec-v6c.json (الصلاحيات للممثل بس) — انتشرت 2026-12-06   # v6.1 = v6 + sec-v6b.json — انتشرت 2026-12-06   # v5 + أمان (sec-v6.json) — انتشرت 2026-12-06
V6D = "ce7f163131095eab22b61a8495314bda524759097f1b01b6331860c2108a10fb"   # v6.3 = v6.2 + sec-v6d.json (رقم نسخة الحزمة بنفس دفعة كتابتها أو مسحها) — انتشرت 2026-12-07
V6E = "9e2468995e65730b4e023fb20b0ae7b7ad004225610debe59945654ffbb9c5bc"   # v6.4 = v6.3 + sec-v6e.json (ملاحظات الطلبة بيها لحد 4 صور، وملاحظة بصورة بس + 🎄 شجرة الدفعة xmas/tree)
V6F = "fde328cafa4bce5a05e45f84606e548f8687e1054875873e0b4071a94465ec84"   # v6.5 = v6.4 + sec-v6f.json (🎄 الكرة باسم الطالب الحقيقي بس — «مجهول» انشال)
V6G = "7ad0af7dc404d2bc17b5cda841b24e02f07547c3a5a2a73cc29cff5297cf3525"   # v6.6 = v6.5 + sec-v6g.json (🛡️ الدرجات لصاحب الكود الحاجز بس، diag/subq/tokens تحتاج حساب بالمنصة)
V6H = "22cfb9a95e6c5a6d3d1508489e2857b521519dab1bab4a3c364b9f38d951fc91"   # v6.7 = v6.6 + sec-v6h.json (🛡️ 60 صورة باليوم للطالب، زرّين طوارئ up/reg، المرفوض ينقطع كلياً)
V6I = "f0edb4dc140ada4ed9a50cc03d0de7844b35c6cf3f45b2039a07a63466acb948"   # v6.8 = v6.7 + sec-v6i.json (🎅 Secret Santa: santa/main — تسجيل، سحب بالسيرفر، كشف بوقته، رسائل مجهولة، جدار)
V6J = "f980607eff3328f485869b56c34a7402bcdb3bbf1f45158373f46cbdd2acaa15"   # v6.9 = v6.8 + sec-v6j.json (🎨 لوحة الدفعة: pix/main — مربع واحد بكل كتابة وعدّاد يومي؛ 🎆 ألعاب نارية رأس السنة: fw/{y})
V6K = "dccb1ee53b5f9c2c5ef1f1608685945dbc58175d24e785af9199d119e9abdd10"   # v6.10 = v6.9 + sec-v6k.json (🧱 لوحة الدفعة pix/main انشالت — مسكّرة؛ حسن 2026-12-11 «نظّفه كله»)
NAME = {V1: "v1", V3: "v3", V4: "v4", V5: "v5", V6: "v6", V6B: "v6.1", V6C: "v6.2", V6D: "v6.3", V6E: "v6.4", V6F: "v6.5", V6G: "v6.6", V6H: "v6.7", V6I: "v6.8", V6J: "v6.9", V6K: "v6.10"}
PREV = {V6K: V6J, V6J: V6I, V6I: V6H, V6H: V6G, V6G: V6F, V6F: V6E, V6E: V6D, V6D: V6C, V6C: V6B, V6B: V6, V6: V5, V5: V4, V4: V3, V3: V1}   # الرجوع: v6.10 ← v6.9 ← v6.8 ← v6.7 ← v6.6 ← v6.5 ← v6.4 ← v6.3 ← v6.2 ← v6.1 ← v6 ← v5 ← v4 ← v3 ← v1
API = "https://firebaserules.googleapis.com/v1"
ROOT = os.environ.get("GITHUB_WORKSPACE", ".")
OUT = os.environ.get("OUT", "")
REQ = json.load(open(os.path.join(ROOT, ".github/rules/publish.json")))
action = (os.environ.get("ACTION") or REQ["action"]).strip()
info = json.loads(os.environ["SA"]); pid = info["project_id"]
ses = AuthorizedSession(service_account.Credentials.from_service_account_info(info, scopes=["https://www.googleapis.com/auth/firebase"]))
REL = f"projects/{pid}/releases/cloud.firestore"
rep = {"action": action, "log": []}
V6_BUILT = None

def say(msg, **secret):           # السطر العام بالـ log (بدون أي نص قواعد) + التفاصيل للتقرير المشفّر بس
    print(msg); rep["log"].append({"msg": msg, **secret})
def done(code=0, **kw):
    rep.update(kw)
    if OUT:
        os.makedirs(OUT, exist_ok=True); json.dump(rep, open(os.path.join(OUT, "publish.json"), "w"), ensure_ascii=False, indent=1)
    sys.exit(code)
def norm(t): return "\n".join(l.rstrip() for l in t.replace("\r\n", "\n").strip().split("\n"))
def sha(t): return hashlib.sha256(norm(t).encode()).hexdigest()
def label(h): return NAME.get(h, "غير معروفة")
def get_ruleset(name):
    r = ses.get(f"{API}/{name}", timeout=30)
    if r.status_code != 200: say(f"قراءة النسخة فشلت: {r.status_code}", body=r.text[:600]); done(1)
    files = r.json().get("source", {}).get("files", [])
    if len(files) != 1: say(f"عدد ملفات القواعد غير متوقع: {len(files)}"); done(1)
    return files[0]
def live():
    r = ses.get(f"{API}/{REL}", timeout=30)
    if r.status_code != 200: say(f"قراءة الإصدار المنشور فشلت: {r.status_code}", body=r.text[:600]); done(1)
    R = r.json(); f = get_ruleset(R["rulesetName"])
    return R, f
def point_release(ruleset_name):
    r = ses.patch(f"{API}/{REL}", json={"release": {"name": REL, "rulesetName": ruleset_name}}, timeout=30)
    if r.status_code != 200:
        say(f"تبديل الإصدار المنشور رُفض: {r.status_code}" + (" (الحساب ما عنده صلاحية نشر القواعد)" if r.status_code == 403 else ""), body=r.text[:800]); done(1)
def league_span(lines):
    s = [i for i, l in enumerate(lines) if l.startswith("    // ⚡ الزون — دوري الكروبات")]
    if len(s) != 1: return None
    m = [i for i in range(s[0], len(lines)) if lines[i].strip().startswith("match /league/{wk}")]
    if not m: return None
    d = 0
    for e in range(m[0], len(lines)):
        d += lines[e].count("{") - lines[e].count("}")
        if d == 0: return s[0], e
    return None

R0, f0 = live(); h0 = sha(f0["content"])
rep["before"] = {"ruleset": R0["rulesetName"], "updated": R0.get("updateTime"), "sha": h0}
say(f"المنشور هسة: {label(h0)} (بصمة {h0[:12]}، آخر نشر {R0.get('updateTime', '?')})")

if action == "league-v3":
    if h0 == V3: say("v3 منشورة أصلاً — ما يحتاج شي ✅"); done(0, result="already")
    if h0 != V1: say("⛔ المنشور مو v1 ولا v3 — ما راح ألمس القواعد. (أحد نشر نسخة ثانية؟ لازم تتراجع يدوياً)"); done(1, result="unknown-live")
    zg = open(os.path.join(ROOT, "js/zgame.js"), encoding="utf-8").read()
    m = re.search(r"LEAGUE_RULES\s*=\s*`([^`]*)`", zg)
    if not m: say("⛔ ما لگيت LEAGUE_RULES بـ js/zgame.js"); done(1)
    L = norm(f0["content"]).split("\n"); sp = league_span(L)
    if not sp: say("⛔ ما لگيت قسم الدوري بالقواعد المنشورة بشكل واضح"); done(1)
    new = "\n".join(L[:sp[0]] + m.group(1).split("\n") + L[sp[1] + 1:]) + "\n"
    h1 = sha(new)
    if h1 != V3: say(f"⛔ الناتج مو v3 بالضبط (بصمة {h1[:12]}) — ما نشرت شي"); done(1, result="mismatch")
    say(f"الناتج = v3 بالضبط ✅ (بدّلت الأسطر {sp[0] + 1}–{sp[1] + 1} بس، والباقي حرفياً نفس المنشور)")
    r = ses.post(f"{API}/projects/{pid}/rulesets", json={"source": {"files": [{"name": f0.get("name") or "firestore.rules", "content": new}]}}, timeout=60)
    if r.status_code != 200:
        say(f"⛔ Firebase رفض النسخة (ما انتشرت): {r.status_code}" + (" — الحساب ما عنده صلاحية" if r.status_code == 403 else " — خطأ ترجمة القواعد"), body=r.text[:1500]); done(1, result="create-failed")
    rs = r.json()["name"]; say("انحفظت النسخة الجديدة بالسيرفر (بعدها مو منشورة)", ruleset=rs)
    point_release(rs)
elif action == "isle-v4":
    if h0 == V4: say("v4 منشورة أصلاً — ما يحتاج شي ✅"); done(0, result="already")
    if h0 != V3: say(f"⛔ المنشور مو v3 ({label(h0)}) — لازم v3 أول (league-v3). ما لمست شي"); done(1, result="not-v3")
    L = norm(f0["content"]).split("\n")
    if L[-2:] != ["  }", "}"]: say("⛔ نهاية القواعد مو بالشكل المتوقع"); done(1)
    blk = open(os.path.join(ROOT, ".github/rules/isle-v4.block"), encoding="utf-8").read().rstrip("\n").split("\n")
    new = "\n".join(L[:-2] + blk + L[-2:]) + "\n"
    h1 = sha(new)
    if h1 != V4: say(f"⛔ الناتج مو v4 بالضبط (بصمة {h1[:12]}) — ما نشرت شي"); done(1, result="mismatch")
    say(f"الناتج = v4 بالضبط ✅ (انضاف قسم الجزيرة بالآخر بس — {len(blk)} سطر، والباقي حرفياً نفس المنشور)")
    r = ses.post(f"{API}/projects/{pid}/rulesets", json={"source": {"files": [{"name": f0.get("name") or "firestore.rules", "content": new}]}}, timeout=60)
    if r.status_code != 200:
        say(f"⛔ Firebase رفض النسخة (ما انتشرت): {r.status_code}", body=r.text[:1500]); done(1, result="create-failed")
    rs = r.json()["name"]; say("انحفظت النسخة الجديدة بالسيرفر (بعدها مو منشورة)", ruleset=rs)
    point_release(rs)
elif action == "vault-v5":
    if h0 == V5: say("v5 منشورة أصلاً — ما يحتاج شي ✅"); done(0, result="already")
    if h0 != V4: say(f"⛔ المنشور مو v4 ({label(h0)}) — لازم v4 أول (isle-v4). ما لمست شي"); done(1, result="not-v4")
    spec = json.load(open(os.path.join(ROOT, ".github/rules/vault-v5.json"), encoding="utf-8"))
    new = norm(f0["content"])
    for i, r in enumerate(spec["replace"]):
        if new.count(r["old"]) != 1: say(f"⛔ القسم {i + 1} ما موجود مرة وحدة بالضبط — ما نشرت شي"); done(1, result="block-missing")
        new = new.replace(r["old"], r["new"])
    new += "\n"; h1 = sha(new)
    if h1 != V5: say(f"⛔ الناتج مو v5 بالضبط (بصمة {h1[:12]}) — ما نشرت شي"); done(1, result="mismatch")
    say(f"الناتج = v5 بالضبط ✅ (تبدّلت {len(spec['replace'])} أقسام بـ users بس، والباقي حرفياً نفس المنشور)")
    r = ses.post(f"{API}/projects/{pid}/rulesets", json={"source": {"files": [{"name": f0.get("name") or "firestore.rules", "content": new}]}}, timeout=60)
    if r.status_code != 200:
        say(f"⛔ Firebase رفض النسخة (ما انتشرت): {r.status_code}", body=r.text[:1500]); done(1, result="create-failed")
    rs = r.json()["name"]; say("انحفظت النسخة الجديدة بالسيرفر (بعدها مو منشورة)", ruleset=rs)
    point_release(rs)
elif action.startswith("sec-") and re.fullmatch(r"sec-[a-z0-9]+", action):
    # نسخ الأمان (sec-v6, sec-v6b…): ملف تبديلات .github/rules/<action>.json — المنشور لازم = spec.from بالضبط،
    # والناتج بعد إخفاء الإيميل لازم = spec.to_redacted بالضبط (نفس النص اللي انراجع)
    sys.path.insert(0, os.path.join(ROOT, ".github/scripts"))
    from rules_build import apply as sp_apply, redact as sp_redact
    spec = json.load(open(os.path.join(ROOT, ".github/rules", action + ".json"), encoding="utf-8"))
    if sha(sp_redact(f0["content"])) == spec["to_redacted"]: say(f"{action} منشورة أصلاً — ما يحتاج شي ✅"); done(0, result="already")
    if h0 != spec["from"]: say(f"⛔ المنشور ({label(h0)}) مو الأساس المطلوب لـ {action} — ما لمست شي"); done(1, result="wrong-base")
    try: new = sp_apply(f0["content"], spec)
    except SystemExit: say("⛔ قسم من التبديلات ما موجود مرة وحدة بالضبط — ما نشرت شي"); done(1, result="block-missing")
    h1 = sha(new); V6_BUILT = h1; NAME[h1] = action
    if sha(sp_redact(new)) != spec["to_redacted"]: say(f"⛔ الناتج مو {action} بالضبط — ما نشرت شي"); done(1, result="mismatch")
    say(f"الناتج = {action} بالضبط ✅ (تبدّلت {len(spec['replace'])} أقسام بس، والباقي حرفياً نفس المنشور) — بصمة الناتج: {h1}", built=h1)
    r = ses.post(f"{API}/projects/{pid}/rulesets", json={"source": {"files": [{"name": f0.get("name") or "firestore.rules", "content": new}]}}, timeout=60)
    if r.status_code != 200:
        say(f"⛔ Firebase رفض النسخة (ما انتشرت): {r.status_code}", body=r.text[:1500]); done(1, result="create-failed")
    rs = r.json()["name"]; say("انحفظت النسخة الجديدة بالسيرفر (بعدها مو منشورة)", ruleset=rs)
    point_release(rs)
elif action == "rollback":
    # 🛡️ الرجوع لازم يكون طلب جديد ("at" خلال 30 دقيقة) — حتى إعادة تشغيل (Re-run) رجوع قديم ما ترجّع القواعد خطوة لورا
    from datetime import datetime, timezone
    try: age = (datetime.now(timezone.utc) - datetime.fromisoformat(str(REQ.get("at", "")).replace("Z", "+00:00"))).total_seconds()
    except Exception: age = 1e9
    if not (-300 <= age <= 1800): say("⛔ طلب الرجوع قديم أو بدون وقت (at) — اكتب وقت جديد (UTC) بـ publish.json"); done(1, result="stale-request")
    if h0 not in PREV: say(f"⛔ المنشور ({label(h0)}) ما إله نسخة سابقة معروفة — ما لمست شي"); done(1, result="unknown-live")
    want_prev = PREV[h0]
    tok, target = "", None
    for _ in range(5):   # Firebase يرتبهن من الأحدث للأقدم
        r = ses.get(f"{API}/projects/{pid}/rulesets", params={"pageSize": 50, **({"pageToken": tok} if tok else {})}, timeout=30)
        if r.status_code != 200: say(f"قائمة النسخ فشلت: {r.status_code}", body=r.text[:600]); done(1)
        J = r.json()
        for it in J.get("rulesets", []):
            if it["name"] == R0["rulesetName"]: continue
            if sha(get_ruleset(it["name"])["content"]) == want_prev: target = it["name"]; break
        tok = J.get("nextPageToken", "")
        if target or not tok: break
    if not target: say(f"⛔ ما لگيت نسخة {label(want_prev)} محفوظة بالسيرفر"); done(1, result="no-prev")
    say(f"لگيت آخر نسخة {label(want_prev)} — راح أرجعها", ruleset=target); point_release(target)
else:
    say(f"⛔ أمر غير معروف: {action}"); done(1)

R1, f1 = live(); h1 = sha(f1["content"])
want = {"league-v3": V3, "isle-v4": V4, "vault-v5": V5}.get(action) or (V6_BUILT if action.startswith("sec-") else PREV.get(h0))
rep["after"] = {"ruleset": R1["rulesetName"], "updated": R1.get("updateTime"), "sha": h1}
ok = h1 == want
say(("✅ " if ok else "⛔ ") + f"المنشور هسة: {label(h1)} (بصمة {h1[:12]})" + ("" if ok else " — مو اللي متوقع!"))
done(0 if ok else 1, result="published" if ok else "verify-failed", rollbackTo=R0["rulesetName"])
