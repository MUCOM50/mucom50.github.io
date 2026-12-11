# 🎆 قواعد Realtime Database بأمان (ألعاب رأس السنة + قوائم staff/mem) — بـ commit على .github/rtdb/request.json بس
#   inspect : يقرا المنشور ويطبع البصمة وأسماء الأقسام بس (ولا سطر من القواعد) — ما يغيّر شي
#   publish : المنشور لازم = "from" بالضبط → بلوك .github/rtdb/fun.rules.json ينضاف بأول "rules" (نص، والباقي حرفياً مثل ما هو)
#             المفاتيح الجديدة لازم ما تكون موجودة، والجذر ما يعطي قراءة/كتابة عامة (حتى ما تنكسر الخصوصية والحدود)،
#             والناتج JSON سليم والأقسام القديمة نفسها بالضبط — وبعد النشر نقرا ونتأكد من البصمة
#   rollback: نشيل نفس البلوك بالضبط → القواعد ترجع حرفياً مثل قبل (البصمة لازم = "to")
#   remove  : يشيل أقسام انشالت من المنصة (keys من قائمة مسموحة بس: pix، presence) — حسن وافق 2026-12-11 «نظّفه كله».
#             المنشور لازم = "from"، ولازم يكون بس: الجذر + البلوك (نفس الملف بالضبط) + الأقسام اللي تنشال (ولا شي غيرها ينفقد).
#             الناتج = الجذر نفسه + البلوك. النسخة القديمة تنحفظ بالتقرير المشفّر بس. وإذا "data": true نمسح نفس الأقسام من البيانات
#             (أعداد بس بالسجل) ونتأكد إنها انمسحت.
import json, os, re, sys, hashlib
from datetime import datetime, timezone
from google.oauth2 import service_account
from google.auth.transport.requests import AuthorizedSession

ROOT = os.environ.get("GITHUB_WORKSPACE", ".")
OUT = os.environ.get("OUT", "")
REQ = json.load(open(os.path.join(ROOT, ".github/rtdb/request.json"), encoding="utf-8"))
action = str(REQ.get("action", "")).strip()
BLOCK = json.load(open(os.path.join(ROOT, ".github/rtdb/fun.rules.json"), encoding="utf-8"))
info = json.loads(os.environ["SA"]); pid = info["project_id"]
DB = f"https://{pid}-default-rtdb.firebaseio.com"
ses = AuthorizedSession(service_account.Credentials.from_service_account_info(info, scopes=[
    "https://www.googleapis.com/auth/firebase.database", "https://www.googleapis.com/auth/userinfo.email"]))
rep = {"action": action, "log": []}

def say(msg, **secret):            # السطر العام (بدون أي نص قواعد) + التفاصيل للتقرير المشفّر بس
    print(msg); rep["log"].append({"msg": msg, **secret})
def done(code=0, **kw):
    rep.update(kw)
    if OUT:
        os.makedirs(OUT, exist_ok=True); json.dump(rep, open(os.path.join(OUT, "rtdb.json"), "w"), ensure_ascii=False, indent=1)
    sys.exit(code)
def norm(t): return "\n".join(l.rstrip() for l in t.replace("\r\n", "\n").strip().split("\n"))
def sha(t): return hashlib.sha256(norm(t).encode()).hexdigest()
def strip_comments(t):             # قواعد RTDB تقبل تعليقات // و /* */ — نشيلهن قبل ما نقرا الـ JSON (برّه النصوص بس)
    out, i, n, ins = [], 0, len(t), False
    while i < n:
        c = t[i]
        if ins:
            out.append(c)
            if c == "\\" and i + 1 < n: out.append(t[i + 1]); i += 2; continue
            if c == '"': ins = False
            i += 1; continue
        if c == '"': ins = True; out.append(c); i += 1; continue
        if t.startswith("//", i): j = t.find("\n", i); i = n if j < 0 else j; continue
        if t.startswith("/*", i): j = t.find("*/", i + 2); i = n if j < 0 else j + 2; continue
        out.append(c); i += 1
    return "".join(out)
