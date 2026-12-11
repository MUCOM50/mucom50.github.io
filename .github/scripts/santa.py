# 🎅 Secret Santa — السيرفر الوحيد اللي يسحب (santa.yml يشغّله كل ربع ساعة تقريباً، والكادر يكدر يشغّله فوراً)
#  1) أول ما الفعالية تشتغل: تبليغ «التسجيل مفتوح»
#  2) بوقت السحب (drawAt): كل مجموعة عملية دائرة وحدة (محد يطلع لنفسه، ولا اثنين يطلعون لبعض)،
#     والمجاميع اللي بيها أقل من 3 تنضم لدائرة مختلطة بنفس الكروب الرئيسي (أو لأصغر دائرة) — بعدين تبليغ «السحب صار»
#  3) يوم الكشف (revealAt): تبليغ «اليوم الكشف» — الكشف نفسه ينفتح وحده بالقواعد (v6.8)
#  السجل العام: أرقام بس (ولا اسم ولا معرّف ولا منو طلع لمنو).
import os, json, secrets
from datetime import datetime, timezone, timedelta
from zoneinfo import ZoneInfo

BAG = ZoneInfo("Asia/Baghdad")
EV = "santa/main"
LINK = [{"label": "🎅 افتح Secret Santa", "url": "https://mucom50.github.io/#santa"}]


def plan(groups):
    """groups: {"A3": [uid, ...]} → (circles {key: [uid...]}, skipped {group: n})"""
    circles, skipped, small = {}, {}, {}
    for g in sorted(groups):
        us = list(groups[g])
        if len(us) >= 3: circles[g] = us
        elif us: small.setdefault(g[:1], []).append((g, us))
    for main, items in sorted(small.items()):
        pool = [u for _, us in items for u in us]
        if len(pool) >= 3: circles[f"{main}*"] = pool                 # دائرة مختلطة من المجاميع الصغيرة
        else:
            cands = [k for k in circles if k[:1] == main] or list(circles)
            if cands: circles[min(cands, key=lambda k: (len(circles[k]), k))].extend(pool)
            else:
                for g, us in items: skipped[g] = len(us)
    # آخر شي: إذا اللي ما انسحبلهم (من الكروبين) صاروا 3 أو أكثر، دائرة وحدة إلهم
    if sum(skipped.values()) >= 3:
        circles["**"] = [u for g in sorted(skipped) for u in groups[g]]; skipped = {}
    return circles, skipped


def pairs(circle, rng):
    """دائرة وحدة عشوائية: كل واحد يهدي اللي بعده — لـ n ≥ 3 ماكو واحد لنفسه ولا اثنين لبعض"""
    order = list(circle); rng.shuffle(order)
    n = len(order)
    return [(order[i], order[(i + 1) % n]) for i in range(n)]


def ann(db, fs, title, body, expires=None, pinned=False):
    db.collection("announcements").add({
        "title": title, "body": body, "category": "general", "target": "all", "pinned": pinned, "requireAck": False, "public": False,
        "links": LINK, "expiresAt": expires, "createdBy": "santa-bot", "authorName": "الممثلية 🎅", "createdAt": fs.SERVER_TIMESTAMP})
    db.document("config/public").set({"annVer": int(datetime.now(timezone.utc).timestamp() * 1000)}, merge=True)


def bag(t): return t.astimezone(BAG)
def day_ar(t):
    d = bag(t); days = ["الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"]
    h = d.hour % 12 or 12
    return f"{days[d.weekday()]} {d.day}/{d.month} الساعة {h}{':%02d' % d.minute if d.minute else ''} {'الصبح' if d.hour < 12 else 'الظهر' if d.hour < 15 else 'العصر' if d.hour < 18 else 'بالليل'}"


