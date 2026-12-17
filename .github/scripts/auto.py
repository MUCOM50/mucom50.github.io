#!/usr/bin/env python3
# 🎛️ أتمتة «المتحكم» — حسن يشغّلها من المنصة (الإدارة ← 🤖 مساعد الإدارة ← 🎛️ المتحكم)، وما تحتاج المنصة مفتوحة.
#   auto.yml يشغّلها كل نص ساعة. كل مرة تقرا config/public بس (قراءة وحدة)، وتشوف:
#   1) ⏰ الأوامر المجدولة (jobs) اللي وكتها إجه ← تغيّر المفاتيح (emg / ctl.off / ctl.note)
#   2) ⏰ تذكير الامتحانات (auto.exam): مساء اليوم اللي قبل الامتحان ← إشعار t_all (ومواعيد الكروبات الخاصة ← t_<الكروب>)
#   3) 📋 ملخص حسن اليومي (auto.sum): عدّادات count بدون ما تنقرا الوثائق ← إشعار t_ops
#   ما تطبع أسماء ولا أرقام حسابات بالسجل (المستودع عام). الكتابة بس إذا صار شي، وبـ transaction.
#   🧠 «العقل» (brain.py) يشتغل وياها بنفس القراءة (م10): يشوف النشر والعين والامتحانات ← حالته لفرع brain (BRAIN_OUT ← job brain بـ auto.yml)
#   جدول الامتحانات = data/exams.json + تعديلات المتحكم (config/public.exo) — نفس applyExo بـ js/timetable.js.
#   تجربة محلية بدون Firebase:  python3 .github/scripts/auto.py --dry pub.json [--now 2026-12-20T20:10]
import json, os, sys
from datetime import datetime, timezone, timedelta

BG = timezone(timedelta(hours=3))   # بغداد: +3 طول السنة
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SITE = "https://mucom50.github.io/"
EMG = ["reg", "ai", "up", "league", "council", "gemma"]   # مفاتيح الطوارئ (true = موقوفة)
OFF = ["fun", "xmas", "santa", "fw"]                        # بطاقات الرئيسية (ctl.off)
NAME = {"reg": "📝 التسجيل الجديد", "ai": "✨ الذكاء الاصطناعي للطلاب", "up": "📤 رفع الطلاب", "league": "🏆 الدوري والجزيرة",
        "council": "🧑‍⚕️ مراجعة النماذج", "gemma": "🧠 Gemma", "fun": "☕ استراحة قصيرة", "xmas": "🎄 بطاقة الأعياد",
        "santa": "🎅 Secret Santa", "fw": "🎆 ألعاب رأس السنة", "note": "📌 شريط التنبيه"}
DEF_H = {"exam": 20, "sum": 21}
WINDOW = 3   # ساعات بعد الوقت المختار (إذا GitHub تأخر) — بعدها ما نرسل حتى ما يوصل إشعار بنص الليل
DAYS = ["الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"]   # datetime.weekday()

# ---------- الأيام ----------
def ok_day(s):
    try: datetime.strptime(str(s or ""), "%Y-%m-%d"); return True
    except ValueError: return False
def d_plus(s, n): return (datetime.strptime(s, "%Y-%m-%d") + timedelta(days=n)).strftime("%Y-%m-%d")
def d_diff(a, b): return (datetime.strptime(b, "%Y-%m-%d") - datetime.strptime(a, "%Y-%m-%d")).days
def dm(s): d = datetime.strptime(s, "%Y-%m-%d"); return f"{DAYS[d.weekday()]} {d.day}/{d.month}"

