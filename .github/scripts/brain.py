#!/usr/bin/env python3
# 🧠 «العقل» — المرحلة الأولى (أصغر تجربة بموافقة حسن 17/12، م26 — مراجعة 31/12). يشتغل على GitHub بالأتمتة الموجودة، مو على المنصة ولا على Claude:
#   👁️ health.py (كل ساعة): أخطاء التلفونات، مفاتيح الذكاء الاصطناعي، الاستهلاك، الأتمتة ← «عين» مشفّرة (artifact اسمه brain-eye، يوم واحد)
#   🧠 auto.py (كل نص ساعة، بنفس قراءة «المتحكم» الوحدة config/public — م10) + هذا الملف: العين + النشر (GitHub) + الامتحانات + الدستور
#      ← s.enc (حالة مشفّرة لمجسم /brain/ — حسن وأحمد بس) + todo.md («قائمة التطوير» لكل محادثة: بلا أسماء ولا نص أخطاء) بفرع brain (commit واحد بلا تاريخ)
#      + p.json (👀 «مشاهدة الطلاب» — قرار حسن 17/12: أوقات النبضات بس، بلا كلام ولا أرقام ولا ألوان حالة)
#   🔧 يصلّح وحده بس اللي يرجع: (1) نشر واگف بفحص يتذبذب = يعيده مرة وحدة (brain.yml) · (2) مفتاح ذكاء اصطناعي إضافي واگف = ينزل لآخر القائمة
#      لحد ما يرجع (health.py) · (3) «يحتاج تصليح» عند طالبين أو أكثر خلال ساعة بعد تحديث = إشعار بس (health.py)
#   ⛔ ممنوع عليه (م19): تغيير كود أو نشره، نشر قواعد، حذف بيانات، إشعار للكل، تعديل الدستور (يفحصه ويقترح مواد بس).
#   🔑 المفتاح مشتق من سر FIREBASE_SA (ما يحتاج سر جديد، ويتبدّل وحده إذا تبدّل) — يوصل لتلفونات حسن وأحمد بس برابط بإشعار (ops/pushTest).
#   تجربة محلية بلا Firebase ولا GitHub:  python3 .github/scripts/brain.py --dry [--out DIR]   (حواس مخترعة ← الحالة وقائمة التطوير)
import base64, hashlib, hmac, io, json, os, re, sys, time, urllib.error, urllib.request, zipfile
from datetime import datetime, timezone, timedelta

BG = timezone(timedelta(hours=3))
REPO = os.environ.get("GITHUB_REPOSITORY") or "MUCOM50/mucom50.github.io"
SITE = "https://mucom50.github.io/"
UA = {"User-Agent": "mucom50-brain"}
PARTS = ["deploy", "phones", "ai", "exams", "req", "usage"]
RANK = {"ok": 0, "watch": 1, "red": 2}
CONV = {"🏛️": "المنصة", "📚": "الدراسة", "📝": "المحتوى", "🧠": "AI", "👤": "حسن"}
DAYS = ["الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"]
KEEP = 7 * 864e5   # البند يبقى بالقائمة 7 أيام من آخر مرة انشاف

# ---------- 🔒 التشفير (AES-256-GCM — نفس اللي تفكّه صفحة /brain/ بـ WebCrypto) ----------
b64 = lambda b: base64.b64encode(b).decode()
def key_of(sa):
    pk = str((sa or {}).get("private_key") or "")
    if not pk: return None, ""
    k = hmac.new(pk.encode(), b"mucom50-brain-v1", hashlib.sha256).digest()
    return k, hashlib.sha256(k).hexdigest()[:8]
def kstr(k): return base64.urlsafe_b64encode(k).decode().rstrip("=")
def link_of(k): return SITE + "brain/#k=" + kstr(k)
def seal(obj, k, kid):
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    iv = os.urandom(12)
    ct = AESGCM(k).encrypt(iv, json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode(), kid.encode())
    return json.dumps({"v": 1, "kid": kid, "iv": b64(iv), "ct": b64(ct)}).encode()
def unseal(blob, k, kid):
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    d = json.loads(blob)
    if d.get("kid") != kid: return None
    return json.loads(AESGCM(k).decrypt(base64.b64decode(d["iv"]), base64.b64decode(d["ct"]), kid.encode()))
