# 🔔 حارس الطلبات الفوري (ops-watch.yml) — شوف رأس الـ workflow
# listener على الوثائق الجديدة بس: الطلبات، التسجيل الجديد، تبليغات بنك الأسئلة ← إشعار t_ops على تلفون الممثل
# الخصوصية: ما نطبع ولا نرسل اسم أي طالب؛ الإشعار بيه النوع والكروب بس (والطلب: موضوعه مثل push.yml)
import json, os, threading, time
from datetime import datetime, timezone, timedelta
import firebase_admin
from firebase_admin import credentials, firestore, messaging

firebase_admin.initialize_app(credentials.Certificate(json.loads(os.environ["SA"])))
db = firestore.client()
SITE = "https://mucom50.github.io/"
T0 = time.time()
END = T0 + int(os.environ.get("RUN_MIN", "340")) * 60
NOW = datetime.now(timezone.utc)
STATE = db.document("config/opsWatch")                          # آخر وقت نبّهنا عليه لكل نوع (قراءة وحدة بالبداية)
st = STATE.get().to_dict() or {}
FLOOR = NOW - timedelta(hours=2)                                 # متوقف من زمان؟ ما نرسل سيل قديم
TT = {"question": "❓ سؤال", "grade": "📊 درجات", "complaint": "⚠️ شكوى", "suggestion": "💡 اقتراح", "other": "📝 أخرى"}
lock = threading.Lock()
sent, seen_at, counts = set(), dict(st), {"tk": 0, "reg": 0, "q": 0}
win = {"t": time.time(), "n": 0, "skipped": 0}
pending_reg = {}                                                 # uid ← (وقت الوصول، البيانات): ننطر 90 ثانية لأن الكود التلقائي ممكن يقبله وحده


def since(kind):
    v = st.get(kind)
    return max(v, FLOOR) if isinstance(v, datetime) else NOW - timedelta(minutes=20)


def send(kind, tag, title, body, at):
    with lock:
        if tag in sent: return
        sent.add(tag)
        if time.time() - win["t"] > 600: win.update(t=time.time(), n=0)
        win["n"] += 1
        if win["n"] > 15:                                        # سيل؟ نوقف الإشعارات الفردية ونرسل خلاصة وحدة بعدين
            win["skipped"] += 1; return
    try:
        messaging.send(messaging.Message(topic="t_ops", webpush=messaging.WebpushConfig(headers={"Urgency": "high", "TTL": "86400"},
            notification=messaging.WebpushNotification(title=title, body=body, icon=SITE + "icons/icon-192.png",
                badge=SITE + "icons/badge-96.png", tag=tag, direction="rtl", language="ar"),
            fcm_options=messaging.WebpushFCMOptions(link=SITE))))
        counts[kind] += 1; print("sent", kind)
    except Exception as e:
        print("send failed", kind, type(e).__name__)
    if isinstance(at, datetime):
        with lock:
            if not isinstance(seen_at.get(kind), datetime) or at > seen_at[kind]:
                seen_at[kind] = at
                try:
                    STATE.set({kind: at}, merge=True)
                    if kind == "tk":                             # push.yml (الاحتياط) يعرف إنه انبلّغ وما يكرره
                        db.document("config/waState").set({"last": at}, merge=True)
                except Exception as e: print("state write failed", type(e).__name__)


def on_tickets(snap, changes, rt):
    for c in changes:
        if c.type.name != "ADDED": continue
        d = c.document.to_dict() or {}
        send("tk", "tk-" + c.document.id, f"🔔 طلب جديد · {TT.get(d.get('type'), '📝 طلب')}",
             f"كروب {d.get('subgroup', '')}{' · مجهول' if d.get('anonymous') else ''} · «{(d.get('subject') or '')[:90]}»", d.get("createdAt"))


def on_users(snap, changes, rt):
    for c in changes:
        d = c.document.to_dict() or {}
        with lock:
            if d.get("status") == "pending" and d.get("role", "student") == "student":
                pending_reg.setdefault(c.document.id, [time.time(), d])[1] = d
            else:
                pending_reg.pop(c.document.id, None)


def on_questions(snap, changes, rt):
    for c in changes:
        if c.type.name != "ADDED": continue
        d = c.document.to_dict() or {}
        if d.get("status") != "pending": continue
        if d.get("kind") == "report":
            send("q", "q-" + c.document.id, "🚩 تبليغ عن سؤال غلط", "طالب بلّغ عن سؤال بالبنك أو بشرح الذكاء — ينتظر مراجعتك", d.get("createdAt"))
        else:
            send("q", "q-" + c.document.id, "❓ سؤال جديد ينتظر المراجعة", "طالب أضاف سؤال للبنك — ينتظر موافقتك", d.get("createdAt"))


SPECS = [("tickets", "tk", on_tickets), ("users", "reg", on_users), ("questions", "q", on_questions)]
watches = {}


def start(name, kind, cb):
    q = db.collection(name).where(filter=firestore.FieldFilter("createdAt", ">", since(kind)))
    watches[name] = q.on_snapshot(cb)


for s in SPECS: start(*s)
print("watching", ", ".join(n for n, _, _ in SPECS))
last_beat = time.time()
while time.time() < END:
    time.sleep(15)
    with lock:
        due = [(u, v) for u, v in pending_reg.items() if time.time() - v[0] > 90]
        for u, _ in due: pending_reg.pop(u, None)
    for u, (_, d) in due:
        send("reg", "reg-" + u, "👤 تسجيل جديد ينتظر موافقتك", f"كروب {d.get('subgroup', '') or '—'} · افتح المنصة ← الطلاب", d.get("createdAt"))
    with lock:
        if win["skipped"] and time.time() - win["t"] > 600:
            n = win["skipped"]; win.update(skipped=0, t=time.time(), n=0)
        else: n = 0
    if n:
        try:
            messaging.send(messaging.Message(topic="t_ops", webpush=messaging.WebpushConfig(headers={"Urgency": "high", "TTL": "86400"},
                notification=messaging.WebpushNotification(title=f"🔔 وصلت {n} طلبات ثانية", body="افتح المنصة وشوفها", tag="ops-more",
                    icon=SITE + "icons/icon-192.png", direction="rtl", language="ar"), fcm_options=messaging.WebpushFCMOptions(link=SITE))))
        except Exception as e: print("summary failed", type(e).__name__)
    for name, kind, cb in SPECS:                                # listener وقف؟ نرجّعه (يكمل من آخر وقت نبّهنا عليه)
        w = watches.get(name)
        if w is None or getattr(w, "_closed", False) or not getattr(w, "is_active", True):
            print("restart", name)
            try: w and w.unsubscribe()
            except Exception: pass
            try: start(name, kind, cb)
            except Exception as e: print("restart failed", name, type(e).__name__)
    if time.time() - last_beat > 3600:
        print("alive", json.dumps(counts)); last_beat = time.time()
for w in watches.values():
    try: w.unsubscribe()
    except Exception: pass
print("done", json.dumps(counts))