# ---------- الجدول ويا تعديلات المتحكم (نسخة من applyExo بـ js/timetable.js) ----------
def ex_key(e): return f"{e.get('title')}~{e.get('start')}"
def apply_exo(exams, exo):
    L = [dict(e, k=ex_key(e)) for e in exams]
    for o in exo or []:
        if not isinstance(o, dict): continue
        op = o.get("op")
        if op == "add":
            if o.get("title") and ok_day(o.get("start")):
                st = o["start"]; en = o.get("end") if ok_day(o.get("end")) and o["end"] >= st else st
                L.append({"title": str(o["title"])[:80], "start": st, "end": en, "all": True, "k": str(o.get("k") or ""), "ctl": "add"})
            continue
        e = next((x for x in L if x["k"] == o.get("k")), None)
        if not e: continue
        if op == "off": e["off"] = 1; continue
        if op != "mod": continue
        if ok_day(o.get("start")) and o["start"] != e["start"]:
            n = d_diff(e["start"], o["start"])
            if isinstance(e.get("ovr"), dict):
                e["ovr"] = {g: (dict(v, date=d_plus(v["date"], n)) if isinstance(v, dict) and ok_day(v.get("date")) else v) for g, v in e["ovr"].items()}
            e["end"] = o["end"] if ok_day(o.get("end")) and o["end"] >= o["start"] else d_plus(e["end"], n)
            e["start"] = o["start"]; e["ctl"] = "mod"
        elif ok_day(o.get("end")) and o["end"] >= e["start"] and o["end"] != e["end"]:
            e["end"] = o["end"]; e["ctl"] = "mod"
        if o.get("title"): e["title"] = str(o["title"])[:80]
    return [e for e in L if not e.get("off")]

# ---------- الإعدادات ----------
def auto_of(pub, k):
    a = (pub.get("auto") or {}).get(k) or {}
    h = a.get("h")
    return {"on": bool(a.get("on")), "h": h if isinstance(h, int) and 0 <= h < 24 else DEF_H[k]}
def in_window(now, h): return h <= now.hour < h + WINDOW

# ---------- ⏰ تذكير الامتحانات: إشعار وحد للدفعة + كروبات موعدها الخاص باچر ----------
def exam_msgs(exams, today):
    tm = d_plus(today, 1); out = []
    first = [e for e in exams if e.get("start") == tm]
    if first:
        def line(e):
            if e.get("end", tm) != tm: return f"{e['title']} — يبدي باچر ولحد {dm(e['end'])}، كل كروب بيومه (شوف «دراستي»)"
            return f"{e['title']} — كل الدفعة{(' · ' + e['ts']) if e.get('ts') else ''}" if e.get("all") else f"{e['title']} — شوف موعد كروبك بـ«دراستي»"
        title = f"⏰ باچر امتحان {first[0]['title']}" if len(first) == 1 else f"⏰ باچر عدكم {len(first)} امتحانات"
        body = " · ".join(line(e) for e in first)[:220] + " — موفقين 🤍"
        out.append(("t_all", title, body, "exam-" + tm))
    # كروب موعده الخاص باچر (توزيع الفرع أو موعد معدّل ovr — حتى لو برّا أيام الامتحان) — اللي يبدي باچر غطّاه الإشعار العام
    for e in exams:
        if e.get("start") == tm: continue
        for g, v in sorted((e.get("ovr") or {}).items()):
            if isinstance(v, dict) and v.get("date") == tm:
                out.append((f"t_{g}", f"⏰ باچر موعد كروبك {g}", f"{e['title']} — موفقين 🤍", f"exam-{tm}-{g}"))
    return out

# ---------- ⏰ الأوامر المجدولة ----------
def due_jobs(pub, now_ms):
    done = set(((pub.get("autoRun") or {}).get("done")) or [])
    J = [j for j in (pub.get("jobs") or []) if isinstance(j, dict) and j.get("id") and j.get("k") in EMG + OFF + ["note"]]
    return sorted([j for j in J if j["id"] not in done and float(j.get("at") or 0) <= now_ms], key=lambda j: j.get("at") or 0)