def kh(key): return hashlib.sha1(str(key).encode()).hexdigest()[:6]   # بصمة مفتاح مزوّد (بلا المفتاح نفسه)
def ai_reorder(extra, codes, now_iso):
    """🔑 تصليح (2): codes = {بصمة المفتاح: كود الفحص}. الواگف (400/401/403) ينزل لآخر القائمة ويتعلّم down، واللي رجع (200/429) يرجع لمكانه (pos).
    يرجّع (القائمة الجديدة، [نصوص التصليح]) — بلا مفاتيح بالنص. المزوّد المطفي (off) ما ينفحص فما يتحرك."""
    L = [dict(x) if isinstance(x, dict) else x for x in (extra or [])]
    fx, back = [], []
    for i, x in enumerate(L):
        if not isinstance(x, dict) or not x.get("key") or kh(x["key"]) not in codes: continue
        c, nm = codes[kh(x["key"])], str(x.get("name") or x.get("preset") or f"مزوّد {i + 1}")[:30]
        if c in (400, 401, 403) and not x.get("down"):
            x["down"], x["pos"] = now_iso, i; fx.append(f"🔑 «{nm}» مفتاحه واگف ({c}) ← نزّلته لآخر القائمة لحد ما يرجع")
        elif c in (200, 429) and x.get("down"):
            x.pop("down", None); back.append(x); fx.append(f"🔑 «{nm}» رجع يشتغل ← رجّعته لمكانه")
    if not fx: return L, []
    bid = {id(x) for x in back}
    up = [x for x in L if id(x) not in bid and not (isinstance(x, dict) and x.get("down"))]
    for x in sorted(back, key=lambda x: x.get("pos", len(L))): up.insert(min(int(x.pop("pos", len(up))), len(up)), x)
    return up + [x for x in L if isinstance(x, dict) and x.get("down")], fx
def eye_put(sa, eye, out):   # health.py: العين ← ملف مشفّر (health.yml يرفعه artifact)
    k, kid = key_of(sa)
    if not k or not out: return False
    os.makedirs(out, exist_ok=True); open(os.path.join(out, "eye.enc"), "wb").write(seal(eye, k, kid)); return True

# ---------- 🌐 GitHub (بلا Firebase) ----------
def gh(path, accept="application/vnd.github+json"):
    hd = {**UA, "Accept": accept, "X-GitHub-Api-Version": "2022-11-28"}
    if os.environ.get("GH_TOKEN"): hd["Authorization"] = "Bearer " + os.environ["GH_TOKEN"]
    r = urllib.request.urlopen(urllib.request.Request(f"https://api.github.com/repos/{REPO}/{path}", headers=hd), timeout=25).read()
    return r if accept.endswith("raw") else json.loads(r or b"null")
def fetch(u, t=20): return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=t).read().decode("utf-8", "replace")
class _NoRedir(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k): return None

def sense_prev(k, kid):   # حالته السابقة (ذاكرته) من فرع brain — 404 = أول مرة؛ غيرها = ما نكتب هالمرة (حتى ما تنمسح ذاكرته بعطل لحظي)
    try: return unseal(gh("contents/s.enc?ref=brain", "application/vnd.github.raw"), k, kid), "ok"
    except urllib.error.HTTPError as e: return None, ("new" if e.code in (404, 422) else f"http {e.code}")   # الفرع بعده ما موجود = أول مرة
    except Exception as e: return None, type(e).__name__
def sense_eye(k, kid):    # آخر «عين» من health.yml
    try:
        A = [a for a in (gh("actions/artifacts?name=brain-eye&per_page=5").get("artifacts") or []) if not a.get("expired")]
        if not A: return None
        a = max(A, key=lambda x: x.get("created_at") or "")
        rq = urllib.request.Request(a["archive_download_url"], headers={**UA, "Accept": "application/vnd.github+json", "Authorization": "Bearer " + os.environ.get("GH_TOKEN", "")})
        try: data = urllib.request.build_opener(_NoRedir).open(rq, timeout=25).read()
        except urllib.error.HTTPError as e:
            if e.code not in (301, 302, 303, 307, 308): raise
            data = urllib.request.urlopen(urllib.request.Request(e.headers["Location"], headers=UA), timeout=40).read()   # التخزين ما يقبل التوكن
        return unseal(zipfile.ZipFile(io.BytesIO(data)).read("eye.enc"), k, kid)
    except Exception as e: print("🧠 eye:", type(e).__name__, str(e)[:100]); return None
def sense_deploy():
    try:
        R = gh("actions/workflows/pages.yml/runs?branch=main&per_page=10&exclude_pull_requests=true").get("workflow_runs") or []
        runs = [{"id": r["id"], "a": r.get("run_attempt") or 1, "st": r.get("status"), "c": r.get("conclusion"), "sha": r.get("head_sha") or "",
                 "at": ms_of(r.get("updated_at")), "by": (r.get("triggering_actor") or {}).get("login") or "",
                 "au": ((r.get("head_commit") or {}).get("author") or {}).get("name") or "", "msg": ((r.get("head_commit") or {}).get("message") or "").split("\n")[0][:90]} for r in R]
        head = (gh("commits/main") or {}).get("sha") or ""
    except Exception as e: print("🧠 deploy:", type(e).__name__, str(e)[:100]); return None
    ver = ""
    try: m = re.search(r"mucom50-v(\d+)", fetch(f"{SITE}sw.js?b={int(time.time())}")); ver = "v" + m.group(1) if m else ""
    except Exception: pass
    return {"runs": runs, "head": head, "ver": ver}
