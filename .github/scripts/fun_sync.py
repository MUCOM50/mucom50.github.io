# 🔄 لاعبين ألعاب رأس السنة (Realtime Database — ما تصرف من حصة Firestore): staff = الكادر، mem = طلاب الدفعة المقبولين
#   القائمة من Firestore: كل مرة 3 عدّات بس (قراءة وحدة لكل 1000)، والقائمة كلها بس إذا العدد تغيّر أو فات أسبوع.
#   + أول مرة: إعدادات 🎆 ليلة رأس السنة. (🧱 لوحة الدفعة انشالت من المنصة بطلب حسن 2026-12-11 — ما نلمس pix بعد.)
#   السجل العام أرقام بس (ولا اسم ولا معرّف).
import os, json
from datetime import datetime, timezone


def target_year(now):
    return now.year if now.month == 1 else now.year + 1


def midnight_ms(y):                      # 12 بالليل ببغداد (UTC+3) ليلة رأس السنة
    return int(datetime(y, 1, 1, tzinfo=timezone.utc).timestamp() * 1000) - 3 * 3600 * 1000


def ms_of(v):
    if v is None: return 0
    if isinstance(v, (int, float)): return int(v)
    if hasattr(v, "timestamp"): return int(v.timestamp() * 1000)
    return 0


def main(fs, rt, now, force=False, log=print):
    """fs: {"count": fn(field, op, val) -> int, "ids": fn(filters) -> set, "doc": fn(path) -> dict|None}
       rt: {"get": fn(path), "patch": fn(path, data), "put": fn(path, data)}"""
    ms = int(now.timestamp() * 1000)
    st = rt["get"]("sync") or {}
    # 1) اللاعبين والكادر
    ap = fs["count"]([("status", "==", "approved")])
    sn = fs["count"]([("role", "in", ["admin", "assistant"]), ("status", "==", "approved")])
    rj = fs["count"]([("status", "==", "rejected")])            # قبول + رفض بنفس الوقت: العدد الأول يبقى نفسه، بس هذا يتغيّر
    if force or ap != st.get("ap") or sn != st.get("st") or rj != st.get("rj") or ms - int(st.get("full") or 0) > 7 * 864e5:
        mem = fs["ids"]([("status", "==", "approved")])
        staff = fs["ids"]([("role", "in", ["admin", "assistant"]), ("status", "==", "approved")])
        om, os_ = set((rt["get"]("mem") or {}).keys()), set((rt["get"]("staff") or {}).keys())
        patch = {}
        for u in mem - om: patch[f"mem/{u}"] = True
        for u in om - mem: patch[f"mem/{u}"] = None
        for u in staff - os_: patch[f"staff/{u}"] = True
        for u in os_ - staff: patch[f"staff/{u}"] = None
        if patch: rt["patch"]("", patch)
        log(f"اللاعبين: {len(mem)} · الكادر: {len(staff)} · تغيّر {len(patch)}")
        st.update(ap=ap, st=sn, rj=rj, full=ms)
    else:
        log(f"اللاعبين ما تغيّروا ({ap})")
    # 2) 🎆 ليلة رأس السنة (أول مرة) — من Firestore إذا الكادر غيّر الوقت، وإلا 11:30 ← 12:30
    Y = target_year(now)
    if rt["get"](f"fw/{Y}/cfg") is None:
        old = fs["doc"](f"fw/{Y}") or {}
        mid = midnight_ms(Y)
        cfg = {"on": bool(old.get("on", True)), "start": ms_of(old.get("start")) or mid - 30 * 60000, "end": ms_of(old.get("end")) or mid + 30 * 60000, "by": "sync", "at": ms}
        rt["patch"](f"fw/{Y}", {"cfg": cfg, "s": {"n": 0, "p": 0}})
        log(f"الألعاب {Y}: الإعدادات انكتبت")
    # فحص: السيرفر يفهم {".sv": {"increment": n}} بـ REST؟ (مجموع صواريخ الدفعة يعتمد عليه)
    try:
        rt["patch"]("sync", {"incTest": {".sv": {"increment": 2}}}); v = rt["get"]("sync/incTest")
        log(f"increment بـ REST: {'شغّال ✅' if isinstance(v, (int, float)) and not isinstance(v, bool) else 'ما شغّال ⛔'}")
    except SystemExit as e: log(f"increment بـ REST: فشل ({e})")
    rt["put"]("sync", st)
    return st


if __name__ == "__main__":
    import firebase_admin
    from firebase_admin import credentials, firestore
    from google.cloud.firestore_v1.base_query import FieldFilter
    from google.oauth2 import service_account
    from google.auth.transport.requests import AuthorizedSession
    info = json.loads(os.environ["SA"]); pid = info["project_id"]
    firebase_admin.initialize_app(credentials.Certificate(info)); db = firestore.client()
    rs = AuthorizedSession(service_account.Credentials.from_service_account_info(info, scopes=[
        "https://www.googleapis.com/auth/firebase.database", "https://www.googleapis.com/auth/userinfo.email"]))
    RT = f"https://{pid}-default-rtdb.firebaseio.com"

    def q(filters):
        x = db.collection("users")
        for f, op, v in filters: x = x.where(filter=FieldFilter(f, op, v))
        return x

    def doc(p):
        s = db.document(p).get()
        return s.to_dict() if s.exists else None

    def call(method, p, data=None):
        r = rs.request(method, f"{RT}/{p}.json", json=data, timeout=60)
        if r.status_code != 200: raise SystemExit(f"RTDB {method} {p.split('/')[0] or '/'}: {r.status_code}")
        return r.json()

    fs = {"count": lambda f: q(f).count().get()[0][0].value, "ids": lambda f: {d.id for d in q(f).select([]).stream()}, "doc": doc}
    rt = {"get": lambda p: call("GET", p), "patch": lambda p, d: call("PATCH", p, d), "put": lambda p, d: call("PUT", p, d)}
    main(fs, rt, datetime.now(timezone.utc), force=os.environ.get("FORCE") == "1")