def main(db, now, fs, log=print):
    ref = db.document(EV); snap = ref.get()
    if not snap.exists: log("santa: ماكو فعالية"); return {"state": "none"}
    ev = snap.to_dict() or {}
    if not ev.get("on"): log("santa: الفعالية طافية"); return {"state": "off"}
    draw_at, reveal_at = ev.get("drawAt"), ev.get("revealAt")
    if not draw_at or not reveal_at: log("santa: الأوقات ناقصة"); return {"state": "bad"}
    flags = dict(ev.get("ann") or {}); out = {"state": "open"}
    budget = ev.get("budget") or "5–7 آلاف"

    # 1) تبليغ التسجيل
    if not flags.get("reg") and now < draw_at:
        ann(db, fs, "🎅 Secret Santa — التسجيل مفتوح!",
            f"كل واحد يشارك يطلعله اسم شخص من مجموعته العملية بالسحب، ويشتريله هدية صغيرة بدون ما يكشف نفسه 🤫\n\n"
            f"💰 الميزانية: {budget} دينار\n📝 سجّل واكتب قائمة أمنياتك من المنصة لحد {day_ar(draw_at)}\n"
            f"🎲 السحب يصير وحده بنفس الوكت\n🎉 الكشف وتبادل الهدايا: {day_ar(reveal_at)}\n\nالفكرة مو بقيمة الهدية — الفكرة بالمتعة والمفاجآت والذكريات ❤️",
            expires=draw_at, pinned=True)
        flags["reg"] = True; ref.set({"ann": flags}, merge=True); log("santa: تبليغ التسجيل ✓")

    # 2) السحب
    if not ev.get("drawn") and now >= draw_at:
        parts = {}
        for d in db.collection(f"{EV}/p").stream():
            x = d.to_dict() or {}
            if isinstance(x.get("g"), str) and isinstance(x.get("n"), str): parts[d.id] = x
        groups = {}
        for u, x in parts.items(): groups.setdefault(x["g"], []).append(u)
        circles, skipped = plan(groups)
        rng = secrets.SystemRandom()
        writes = []
        for key, circle in circles.items():
            for s, r in pairs(circle, rng):
                pid = secrets.token_urlsafe(12)
                writes.append((f"{EV}/a/{s}", {"to": r, "n": parts[r]["n"], "g": parts[r]["g"], "mg": parts[s]["g"], "pair": pid, "got": False, "at": fs.SERVER_TIMESTAMP}))
                writes.append((f"{EV}/r/{r}", {"pair": pid}))
                writes.append((f"{EV}/x/{r}", {"from": s, "n": parts[s]["n"], "g": parts[s]["g"]}))
                writes.append((f"{EV}/c/{pid}", {"m": [], "la": fs.SERVER_TIMESTAMP}))
        for i in range(0, len(writes), 400):
            b = db.batch()
            for path, data in writes[i:i + 400]: b.set(db.document(path), data)
            b.commit()
        pc = {g: len(us) for g, us in groups.items()}
        ref.set({"drawn": True, "drawnAt": fs.SERVER_TIMESTAMP, "pc": pc, "skip": skipped}, merge=True)
        n = sum(len(c) for c in circles.values())
        log(f"santa: السحب صار ✓ — {n} مشارك بـ {len(circles)} دائرة" + (f"، {sum(skipped.values())} ما انسحبلهم (أقل من 3)" if skipped else ""))
        out.update(state="drawn", drawn=n, circles=len(circles), skipped=sum(skipped.values()))
        if not flags.get("draw"):
            ann(db, fs, "🎲 السحب صار — شوف منو طلعلك!",
                f"افتح Secret Santa وشوف الظرف مالتك 🎁\nبيه اسم الشخص اللي طلعلك وقائمة أمنياته. تكدر تسأله أسئلة مجهولة من المنصة 🤫\n\n"
                f"💰 الميزانية: {budget} دينار\n🎉 الكشف وتبادل الهدايا: {day_ar(reveal_at)}\n\nلا تكشف نفسك لأحد! 🎅",
                expires=reveal_at)
            flags["draw"] = True; ref.set({"ann": flags}, merge=True); log("santa: تبليغ السحب ✓")

    # 3) يوم الكشف: تبليغ الصبح (من 7 الصبح بغداد بيوم الكشف)
    rd = bag(reveal_at)
    morning = datetime(rd.year, rd.month, rd.day, 7, 0, tzinfo=BAG).astimezone(timezone.utc)
    # قاعدة 2 الظهر: التبليغ يختفي 2 الظهر من يوم الكشف، أو بعد ساعتين من الكشف إذا الكشف متأخر
    gone = max(datetime(rd.year, rd.month, rd.day, 14, 0, tzinfo=BAG).astimezone(timezone.utc), reveal_at + timedelta(hours=2))
    if (ev.get("drawn") or out.get("state") == "drawn") and not flags.get("reveal") and min(morning, reveal_at) <= now < gone:
        ann(db, fs, "🎉 اليوم يوم Secret Santa!",
            f"جيبوا هداياكم وياكم 🎁\nالكشف ينفتح بالمنصة {day_ar(reveal_at)} — «سانتا مالتك كان…» 🎅\nوبعدها اكتب كلمة شكر وحط صورة بجدار الذكريات 💌",
            expires=gone, pinned=True)
        flags["reveal"] = True; ref.set({"ann": flags}, merge=True); log("santa: تبليغ يوم الكشف ✓")
    return out


if __name__ == "__main__":
    import firebase_admin
    from firebase_admin import credentials, firestore
    firebase_admin.initialize_app(credentials.Certificate(json.loads(os.environ["SA"])))
    class FS: SERVER_TIMESTAMP = firestore.SERVER_TIMESTAMP
    res = main(firestore.client(), datetime.now(timezone.utc), FS)
    print("santa:", json.dumps({k: v for k, v in res.items() if k in ("state", "drawn", "circles", "skipped")}, ensure_ascii=False))