def parse(t):
    try: return json.loads(strip_comments(t))
    except Exception as e: say(f"⛔ القواعد مو JSON سليم ({type(e).__name__})"); done(1, result="parse-failed")
def get_rules():
    r = ses.get(f"{DB}/.settings/rules.json", timeout=30)
    if r.status_code != 200: say(f"⛔ قراءة قواعد Realtime Database فشلت: {r.status_code}" + (" (الحساب ما عنده صلاحية)" if r.status_code in (401, 403) else "")); done(1, result="read-failed")
    return r.text
def kind(v):                       # وصف قاعدة الجذر بدون نصها: ماكو / false / true / تعبير
    return "none" if v is None else ("false" if v is False or v == "false" else "true" if v is True or v == "true" else "expr")
def block_text(trailing_comma):
    parts = []
    for k, v in BLOCK.items():
        body = json.dumps(v, ensure_ascii=False, indent=2).replace("\n", "\n    ")
        parts.append(f"    {json.dumps(k)}: {body}")
    return "\n" + ",\n".join(parts) + ("," if trailing_comma else "") + "\n"
ANCHOR = re.compile(r'"rules"\s*:\s*\{')
def fresh():
    try: age = (datetime.now(timezone.utc) - datetime.fromisoformat(str(REQ.get("at", "")).replace("Z", "+00:00"))).total_seconds()
    except Exception: age = 1e9
    return -300 <= age <= 1800

t0 = get_rules(); h0 = sha(t0); R0 = parse(t0); rules0 = R0.get("rules") if isinstance(R0, dict) else None
if not isinstance(rules0, dict): say("⛔ ما لگيت \"rules\" بالقواعد المنشورة"); done(1, result="no-rules")
keys0 = sorted(k for k in rules0 if not k.startswith("."))
ours = [k for k in BLOCK if k in rules0]
say(f"المنشور هسة: بصمة {h0[:12]} · الأقسام: {', '.join(keys0) or '—'} · الجذر: قراءة {kind(rules0.get('.read'))}، كتابة {kind(rules0.get('.write'))}")
rep["before"] = {"sha": h0, "keys": keys0}

if action == "inspect":
    say("🔎 فحص بس — ما تغيّر شي" + (f" (بلوك اللعبتين موجود: {', '.join(ours)})" if ours else " (بلوك اللعبتين مو موجود)"))
    print("from:", h0)
    done(0, result="inspected")
elif action == "publish":
    if not fresh(): say("⛔ الطلب قديم أو بدون وقت (at) — اكتب وقت جديد (UTC) بـ request.json"); done(1, result="stale-request")
    if all(k in rules0 and rules0[k] == BLOCK[k] for k in BLOCK): say("بلوك اللعبتين منشور أصلاً — ما يحتاج شي ✅"); done(0, result="already")
    if h0 != REQ.get("from"): say("⛔ المنشور مو الأساس المطلوب (from) — ما لمست شي"); done(1, result="wrong-base")
    if ours: say(f"⛔ أقسام بنفس الاسم موجودة أصلاً ({', '.join(ours)}) — ما أكتب فوكها"); done(1, result="key-clash")
    if kind(rules0.get(".read")) not in ("none", "false") or kind(rules0.get(".write")) not in ("none", "false"):
        say("⛔ الجذر يعطي قراءة/كتابة عامة — قواعد اللعبتين ما تحمي شي وياه. ما لمست شي"); done(1, result="root-open")
    ms = list(ANCHOR.finditer(t0))
    if len(ms) != 1: say(f"⛔ \"rules\" موجودة {len(ms)} مرة — ما أعرف وين أضيف"); done(1, result="anchor")
    e = ms[0].end(); rest = strip_comments(t0[e:]).lstrip()
    new = t0[:e] + block_text(trailing_comma=not rest.startswith("}")) + t0[e:].lstrip("\n")
    R1 = parse(new); rules1 = R1.get("rules", {})
    if any(rules1.get(k) != v for k, v in BLOCK.items()) or {k: v for k, v in rules1.items() if k not in BLOCK} != rules0 or {k: v for k, v in R1.items() if k != "rules"} != {k: v for k, v in R0.items() if k != "rules"}:
        say("⛔ الناتج مو «القديم + البلوك» بالضبط — ما نشرت شي"); done(1, result="mismatch")
    h1 = sha(new)
    say(f"الناتج = المنشور + بلوك اللعبتين ({', '.join(BLOCK)}) ✅ والباقي حرفياً نفسه — بصمة الناتج: {h1}")
    r = ses.put(f"{DB}/.settings/rules.json", data=new.encode("utf-8"), headers={"Content-Type": "application/json; charset=utf-8"}, timeout=60)
    if r.status_code != 200:
        say(f"⛔ Firebase رفض القواعد (ما انتشرت): {r.status_code}", body=r.text[:1500]); done(1, result="put-failed")
    want = h1