def sense_law():   # نتيجة فحص الدستور للنسخة المنشورة (pages.yml يكتبها __/constitution.json)
    try: return json.loads(fetch(f"{SITE}__/constitution.json?b={int(time.time())}"))
    except Exception as e: print("🧠 law:", type(e).__name__); return None

# ---------- مساعدات ----------
def ms_of(iso):
    try: return int(datetime.fromisoformat(str(iso).replace("Z", "+00:00")).timestamp() * 1000)
    except Exception: return 0
def ago(ms, now_ms):
    m = max(0, int((now_ms - (ms or 0)) / 60000))
    return "هسه" if m < 1 else f"قبل {m} دقيقة" if m < 60 else f"قبل {m // 60} ساعة" if m < 1440 else f"قبل {m // 1440} يوم"
def d_plus(s, n): return (datetime.strptime(s, "%Y-%m-%d") + timedelta(days=n)).strftime("%Y-%m-%d")
def d_diff(a, b): return (datetime.strptime(b, "%Y-%m-%d") - datetime.strptime(a, "%Y-%m-%d")).days
def dm(s): d = datetime.strptime(s, "%Y-%m-%d"); return f"{DAYS[d.weekday()]} {d.day}/{d.month}"
def etype(msg):   # نوع الخطأ بس (القائمة العامة ما بيها نص الخطأ — ممكن يحمل شي من كلام الطالب)
    s = str(msg or "")
    m = re.search(r"\b([A-Z][A-Za-z]*Error|DOMException)\b", s)
    return m.group(1) if m else "خلل الدخول" if s.startswith("login:") else "رفض السيرفر" if re.search(r"permission", s, re.I) else "خلل"
OWN = [(r"^js/(ai|aibrain|aiproviders|eli|lecai|aiq)\.js$", "🧠"), (r"^(js/decode\.js|decode\.css|tools/)", "📝"),
       (r"^(hx/|write/)|^js/(studio|zgame|zonecore|studymode|examhub|studylab|scope3d|scopeui|vault|info|lectures|qbank|qsnap|pathx|pxhall|spot|zisland|reader|"
        r"inklib|inkdb|inkgeo|inkpdf|write|evidence|trap|mistakes|focus|zcoach|zeve|zicons|zlab|mine|bench|papers|hub-para2[\w-]*|slides|seminars|games|ambient|soundscape|soundhq)\.js$", "📚")]
def owner(src):   # صاحب الملف حسب توزيع CLAUDE.md (الباقي 🏛️)
    s = re.sub(r":\d+(:\d+)?$", "", str(src or ""))
    return next((o for rx, o in OWN if re.search(rx, s)), "🏛️")
def owner_commit(au, msg):
    a, m = str(au or ""), str(msg or "")
    if re.search(r"\((AI|🧠)", a): return "🧠"
    if re.search(r"\((MACH|الدراسة|Study)", a): return "📚"
    if re.search(r"\((DECODE|المحتوى)", a): return "📝"
    if re.search(r"\(المنصة", a): return "🏛️"
    return "📝" if re.search(r"DECODE|البنك|بوستر", m) else "📚" if re.search(r"MACH|الزون|وضع الامتحان|دفتري|خانة", m) else "🧠" if re.search(r"aiprep|اسأل المنصة|🧒", m) else "🏛️"