def job_patch(cur, apply, now_ms):
    emg = dict(cur.get("emg") or {}); ctl = cur.get("ctl") or {}
    off = [x for x in (ctl.get("off") or []) if isinstance(x, str)]; note = ctl.get("note")
    for j in apply:
        k, on = j["k"], bool(j.get("on"))
        if k in EMG: emg[k] = not on
        elif k in OFF: off = [x for x in off if x != k] if on else sorted(set(off + [k]))
        elif k == "note": note = {"t": str(j.get("t"))[:200], "d": j["d"], "at": int(now_ms)} if on and j.get("t") and ok_day(j.get("d")) else None
    patch = {}
    if any(j["k"] in EMG for j in apply): patch["emg"] = emg
    if any(j["k"] in OFF or j["k"] == "note" for j in apply): patch["ctl"] = {"note": note, "off": off}   # ctl كامل دايماً (الدمج ما يمسح)
    return patch
def job_txt(j):
    if j["k"] == "note": return "📌 شريط تنبيه" if j.get("on") and j.get("t") else "📌 شيل شريط التنبيه"
    return f"{NAME.get(j['k'], j['k'])}: {'يشتغل' if j.get('on') else 'يتطفّى'}"

# ---------- الخطة (بدون Firebase — تنجرّب محلياً) ----------
def plan(pub, now, exams):
    today, now_ms = now.strftime("%Y-%m-%d"), now.timestamp() * 1000
    run = pub.get("autoRun") or {}
    P = {"today": today, "now_ms": now_ms, "jobs": due_jobs(pub, now_ms), "exam": [], "sum": False}
    ex = auto_of(pub, "exam")
    if ex["on"] and in_window(now, ex["h"]) and run.get("exam") != today:
        P["exam"] = exam_msgs(apply_exo(exams, pub.get("exo")), today)
    sm = auto_of(pub, "sum")
    if sm["on"] and in_window(now, sm["h"]) and run.get("sum") != today: P["sum"] = True
    P["any"] = bool(P["jobs"] or P["exam"] or P["sum"])
    return P
def sum_text(c, b=None):   # b = (صلّح وحده، احتاجك) من «العقل» اليوم
    tail = f"\n🧠 العقل اليوم: صلّح وحده {b[0]} · احتاجك {b[1]}" if b else ""
    if not any(c.values()): return "📋 كلشي هادي", "ماكو حسابات تنتظر موافقة ولا طلبات مفتوحة." + tail
    parts = []
    if c["pending"]: parts.append(f"{c['pending']} حساب ينتظر موافقة")
    if c["tickets"]: parts.append(f"{c['tickets']} طلب مفتوح")
    if c["new"]: parts.append(f"{c['new']} تسجيل جديد (24 ساعة)")
    return "📋 ملخص اليوم", (" · ".join(parts) or "ماكو جديد") + tail

def stamp(now): return now.strftime("%d/%m %H:%M")

# ---------- 🧠 «العقل»: حواس GitHub بس (بلا Firebase) — أي عطل بيه ما يوكّف المتحكم ----------
def brain_open(now):
    try:
        import brain
        return brain.Brain(json.loads(os.environ["SA"]), now)
    except Exception as e: print("🧠 العقل:", type(e).__name__, str(e)[:160]); return None
def brain_close(BR, pub, exams, req, db, messaging):
    if not BR: return
    try: BR.finish(pub, apply_exo(exams, pub.get("exo")), req, db, messaging)
    except Exception as e: print("🧠 العقل:", type(e).__name__, str(e)[:160])