elif action == "rollback":
    if not fresh(): say("⛔ طلب الرجوع قديم أو بدون وقت (at) — اكتب وقت جديد (UTC) بـ request.json"); done(1, result="stale-request")
    if not ours: say("بلوك اللعبتين مو منشور أصلاً — ما يحتاج شي ✅"); done(0, result="already")
    ms = list(ANCHOR.finditer(t0))
    if len(ms) != 1: say("⛔ ما لگيت مكان البلوك بوضوح"); done(1, result="anchor")
    e = ms[0].end(); hit = None
    for tc in (True, False):
        bt = block_text(tc)
        if t0[e:].startswith(bt): hit = bt; break
    if not hit: say("⛔ البلوك المنشور مو نفس الملف حرفياً (أحد عدّله؟) — ما لمست شي"); done(1, result="block-changed")
    new = t0[:e] + "\n" + t0[e + len(hit):]
    h1 = sha(new)
    if REQ.get("to") and h1 != REQ["to"]: say(f"⛔ الرجوع ما يطلع النسخة المطلوبة (بصمة {h1[:12]}) — ما لمست شي"); done(1, result="mismatch")
    r = ses.put(f"{DB}/.settings/rules.json", data=new.encode("utf-8"), headers={"Content-Type": "application/json; charset=utf-8"}, timeout=60)
    if r.status_code != 200: say(f"⛔ Firebase رفض الرجوع: {r.status_code}", body=r.text[:1500]); done(1, result="put-failed")
    want = h1