# ---------- 🧠 التفكير: الحواس ← الحالة (بلا Firebase ولا GitHub — ينجرّب محلياً وبالتجربة) ----------
def think(prev, eye, dep, law, pub, exams, now, req=None):
    prev, E, pub = prev or {}, eye or {}, pub or {}
    now_ms, nb = int(now.timestamp() * 1000), now.astimezone(BG)
    today = nb.strftime("%Y-%m-%d")
    mem = json.loads(json.dumps(prev.get("mem") or {}))
    seen = {k: v for k, v in (mem.get("seen") or {}).items() if now_ms - v < 8 * 864e5}
    ev = [e for e in (prev.get("ev") or []) if isinstance(e, dict)]
    day = dict(prev.get("day") or {})
    if day.get("d") != today: day = {"d": today, "fix": 0, "need": 0}
    def event(p, k, t, key=None, at=None):   # k: fix (صلّحه وحده) · red (يحتاج حسن) · info
        if key:
            if key in seen: return False
            seen[key] = now_ms
        ev.insert(0, {"at": int(at or now_ms), "p": p, "k": k, "t": str(t)[:180]})
        if k in ("fix", "red"): day["fix" if k == "fix" else "need"] += 1
        return True
    todo = {t["id"]: dict(t) for t in (prev.get("todo") or []) if isinstance(t, dict) and t.get("id")}
    hit = set()
    def task(id_, to, t, why, score, **kw):
        x = todo.get(id_) or {"id": id_, "first": now_ms}
        x.update({"to": to, "t": str(t)[:160], "why": str(why)[:140], "score": int(score), "last": now_ms, **kw}); todo[id_] = x; hit.add(id_)
    P = {}

    # 🚦 النشر: آخر تشغيلات pages + إعادات العقل (brain.yml) + الأتمتة الثانية من العين
    D = dep or {}
    runs, head, ver = D.get("runs") or [], D.get("head") or "", D.get("ver") or E.get("ver") or ""
    for r in runs:
        if r.get("a", 1) >= 2 and r.get("by") == "github-actions[bot]" and r.get("st") == "completed":
            if r.get("c") == "success": event("deploy", "fix", f"🔁 فحص النشر تذبذب ← أعاده مرة وحدة وعبر، ونزلت النسخة ({r['sha'][:7]})", key=f"rerun:{r['id']}", at=r.get("at"))
            else:
                event("deploy", "red", f"🔁 أعاد فحص النشر مرة وحدة وفشل مرة ثانية — {r['sha'][:7]} ما نزلت", key=f"rerun:{r['id']}", at=r.get("at"))
                if r.get("sha") == head: task(f"deploy:{r['sha'][:7]}", owner_commit(r.get("au"), r.get("msg")), f"فحص النشر فشل مرتين على {r['sha'][:7]} «{r.get('msg', '')[:60]}»", "شغّل sitecheck.py محلياً وشوف سجل pages", 900)
    last = runs[0] if runs else None
    if not dep: P["deploy"] = ("watch", "حالة النشر ما وصلت من GitHub هالمرة")
    elif not last: P["deploy"] = ("ok", "ماكو نشر قريب")
    elif last.get("st") != "completed": P["deploy"] = ("watch", "ينشر هسه — الفحص شغّال")
    elif last.get("c") == "success": P["deploy"] = ("ok", f"آخر نسخة {ver or ''} نزلت {ago(last.get('at'), now_ms)}".replace("  ", " "))
    elif head and last.get("sha") != head: P["deploy"] = ("watch", "نسخة أحدث بالطريق")
    elif last.get("a", 1) < 2: P["deploy"] = ("watch", "الفحص فشل — العقل يعيده مرة وحدة")
    else: P["deploy"] = ("red", "الفحص فشل مرتين — آخر نسخة ما نزلت")
    C = [c for c in (E.get("checks") or []) if isinstance(c, dict)]
    site = [c for c in C if c.get("k") in ("site", "assetlinks") and not c.get("ok")]
    wfb = [c for c in C if str(c.get("k", "")).startswith("wf:") and c.get("k") != "wf:pages.yml" and not c.get("ok")]
    if site: P["deploy"] = ("red", site[0].get("msg", ""))
    elif wfb and P["deploy"][0] == "ok": P["deploy"] = ("watch", f"{len(wfb)} أتمتة متعطّلة — {wfb[0].get('msg', '')}")
    for c in wfb: task("wf:" + c["k"][3:], "🏛️", f"الأتمتة متعطّلة: {c.get('msg', '')}", "من فحص الصحة كل ساعة", 300)

    # 📱 أخطاء التلفونات + الإصلاحات والأحمر اللي سوّاه health (العين) — كل عين تنحسب مرة وحدة
    eat = E.get("at")
    if eat and eat != mem.get("eyeAt"):
        for b in E.get("bugs") or []:
            src = str(b.get("src") or "?")
            id_ = "bug:" + re.sub(r":\d+$", "", src) + ":" + hashlib.sha1(str(b.get("msg") or "").encode()).hexdigest()[:6]
            o = todo.get(id_) or {}
            u, n = int(o.get("u") or 0) + int(b.get("u") or 0), int(o.get("n") or 0) + int(b.get("n") or 0)
            task(id_, owner(src), f"🐞 {etype(b.get('msg'))} بـ {src}", f"{u} طالب · {n} مرة · {b.get('ver') or '?'}", u * 10 + n + (300 if b.get("after") else 0),
                 u=u, n=n, msg=str(b.get("msg") or "")[:160], src=src[:80])
        for x in E.get("red") or []: event(x.get("p") or "phones", "red", x.get("t") or "", key=x.get("k"), at=eat)
        for i, x in enumerate(E.get("fix") or []): event(x.get("p") or "ai", "fix", x.get("t") or "", key=f"fix:{eat}:{i}", at=eat)
        mem["eyeAt"] = eat
    bugs, old = E.get("bugs") or [], eat and now_ms - eat > 3 * 3600e3
    after = [b for b in bugs if b.get("after")]
    if not eye or old: P["phones"] = ("watch", "عين الصحة ما وصلت" + (" من " + ago(eat, now_ms) if old else " هالمرة"))
    elif after: P["phones"] = ("red", f"خلل بعد تحديث {after[0].get('ver') or ''} عند {after[0].get('u')} طالب ({after[0].get('src') or '?'})")
    elif bugs or E.get("quota"):
        P["phones"] = ("watch", " · ".join(filter(None, [f"{len(bugs)} خلل عند {sum(int(b.get('u') or 0) for b in bugs)} طالب بالساعة الأخيرة" if bugs else "",
                                                         f"{E['quota']} طالب واجهوا ضغط" if E.get("quota") else ""])))
    else: P["phones"] = ("ok", "ماكو أخطاء علينا بالساعة الأخيرة")

    # ✨ مفاتيح الذكاء الاصطناعي (فحص health كل ساعة؛ الواگف ينزل لآخر القائمة هناك)
    A = [a for a in (E.get("ai") or []) if isinstance(a, dict)]
    g = next((a for a in A if a.get("id") == "gemini"), None)
    dn = [a for a in A if a.get("id") != "gemini" and not a.get("ok")]
    if not eye or not A: P["ai"] = ("watch", "المفاتيح ما انفحصت هالساعة")
    elif g and not g.get("ok"):
        P["ai"] = ("red", f"مفتاح Gemini الأساسي واگف ({g.get('code')}) — بدّله من الإدارة ← الإعدادات")
        task("ai:gemini", "👤", "مفتاح Gemini الأساسي واگف", "بدّله من الإدارة ← الإعدادات ← المساعد الذكي", 800)
    elif dn:
        P["ai"] = ("watch", f"{len(dn)} من {len(A)} مزوّد واگف" + (" — نزّلته لآخر القائمة لحد ما يرجع" if all(a.get("down") for a in dn) else ""))
    else: P["ai"] = ("ok", f"{len(A)} مزوّد يشتغلون")
    for a in dn: task("ai:" + str(a.get("id")), "👤", f"مفتاح «{a.get('name')}» واگف ({a.get('code')})", "بدّله أو شيله من الإعدادات — هسه بآخر القائمة" if a.get("down") else "بدّله أو شيله من الإعدادات", 200)

    # ⏰ الامتحانات (data/exams.json + تعديلات المتحكم — نفس applyExo)
    gone = lambda e: (e.get("end") or e.get("start")) < today or ((e.get("end") or e.get("start")) == today and nb.hour >= 14)
    up = sorted([e for e in (exams or []) if e.get("start") and not gone(e)], key=lambda e: e["start"])
    ex_on = bool(((pub.get("auto") or {}).get("exam") or {}).get("on"))
    if not up: P["exams"] = ("ok", "ماكو امتحان جاي بالجدول")
    else:
        nx = up[0]; n = d_diff(today, nx["start"])
        msg = f"الجاي: {nx.get('title')} — {'هسه' if n <= 0 else 'باچر' if n == 1 else f'بعد {n} أيام'} ({dm(max(nx['start'], today))})"
        if n == 1 and not ex_on:
            P["exams"] = ("watch", msg + " · تذكير الامتحان مطفي")
            task("exam:remind", "👤", f"باچر {nx.get('title')} وتذكير الامتحانات مطفي", "شغّله من 🎛️ المتحكم ← الأتمتة", 400)
        else: P["exams"] = ("ok", msg)
    if (pub.get("autoRun") or {}).get("exam") == today: event("exams", "info", "⏰ «المتحكم» ذكّر الدفعة بامتحان باچر", key=f"exam:{today}")

    # 📥 الطلبات (عدّ الملخص اليومي بـ auto.py — بلا قراءات زايدة) + طابور المراجعة بالبنك (من العين)
    if req: mem["req"] = {"pending": int(req.get("pending") or 0), "tickets": int(req.get("tickets") or 0), "new": int(req.get("new") or 0), "at": now_ms}
    R, rq = mem.get("req") or {}, E.get("rq") or {}
    bits = [f"{R['pending']} حساب ينتظر موافقة" if R.get("pending") else "", f"{R['tickets']} طلب مفتوح" if R.get("tickets") else "",
            f"{rq['rp']} بلاغ بالبنك" if rq.get("rp") else "", f"{rq['nq']} سؤال جديد" if rq.get("nq") else ""]
    bits = [b for b in bits if b]
    P["req"] = ("watch", " · ".join(bits)) if bits else ("ok", "ماكو شي ينتظر" + (f" (آخر عدّ {ago(R.get('at'), now_ms)})" if R.get("at") else " — يتعدّ وقت الملخص اليومي"))
    if R.get("pending") or R.get("tickets"): task("req:open", "👤", " · ".join(bits[:2]), "الإدارة ← طلبات الانضمام / الطلبات", 120 + 10 * (R.get("pending", 0) + R.get("tickets", 0)))
    if rq.get("rp"): task("rq:reports", "👤", f"{rq['rp']} بلاغ بالبنك ينتظر مراجعة", "البنك ← «المراجعة»", 150)

    # 📊 الاستهلاك (Cloud Monitoring من العين — مو قراءات Firestore)
    U, lim = E.get("usage"), E.get("lim") or {"read": 50000, "write": 20000, "delete": 20000}
    if not U: P["usage"] = ("watch", "الاستهلاك ما انقرا هالساعة")
    else:
        pct = {k: (U.get(k) or 0) / lim[k] for k in lim if lim.get(k)}
        k = max(pct, key=pct.get); p = int(pct[k] * 100); nm = {"read": "القراءة", "write": "الكتابة", "delete": "الحذف"}.get(k, k)
        P["usage"] = ("red" if p >= 90 else "watch" if p >= 70 else "ok", f"{nm} اليوم {p}% ({U.get(k, 0):,} من {lim[k]:,})")
        if p >= 70: task(f"usage:{k}", "🏛️", f"استهلاك {nm} وصل {p}% يوم {today}", "دوّر أكثر خانة تقرا وخليها تقرا من نسخة التلفون (م10)", 100 + 5 * p)

    # 📜 الدستور: فحص النسخة المنشورة (حلقة المجسم) + مقترحات مواد بس (ما يعدّله — م19)
    Lw = law or {}
    fails = [a for a in (Lw.get("arts") or []) if a.get("k") == "auto" and a.get("ok") is False]
    for a in fails: task(f"law:{a.get('n')}", "🏛️", f"📜 م{a.get('n')} انكسرت بالنسخة المنشورة: {a.get('t')}", ((a.get("msg") or [""])[0])[:120], 950)
    if Lw.get("at") and Lw.get("at") != mem.get("lawAt"):
        mem["lawAt"] = Lw["at"]; event("law", "info", "📜 فحص الدستور للنسخة الجديدة: " + ("كل المواد 🤖 عبرت" if Lw.get("pass") else f"انكسرت {len(fails)}"), key="law:" + str(Lw["at"]))
    week = [e for e in ev if now_ms - e.get("at", 0) < KEEP]
    flaky = sum(1 for e in week if e.get("p") == "deploy" and e.get("k") == "fix")
    sug = [f"م21: رحلة تجربة تتذبذب مرتين بالأسبوع تنصلّح قبل أي ميزة جديدة (فحص النشر تذبذب {flaky} مرات هالأسبوع)"] if flaky >= 2 else []
    if sum(1 for e in week if e.get("k") == "red" and e.get("p") == "phones") >= 2:
        sug.append("م21: كل خلل وصل الطلاب بعد تحديث تنضاف خطوته لرحلة التجربة بنفس الـ commit اللي يصلّحه")
    for s in sug: task("sug:" + hashlib.sha1(s.encode()).hexdigest()[:6], "👤", "📜 مقترح مادة: " + s, "العقل ما يعدّل الدستور — القرار إلك", 260)
    arts = [a for a in (Lw.get("arts") or []) if a.get("k") == "auto"]
    lawst = {"at": ms_of(Lw.get("at")) or None, "ok": Lw.get("pass") if Lw else None, "n": len(arts), "fail": [f"م{a.get('n')}: {a.get('t')}" for a in fails][:6], "sug": sug}

    # الختام: البنود اللي انحلّت تنشال (إذا حاستها اشتغلت هالمرة)، والقديمة بعد 7 أيام
    sensed = {"deploy": bool(dep), "wf": bool(eye), "ai": bool(eye), "rq": bool(eye), "exam": True, "law": bool(law), "req": True, "sug": True}
    for id_ in list(todo):
        kind = id_.split(":")[0]
        if id_ not in hit and (sensed.get(kind) or now_ms - todo[id_].get("last", 0) > KEEP): todo.pop(id_)
    T = sorted(todo.values(), key=lambda t: -t.get("score", 0))[:40]
    parts = {p: {"lvl": P[p][0], "msg": P[p][1]} for p in PARTS}
    worst = max([RANK[x["lvl"]] for x in parts.values()] + ([2] if fails else [0]))
    ev = sorted(ev, key=lambda e: -e.get("at", 0))[:40]
    lastev = next((e for e in ev if e.get("k") in ("fix", "red")), ev[0] if ev else None)
    mem["seen"] = seen
    return {"v": 1, "at": now_ms, "mood": ["ok", "watch", "red"][worst], "parts": parts, "law": lawst, "ev": ev, "last": lastev,
            "day": day, "todo": T, "every": 30, "mem": mem}

