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


POSTED = []   # تبليغات جديدة بهالتشغيلة ← santa.yml يشغّل push.yml فوراً (بدل ما ينتظر موعده)


def bump(db): db.document("config/public").set({"annVer": int(datetime.now(timezone.utc).timestamp() * 1000)}, merge=True)


def ann(db, fs, title, body, expires=None, pinned=False):
    _, r = db.collection("announcements").add({
        "title": title, "body": body, "category": "general", "target": "all", "pinned": pinned, "requireAck": False, "public": False,
        "links": LINK, "expiresAt": expires, "createdBy": "santa-bot", "authorName": "الممثلية 🎅", "createdAt": fs.SERVER_TIMESTAMP})
    bump(db); POSTED.append(title)
    return r.id


def find_ann(db, flags, key, title):
    aid = flags.get(key + "Id")
    if aid:
        d = db.document(f"announcements/{aid}").get()
        return d if d.exists else None
    try:
        from google.cloud.firestore_v1.base_query import FieldFilter
        q = db.collection("announcements").where(filter=FieldFilter("createdBy", "==", "santa-bot"))
    except ImportError: q = db.collection("announcements").where("createdBy", "==", "santa-bot")   # الفحص المحلي
    mine = [x for x in q.stream() if (x.to_dict() or {}).get("title") == title]
    if not mine: return None
    d = max(mine, key=lambda x: str((x.to_dict() or {}).get("createdAt") or "")); flags[key + "Id"] = d.id
    return d


def exists_ann(db, flags, key, title): return find_ann(db, flags, key, title) is not None


def sync(db, flags, key, title, body, expires, log):
    """التبليغ اللي انضاف يتبع الفعالية: إذا الكادر غيّر الوقت أو الميزانية، نصّه وانتهاؤه يتحدّثون (بدون إشعار ثاني)"""
    d = find_ann(db, flags, key, title)
    if d is None: return False   # انحذف (قرار الكادر) — ما نرجّعه
    x = d.to_dict() or {}
    if x.get("body") == body and x.get("expiresAt") == expires: return False
    db.document(f"announcements/{d.id}").update({"body": body, "expiresAt": expires}); bump(db)
    log(f"santa: تبليغ «{key}» تحدّث (الأوقات أو الميزانية تغيّرت)"); return True


def bag(t): return t.astimezone(BAG)
def day_ar(t):
    d = bag(t); days = ["الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"]
    h = d.hour % 12 or 12
    return f"{days[d.weekday()]} {d.day}/{d.month} الساعة {h}{':%02d' % d.minute if d.minute else ''} {'الصبح' if d.hour < 12 else 'الظهر' if d.hour < 15 else 'العصر' if d.hour < 18 else 'بالليل'}"