def main():
    args = sys.argv[1:]
    exams = json.load(open(os.path.join(ROOT, "data", "exams.json"), encoding="utf-8")).get("exams", [])
    if "--dry" in args:   # 🧪 محلي: ملف config/public مخترع ← الخطة والرسائل
        pub = json.load(open(args[args.index("--dry") + 1], encoding="utf-8"))
        now = datetime.fromisoformat(args[args.index("--now") + 1]).replace(tzinfo=BG) if "--now" in args else datetime.now(BG)
        P = plan(pub, now, exams)
        print(json.dumps({"jobs": [job_txt(j) for j in P["jobs"]], "patch": job_patch(pub, P["jobs"], P["now_ms"]) if P["jobs"] else {},
                          "exam": P["exam"], "sum": P["sum"]}, ensure_ascii=False, indent=1))
        return
    if not os.environ.get("SA"): print("FIREBASE_SA missing"); return
    import firebase_admin
    from firebase_admin import credentials, firestore, messaging
    from google.cloud.firestore_v1.base_query import FieldFilter
    firebase_admin.initialize_app(credentials.Certificate(json.loads(os.environ["SA"])))
    db = firestore.client(); ref = db.document("config/public")
    pub = ref.get().to_dict() or {}   # القراءة الوحيدة بأغلب المرات
    now = datetime.now(BG); P = plan(pub, now, exams)
    BR = brain_open(now)   # 🧠 بنفس القراءة (م10)
    if not P["any"]: print("nothing due", stamp(now)); brain_close(BR, pub, exams, None, db, messaging); return

    def push(topic, title, body, tag, ttl):
        messaging.send(messaging.Message(topic=topic, webpush=messaging.WebpushConfig(headers={"Urgency": "normal", "TTL": str(ttl)},
            notification=messaging.WebpushNotification(title=title, body=body, icon=SITE + "icons/icon-192.png", badge=SITE + "icons/badge-96.png",
                                                       tag=tag, direction="rtl", language="ar"),
            fcm_options=messaging.WebpushFCMOptions(link=SITE))))
    marks, log, c = {}, [], None
    sent = 0
    for topic, title, body, tag in P["exam"]:
        try: push(topic, title, body, tag, 43200); sent += 1; print("exam →", topic, title)
        except Exception as e: print("exam push failed", topic, type(e).__name__)
    if sent: marks["exam"] = P["today"]; log.append(f"{stamp(now)} · ⏰ تذكير امتحان ({sent} إشعار)")
    if P["sum"]:
        def count(q):
            try: return int(q.count().get()[0][0].value)
            except Exception as e: print("count failed", type(e).__name__); return 0
        users, since = db.collection("users"), datetime.now(timezone.utc) - timedelta(hours=24)
        c = {"pending": count(users.where(filter=FieldFilter("status", "==", "pending"))),
             "tickets": count(db.collection("tickets").where(filter=FieldFilter("status", "in", ["open", "progress"]))),
             "new": count(users.where(filter=FieldFilter("createdAt", ">=", since)))}
        t, b = sum_text(c, BR.today() if BR else None)
        try: push("t_ops", t, b, "sum-" + P["today"], 21600); marks["sum"] = P["today"]; log.append(f"{stamp(now)} · 📋 ملخص اليوم انرسل"); print("sum sent")
        except Exception as e: print("sum push failed", type(e).__name__)
    due = {j["id"] for j in P["jobs"]}
    if not due and not marks: brain_close(BR, pub, exams, c, db, messaging); return

    @firestore.transactional
    def commit(tr):
        cur = ref.get(transaction=tr).to_dict() or {}
        run = dict(cur.get("autoRun") or {}); done = list(run.get("done") or [])
        J = [j for j in (cur.get("jobs") or []) if isinstance(j, dict)]
        apply = sorted([j for j in J if j.get("id") in due and j.get("id") not in done], key=lambda j: j.get("at") or 0)
        patch = job_patch(cur, apply, P["now_ms"]) if apply else {}
        done += [j["id"] for j in apply]
        rest = [j for j in J if j.get("id") not in done]
        if len(rest) != len(J): patch["jobs"] = rest
        run.update(marks); run["done"] = done[-40:]; run["at"] = int(P["now_ms"])
        run["log"] = (list(run.get("log") or []) + log + [f"{stamp(now)} · ⏰ {job_txt(j)}" for j in apply])[-12:]
        patch["autoRun"] = run
        tr.set(ref, patch, merge=True)
        return [job_txt(j) for j in apply]
    done = commit(db.transaction())
    for x in done: print("job:", x)
    brain_close(BR, pub, exams, c, db, messaging)

if __name__ == "__main__":
    main()