def public(st):   # 👀 مشاهدة الطلاب: العقل يشتغل بس — أي جزء نبض ومتى، ووقت فحص الدستور. ولا نص ولا رقم ولا مستوى (م2، م3)
    return {"v": 1, "at": st["at"], "every": 30, "ev": [{"at": e["at"], "p": e["p"]} for e in (st.get("ev") or [])[:12] if e.get("p") in PARTS + ["law", "brain"]],
            "law": {"at": (st.get("law") or {}).get("at")}}
def todo_md(st, now):
    T = [t for t in st.get("todo") or [] if t.get("to") in ("🏛️", "📚", "📝", "🧠")]
    nb = now.astimezone(BG)
    out = ["# 🧠 قائمة التطوير — من «العقل»", "",
           f"آخر تحديث: {nb:%Y-%m-%d %H:%M} (بغداد) · يتحدّث كل نص ساعة · مرتّبة بالبيانات (الأعلى أول).",
           "كل محادثة تقرا قسمها قبل الشغل: `git fetch -q origin brain && git show FETCH_HEAD:todo.md`",
           "> بدون أسماء ولا درجات ولا نص أخطاء (المستودع عام). التفاصيل الكاملة بمجسم العقل عند حسن.", ""]
    for c in ("🏛️", "📚", "📝", "🧠"):
        L = [t for t in T if t["to"] == c]
        out.append(f"## {c} {CONV[c]} ({len(L)})")
        if not L: out.append("_ماكو شي — العقل ما شاف شي يخصكم._")
        for i, t in enumerate(L, 1):
            since = datetime.fromtimestamp(t.get("first", 0) / 1000, BG).strftime("%d/%m")
            out.append(f"{i}. {t['t']} — {t.get('why', '')} (من {since})")
        out.append("")
    return "\n".join(out)

