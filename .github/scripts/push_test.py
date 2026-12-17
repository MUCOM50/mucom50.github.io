# 🧪 وضع تجربة الإشعارات: يوصل بس لحسابين محددين بالـ uid (حسن الممثل + أحمد جاسم) — ولا جهاز غيرهم أبداً
# - القائمة بـ ops/pushTest (وثيقة سيرفر بس: القواعد ما تسمح لأي تلفون يقراها أو يكتبها)
# - push.yml لمّا يشترك جهاز صاحبه بالقائمة، يحفظ رمز جهازه هنا ← التجربة ترسل للرموز نفسها مباشرة (مو لموضوع)
# - ما نطبع أسماء ولا رموز باللوك: بس «الممثل» و«أحمد» وعدد الأجهزة والنتيجة
import json, os, re, sys, unicodedata
from datetime import datetime, timezone

SITE = "https://mucom50.github.io/"
DOC = "ops/pushTest"
LABEL = {"owner": "الممثل (حسن)", "ahmed": "أحمد جاسم"}

def norm(s):
    s = "".join(c for c in unicodedata.normalize("NFKD", str(s or "")) if not unicodedata.combining(c))
    s = re.sub("[أإآٱ]", "ا", s).replace("ة", "ه").replace("ى", "ي").replace("ـ", "")
    return re.sub(r"\s+", " ", s).strip()

def is_ahmed_jassim(u):
    for f in ("officialName", "name"):
        n = norm(u.get(f, ""))
        if re.search(r"(^| )احمد( |$)", n) and re.search(r"(^| )جاسم( |$)", n): return True
    return False

def setup(db, firestore):
    """يحدد الحسابين بالـ uid ويعلّم بروفايلهم (حتى تلفوناتهم تعيد التسجيل)، ويشيل العلامة عن أي أحد غيرهم."""
    owners = [d for d in db.collection("users").where("code", "==", "V1").limit(3).stream() if (d.to_dict() or {}).get("role") == "admin"]
    if len(owners) != 1: return None, f"owner matches {len(owners)}"
    staff = [d for d in db.collection("users").where("role", "in", ["admin", "assistant"]).stream() if d.id != owners[0].id and is_ahmed_jassim(d.to_dict() or {})]
    if not staff:   # مو بالإدارة؟ ندوّر بكل الحسابات (مرة وحدة بس، وقت الضبط)
        staff = [d for d in db.collection("users").select(["name", "officialName", "status"]).stream() if d.id != owners[0].id and is_ahmed_jassim(d.to_dict() or {}) and (d.to_dict() or {}).get("status") != "rejected"]
    uids = {"owner": owners[0].id}
    if len(staff) == 1: uids["ahmed"] = staff[0].id   # أكثر من واحد أو ولا واحد؟ ما نخمّن: نضبط حسن بس ونسأل
    keep = set(uids.values())
    for d in db.collection("users").where("pushTest", "==", True).stream():
        if d.id not in keep: d.reference.update({"pushTest": firestore.DELETE_FIELD})
    for u in keep: db.document(f"users/{u}").set({"pushTest": True}, merge=True)
    db.document(DOC).update({"uids": uids, "setAt": datetime.now(timezone.utc)}) if db.document(DOC).get().exists else db.document(DOC).set({"uids": uids, "setAt": datetime.now(timezone.utc)})
    return uids, "ok" if len(staff) == 1 else f"ahmed matches {len(staff)}"

def send_test(db, messaging, title, body, tag="test", link=None, ttl=3600):
    """يرسل لرموز أجهزة الحسابين بس. يرجع {label: (أجهزة, وصل)}; ويشيل الرموز الميتة. link = رابط غير المنصة (مثل مجسم «العقل»: sw.js يفتحه بنافذته)."""
    ref = db.document(DOC); d = ref.get().to_dict() or {}
    uids, toks = d.get("uids") or {}, d.get("toks") or {}
    out, dead = {}, {}
    for lab, uid in uids.items():
        L = [t for t in (toks.get(uid) or []) if isinstance(t, str)][-5:]
        if not L: out[lab] = (0, 0, db.document(f"pushu/{uid}").get().exists); continue   # pushu = هل فعّل الإشعارات قبل بأي جهاز
        msgs = [messaging.Message(token=t, webpush=messaging.WebpushConfig(headers={"Urgency": "high", "TTL": str(ttl)}, **({"data": {"link": link}} if link else {}),
                    notification=messaging.WebpushNotification(title=title, body=body, icon=SITE + "icons/icon-192.png", badge=SITE + "icons/badge-96.png",
                                                               tag=tag, renotify=True, direction="rtl", language="ar"),
                    fcm_options=messaging.WebpushFCMOptions(link=link or SITE))) for t in L]
        r = messaging.send_each(msgs)
        bad = [t for t, x in zip(L, r.responses) if not x.success and type(x.exception).__name__ in ("UnregisteredError", "SenderIdMismatchError", "InvalidArgumentError")]
        if bad: dead[uid] = bad
        out[lab] = (len(L), r.success_count, True)
        errs = [type(x.exception).__name__ for x in r.responses if not x.success]
        if errs: print(f"{lab} failed:", ", ".join(errs))
    for uid, bad in dead.items():
        ref.update({f"toks.{uid}": [t for t in toks.get(uid, []) if t not in bad]})
    return out

def report(out):
    return " | ".join(f"{LABEL.get(k, k)}: أجهزة {n}، وصل {ok}" + ("" if n else f"، فعّل الإشعارات قبل: {'اي' if was else 'لا'}") for k, (n, ok, was) in out.items()) or "ماكو حسابات مضبوطة"

if __name__ == "__main__":
    import firebase_admin
    from firebase_admin import credentials, firestore, messaging
    firebase_admin.initialize_app(credentials.Certificate(json.loads(os.environ["SA"])))
    db = firestore.client()
    if os.environ.get("SETUP") or not (db.document(DOC).get().to_dict() or {}).get("uids"):
        uids, why = setup(db, firestore); print("setup:", why, "| accounts:", ", ".join(LABEL[k] for k in (uids or {})))
        if not uids: sys.exit(1)
    out = send_test(db, messaging, "🧪 تجربة إشعار — بس إلك", "هذا إشعار تجربة من المنصة. يوصل بس لحسابك وحساب أحمد جاسم، وما يوصل لأي طالب.")
    print("test:", report(out))