def main(db, now, fs, log=print):
    ref = db.document(EV); snap = ref.get()
    if not snap.exists: log("santa: ماكو فعالية"); return {"state": "none"}
    ev = snap.to_dict() or {}
    flags = dict(ev.get("ann") or {}); out = {"state": "open"}
    if os.environ.get("SANTA_DIAG"):   # تشخيص مؤقت: أوقات وأعداد بس
        rid = flags.get("regId"); d = db.document(f"announcements/{rid}").get() if rid else None
        log(f"diag: regId={'yes' if rid else 'no'} exists={bool(d and d.exists)} flags={sorted(flags)}")
        if d and d.exists:
            x = d.to_dict() or {}; v = x.get("createdAt"); log(f"diag: createdAt={type(v).__name__} {v.isoformat() if hasattr(v, 'isoformat') else v} createdBy={x.get('createdBy')} target={x.get('target')}")
        n = 0
        for a in db.collection("announcements").stream():
            x = a.to_dict() or {}
            if x.get("createdBy") == "santa-bot": n += 1; v = x.get("createdAt"); log(f"diag: bot ann {a.id[:4]} createdAt={type(v).__name__} {v}")
        log(f"diag: bot anns {n}")
        da, ra = ev.get("drawAt"), ev.get("revealAt")
        log(f"diag: on={ev.get('on')} draw={day_ar(da) if da else '-'} reveal={day_ar(ra) if ra else '-'} drawUTC={da.isoformat() if da else '-'} at={ev.get('at').isoformat() if ev.get('at') else '-'}")
        try:
            from datetime import timedelta as _td
            for a in db.collection("audit").order_by("at", direction="DESCENDING").limit(25).stream():
                x = a.to_dict() or {}
                if str(x.get("action", x.get("a", ""))).startswith("ann_"): log(f"diag: audit {x.get('action', x.get('a'))} at={x.get('at')} title={str(x.get('title', x.get('t', '')))[:40]} by={str(x.get('by', x.get('uid', '')))[:4]}")
        except Exception as e: log(f"diag: audit read failed {type(e).__name__}")
    if not ev.get("on"):
        # الكادر وقّفها: نأشّر حتى لما ترجع، تبليغ التسجيل (إذا انحذف وقت التوقيف) يطلع من جديد
        if flags.get("reg") and not flags.get("paused"): ref.set({"ann": {**flags, "paused": True}}, merge=True)
        log("santa: الفعالية طافية"); return {"state": "off"}
    draw_at, reveal_at = ev.get("drawAt"), ev.get("revealAt")
    if not draw_at or not reveal_at: log("santa: الأوقات ناقصة"); return {"state": "bad"}
    budget = ev.get("budget") or "5–7 آلاف"
    log(f"santa: السحب {day_ar(draw_at)} · الكشف {day_ar(reveal_at)} · {budget} · تبليغات: {','.join(k for k in ('reg', 'draw', 'reveal') if flags.get(k)) or '-'}")   # أوقات عامة بس

    T_REG, T_DRAW, T_REV = "🎅 Secret Santa — التسجيل مفتوح!", "🎲 السحب صار — شوف منو طلعلك!", "🎉 اليوم يوم Secret Santa!"
    reg_body = (f"كل واحد يشارك يطلعله اسم شخص من مجموعته العملية بالسحب، ويشتريله هدية صغيرة بدون ما يكشف نفسه 🤫\n\n"
                f"💰 الميزانية: {budget} دينار\n📝 سجّل واكتب قائمة أمنياتك من المنصة لحد {day_ar(draw_at)}\n"
                f"🎲 السحب يصير وحده بنفس الوكت\n🎉 الكشف وتبادل الهدايا: {day_ar(reveal_at)}\n\nالفكرة مو بقيمة الهدية — الفكرة بالمتعة والمفاجآت والذكريات ❤️")
    draw_body = (f"افتح Secret Santa وشوف الظرف مالتك 🎁\nبيه اسم الشخص اللي طلعلك وقائمة أمنياته. تكدر تسأله من أسئلة جاهزة بدون ما يعرف منو انت 🤫\n\n"
                 f"💰 الميزانية: {budget} دينار\n🎉 الكشف وتبادل الهدايا: {day_ar(reveal_at)}\n\nلا تكشف نفسك لأحد! 🎅")
    rev_body = f"جيبوا هداياكم وياكم 🎁\nالكشف ينفتح بالمنصة {day_ar(reveal_at)} — «سانتا مالتك كان…» 🎅\nوبعدها اكتب كلمة شكر وحط صورة بجدار الذكريات 💌"

    # رجعت بعد توقيف: إذا تبليغ التسجيل انحذف، ينشر من جديد (بالأوقات الحالية). حذف بدون توقيف = قرار الكادر، نحترمه
    if flags.pop("paused", None) and flags.get("reg") and now < draw_at and not exists_ann(db, flags, "reg", T_REG):
        flags["reg"] = False; flags.pop("regId", None); log("santa: رجعت بعد توقيف وتبليغ التسجيل محذوف — ينشر من جديد")

    # 1) تبليغ التسجيل (وإذا الكادر غيّر الوقت أو الميزانية قبل السحب: يتحدّث نصّه)
    if not flags.get("reg") and now < draw_at:
        flags["regId"] = ann(db, fs, T_REG, reg_body, expires=draw_at, pinned=True)
        flags["reg"] = True; ref.update({"ann": flags}); log("santa: تبليغ التسجيل ✓")
    elif flags.get("reg") and now < draw_at and sync(db, flags, "reg", T_REG, reg_body, draw_at, log):
        ref.update({"ann": flags})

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
            flags["drawId"] = ann(db, fs, T_DRAW, draw_body, expires=reveal_at)
            flags["draw"] = True; ref.update({"ann": flags}); log("santa: تبليغ السحب ✓")
    elif ev.get("drawn") and flags.get("draw") and now < reveal_at and sync(db, flags, "draw", T_DRAW, draw_body, reveal_at, log):
        ref.update({"ann": flags})

    # 3) يوم الكشف: تبليغ الصبح (من 7 الصبح بغداد بيوم الكشف)
    rd = bag(reveal_at)
    morning = datetime(rd.year, rd.month, rd.day, 7, 0, tzinfo=BAG).astimezone(timezone.utc)
    # قاعدة 2 الظهر: التبليغ يختفي 2 الظهر من يوم الكشف، أو بعد ساعتين من الكشف إذا الكشف متأخر
    gone = max(datetime(rd.year, rd.month, rd.day, 14, 0, tzinfo=BAG).astimezone(timezone.utc), reveal_at + timedelta(hours=2))
    if (ev.get("drawn") or out.get("state") == "drawn") and not flags.get("reveal") and min(morning, reveal_at) <= now < gone:
        flags["revealId"] = ann(db, fs, T_REV, rev_body, expires=gone, pinned=True)
        flags["reveal"] = True; ref.update({"ann": flags}); log("santa: تبليغ يوم الكشف ✓")
    elif flags.get("reveal") and now < gone and sync(db, flags, "reveal", T_REV, rev_body, gone, log):
        ref.update({"ann": flags})
    if flags != dict(ev.get("ann") or {}): ref.update({"ann": flags})   # مثلاً معرّف تبليغ قديم انلگه (حتى ما ندوّر عليه كل مرة)
    return out


if __name__ == "__main__":
    import firebase_admin
    from firebase_admin import credentials, firestore
    firebase_admin.initialize_app(credentials.Certificate(json.loads(os.environ["SA"])))
    class FS: SERVER_TIMESTAMP = firestore.SERVER_TIMESTAMP
    res = main(firestore.client(), datetime.now(timezone.utc), FS)
    print("santa:", json.dumps({k: v for k, v in res.items() if k in ("state", "drawn", "circles", "skipped")}, ensure_ascii=False))
    if POSTED and os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a") as f: f.write("posted=1\n")