README = """# 🧠 فرع «العقل» — ينكتب وحده كل نص ساعة (auto.yml)، commit واحد بلا تاريخ
- `s.enc` — حالة العقل مشفّرة (AES-256-GCM). يفكّها بس مجسم `/brain/` بتلفونات حسن وأحمد.
- `todo.md` — «قائمة التطوير» لكل محادثة (بلا أسماء ولا درجات ولا نص أخطاء).
- `p.json` — «مشاهدة الطلاب» بنفس الرابط: أوقات نبضات الأجزاء بس (بلا كلام ولا أرقام ولا ألوان حالة).
لا تعدّل هالفرع باليد — العقل يكتبه من جديد كل مرة. الشرح: `.github/scripts/brain.py` و`CLAUDE.md` (🧠 «العقل»).
"""

# ---------- التشغيل من auto.py ----------
class Brain:
    def __init__(self, sa, now):
        self.now = now
        self.k, self.kid = key_of(sa)
        if not self.k: raise RuntimeError("ماكو مفتاح (FIREBASE_SA)")
        self.prev, st = sense_prev(self.k, self.kid)
        if st not in ("ok", "new"): raise RuntimeError(f"ذاكرته ما انقرت ({st}) — ما يكتب هالمرة")
        if st == "ok" and self.prev is None: print("🧠 المفتاح تبدّل (حساب الخدمة؟) — ذاكرة جديدة ورابط جديد")
        self.eye, self.dep, self.law = sense_eye(self.k, self.kid), sense_deploy(), sense_law()
    def today(self):   # (صلّح وحده، احتاجك) اليوم — للملخص اليومي
        d = (self.prev or {}).get("day") or {}
        return (int(d.get("fix", 0)), int(d.get("need", 0))) if d.get("d") == self.now.astimezone(BG).strftime("%Y-%m-%d") else (0, 0)
    def finish(self, pub, exams, req=None, db=None, messaging=None, out=None):
        st = think(self.prev, self.eye, self.dep, self.law, pub, exams, self.now, req)
        st["kid"] = self.kid; mem = st["mem"]
        ask = int((pub or {}).get("brainAsk") or 0)
        again = ask > int(mem.get("linkAt") or 0)
        # 🔑 المفتاح بحساب حسن وأحمد نفسه (users/{uid}.brainKey): المنصة تنقله لتلفوناتهم وحدها (app.js) — ما يعتمد على دوسة الإشعار
        if db is not None and (mem.get("prof") != self.kid or again) and put_keys(db, kstr(self.k)): mem["prof"] = self.kid
        if db is not None and (mem.get("link") != self.kid or again):   # 🔔 إشعار «العقل جاهز»: أول مرة، أو المفتاح تبدّل، أو انطلب من الإدارة
            if send_link(db, messaging, link_of(self.k)):
                mem.update(link=self.kid, linkAt=int(time.time() * 1000))
                st["ev"].insert(0, {"at": st["at"], "p": "brain", "k": "info", "t": "🔑 دزّ رابط المجسم لتلفونات حسن وأحمد"})
        out = out or os.environ.get("BRAIN_OUT")
        if not out: return st
        os.makedirs(out, exist_ok=True)
        open(os.path.join(out, "s.enc"), "wb").write(seal(st, self.k, self.kid))
        open(os.path.join(out, "todo.md"), "w", encoding="utf-8").write(todo_md(st, self.now))
        open(os.path.join(out, "p.json"), "w", encoding="utf-8").write(json.dumps(public(st), separators=(",", ":")))
        open(os.path.join(out, "README.md"), "w", encoding="utf-8").write(README)
        if os.environ.get("GITHUB_OUTPUT"): open(os.environ["GITHUB_OUTPUT"], "a").write("brain=1\n")
        P = st["parts"]
        print(f"🧠 {st['mood']} · " + " ".join(f"{p}:{P[p]['lvl']}" for p in PARTS) + f" · قائمة {len(st['todo'])} · اليوم صلّح {st['day']['fix']} واحتاج {st['day']['need']}")
        return st