elif action == "remove":
    ALLOW = {"pix", "presence"}
    keys = [str(k) for k in (REQ.get("keys") or [])]
    if not keys or any(k not in ALLOW for k in keys): say(f"⛔ أقسام مو مسموح تنشال ({', '.join(keys) or '—'})"); done(1, result="bad-keys")
    if not fresh(): say("⛔ الطلب قديم أو بدون وقت (at) — اكتب وقت جديد (UTC) بـ request.json"); done(1, result="stale-request")
    here = [k for k in keys if k in rules0]
    want = h0
    if here:
        if h0 != REQ.get("from"): say("⛔ المنشور مو الأساس المطلوب (from) — ما لمست شي"); done(1, result="wrong-base")
        extra = sorted(set(k for k in rules0 if not k.startswith(".")) - set(BLOCK) - set(keys))
        if extra: say(f"⛔ بالمنشور أقسام ثانية ({', '.join(extra)}) — ما أشيل شي حتى ما تنفقد"); done(1, result="unexpected")
        if any(rules0.get(k) != v for k, v in BLOCK.items()): say("⛔ بلوك الألعاب المنشور مو نفس الملف — ما لمست شي"); done(1, result="block-changed")
        if kind(rules0.get(".read")) not in ("none", "false") or kind(rules0.get(".write")) not in ("none", "false"):
            say("⛔ الجذر يعطي قراءة/كتابة عامة — ما لمست شي"); done(1, result="root-open")
        base = json.dumps({**{k: v for k, v in R0.items() if k != "rules"}, "rules": {k: rules0[k] for k in (".read", ".write") if k in rules0}}, ensure_ascii=False, indent=2)
        ms = list(ANCHOR.finditer(base)); e = ms[0].end(); rest = base[e:].lstrip()
        new = base[:e] + block_text(trailing_comma=not rest.startswith("}")) + base[e:].lstrip("\n")
        R1 = parse(new); rules1 = R1.get("rules", {})
        if {k: v for k, v in rules1.items()} != {**{k: rules0[k] for k in (".read", ".write") if k in rules0}, **BLOCK}:
            say("⛔ الناتج مو «الجذر + البلوك» بالضبط — ما نشرت شي"); done(1, result="mismatch")
        h1 = sha(new); rep["prev"] = t0                      # النسخة القديمة: بالتقرير المشفّر بس (للرجوع إذا احتجناها)
        say(f"الناتج = الجذر + بلوك الألعاب ({', '.join(BLOCK)}) — ينشالن: {', '.join(here)} · بصمة الناتج: {h1}")
        r = ses.put(f"{DB}/.settings/rules.json", data=new.encode("utf-8"), headers={"Content-Type": "application/json; charset=utf-8"}, timeout=60)
        if r.status_code != 200: say(f"⛔ Firebase رفض القواعد (ما انتشرت): {r.status_code}", body=r.text[:1500]); done(1, result="put-failed")
        want = h1
    else:
        say(f"القواعد ما بيها ({', '.join(keys)}) أصلاً ✅")
    h2 = sha(get_rules()); ok = h2 == want
    say(("✅ " if ok else "⛔ ") + f"المنشور هسة: بصمة {h2[:12]}" + ("" if ok else " — مو اللي متوقع!"))
    print("from:", h0); print("now:", h2)
    if not ok: done(1, result="verify-failed", after=h2)
    if REQ.get("data") is True:                              # 🧽 البيانات نفسها (أعداد بس بالسجل)
        for k in keys:
            g = ses.get(f"{DB}/{k}.json", params={"shallow": "true"}, timeout=60)
            n = len(g.json() or {}) if g.status_code == 200 else -1
            sub = ""
            if k == "pix" and n > 0:
                cnt = lambda q: len(ses.get(f"{DB}/pix/main/{q}.json", params={"shallow": "true"}, timeout=60).json() or {})
                sub = f" (أعمدة {cnt('c')} · سجل {cnt('l')} · طلاب {cnt('u')})"
            d = ses.delete(f"{DB}/{k}.json", params={"writeSizeLimit": "unlimited"}, timeout=120)
            left = ses.get(f"{DB}/{k}.json", params={"shallow": "true"}, timeout=60).json()
            say(("🧽 " if d.status_code == 200 and left is None else "⛔ ") + f"{k}: انمسح {n} عنصر{sub}" + ("" if d.status_code == 200 and left is None else f" — فشل ({d.status_code})"))
            if not (d.status_code == 200 and left is None): done(1, result="data-failed", after=h2)
    done(0, result="removed", after=h2)
else:
    say(f"⛔ أمر غير معروف: {action}"); done(1)

h2 = sha(get_rules()); ok = h2 == want
say(("✅ " if ok else "⛔ ") + f"المنشور هسة: بصمة {h2[:12]}" + ("" if ok else " — مو اللي متوقع!"))
print("from:", h0); print("now:", h2)
done(0 if ok else 1, result=("published" if action == "publish" else "rolled-back") if ok else "verify-failed", after=h2)