def put_keys(db, k):   # للحسابين بس (ops/pushTest) — بلا أسماء بالسجل
    try:
        uids = (db.document("ops/pushTest").get().to_dict() or {}).get("uids") or {}
        for uid in uids.values(): db.document(f"users/{uid}").set({"brainKey": k}, merge=True)
        print("🔑 المفتاح بحسابات:", " · ".join(sorted(uids)) or "ماكو"); return bool(uids)
    except Exception as e: print("🔑 الحسابات:", type(e).__name__); return False
def send_link(db, messaging, url):   # للحسابين بس (ops/pushTest) — الرابط ما ينطبع
    try:
        import push_test
        r = push_test.send_test(db, messaging, "🧠 العقل جاهز", "افتح هالإشعار مرة وحدة: مفتاح مجسم العقل ينحفظ بتلفونك (إلك ولأحمد بس).", tag="brain-link", link=url, ttl=86400)
        print("🔑 رابط المجسم:", push_test.report(r)); return any(v[1] for v in r.values())
    except Exception as e: print("🔑 الرابط ما انرسل:", type(e).__name__); return False

# ---------- 🧪 حواس مخترعة (التجربة ومحلياً) ----------
def demo(now):
    now_ms, today = int(now.timestamp() * 1000), now.astimezone(BG).strftime("%Y-%m-%d")
    eye = {"v": 1, "at": now_ms - 20 * 60e3, "ver": "v900", "usage": {"read": 31200, "write": 2100, "delete": 40}, "lim": {"read": 50000, "write": 20000, "delete": 20000},
           "checks": [{"k": "wf:backup.yml", "ok": False, "msg": "Trial backup: آخر نجاح قبل 30 ساعة"}, {"k": "site", "ok": True, "msg": "الموقع يفتح"}],
           "bugs": [{"msg": "TypeError: Trial x is undefined", "src": "js/qbank.js:12", "tab": "qbank", "ver": "v900", "u": 3, "n": 5, "after": True},
                    {"msg": "Trial ReferenceError", "src": "js/app.js:40", "tab": "feed", "ver": "v899", "u": 1, "n": 1}],
           "ai": [{"id": "gemini", "name": "Gemini", "ok": True, "code": 200}, {"id": "x0", "name": "Trial Groq", "ok": False, "code": 403, "down": True}],
           "fix": [{"p": "ai", "t": "🔑 «Trial Groq» مفتاحه واگف (403) ← نزّلته لآخر القائمة لحد ما يرجع"}],
           "red": [{"p": "phones", "k": "bug:v900:trial", "t": "🐞 خلل بعد تحديث v900 عند 3 طالب (js/qbank.js:12)"}], "rq": {"rp": 2, "nq": 1}}
    dep = {"head": "b" * 40, "ver": "v900", "runs": [{"id": 2, "a": 2, "st": "completed", "c": "success", "sha": "b" * 40, "at": now_ms - 50 * 60e3, "by": "github-actions[bot]", "au": "Claude (MACH)", "msg": "Trial commit"},
                                                    {"id": 1, "a": 1, "st": "completed", "c": "success", "sha": "a" * 40, "at": now_ms - 26 * 3600e3, "by": "x", "au": "Claude", "msg": "Trial old"}]}
    law = {"v": 1, "at": datetime.fromtimestamp(now_ms / 1000 - 3000, timezone.utc).isoformat(timespec="seconds"), "pass": True,
           "arts": [{"n": n, "k": "auto", "t": f"Trial مادة {n}", "ok": True} for n in (1, 2, 4, 5, 7, 8, 9, 11, 15, 18, 20, 21, 25)]}
    pub = {"auto": {"exam": {"on": False, "h": 20}}}
    exams = [{"title": "Trial Exam", "start": d_plus(today, 1), "end": d_plus(today, 1)}]
    return eye, dep, law, pub, exams, {"pending": 1, "tickets": 2, "new": 0}

if __name__ == "__main__":
    a = sys.argv[1:]
    if "--dry" in a:
        now = datetime.now(timezone.utc); eye, dep, law, pub, exams, req = demo(now)
        st = think(None, eye, dep, law, pub, exams, now, req)
        st2 = think(st, eye, dep, law, pub, exams, now + timedelta(minutes=30), None)   # نفس العين مرة ثانية: ما تنحسب مرتين
        assert st2["day"]["fix"] == st["day"]["fix"] and st2["day"]["need"] == st["day"]["need"], "العين انحسبت مرتين"
        print(json.dumps({k: v for k, v in st.items() if k != "mem"}, ensure_ascii=False, indent=1)[:4000]); print(todo_md(st, now))
        if "--out" in a:
            o = a[a.index("--out") + 1]; os.makedirs(o, exist_ok=True); k = os.urandom(32); kid = hashlib.sha256(k).hexdigest()[:8]
            open(os.path.join(o, "s.enc"), "wb").write(seal(st, k, kid)); open(os.path.join(o, "k.txt"), "w").write(base64.urlsafe_b64encode(k).decode().rstrip("="))
            assert unseal(open(os.path.join(o, "s.enc"), "rb").read(), k, kid)["mood"] == st["mood"]; print("sealed →", o)
