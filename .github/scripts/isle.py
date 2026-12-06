# 🏝️ جزيرة الكنز — المحقق: السيرفر الوحيد اللي يحرّك السفن (isle.yml يشغّله كل ربع ساعة تقريباً؛ لوحة الصحة تراقبه)
#  1) يجهّز تحدي اليوم من بنك الأسئلة: الأسئلة بـ isleQ (بدون أجوبة) والأجوبة بـ isleK (مقفولة، ما تنقرا من أي تلفون)
#  2) يصحّح المحاولات: كل طالب إله 10 أسئلة مختلفة والخيارات بترتيب مختلف (نفس الحساب بـ js/zisland.js)
#  3) خطوات التركيز: من سجل الدوري league/{wk}/m/{uid} (القواعد أصلاً تمنع وقت أكثر من الحقيقي) — بسقف باليوم
#  4) كشف الغش: كلها صح بثواني = الخطوات تنحجز للمراجعة
#  5) لوحة الترتيب: وثيقة وحدة isle/board (مرحلة وخطوات كل بحّار + الكروبات) — قراءة وحدة لكل طالب
import os, sys, json, re, secrets
from datetime import datetime, timezone, timedelta
from zoneinfo import ZoneInfo

BAG = ZoneInfo("Asia/Baghdad")
SEASON = "2026-27"
POOL_DAY = 40          # أسئلة اليوم (للكل)
PER_ME = 10            # كل طالب ياخذ 10 منها
PER_Q = 45             # ثانية لكل سؤال (التطبيق يعدّ، والقواعد تقفل بعد 15 دقيقة)
FOCUS_STEP = 1800      # كل نص ساعة تركيز متحقق منه = خطوة
FOCUS_CAP = 4          # وبحد أقصى 4 خطوات تركيز باليوم
FAST = 2.5             # أقل من 2.5 ثانية للسؤال ويا كلها صح = مشبوه
ISLANDS, PER_ISLAND = 10, 50
TOTAL = ISLANDS * PER_ISLAND

# ---------- حسابات مشتركة ويا التطبيق (لازم تطابق js/zisland.js حرفياً) ----------
def h32(s):                       # FNV-1a 32-bit على UTF-8
    h = 0x811C9DC5
    for b in s.encode("utf-8"):
        h ^= b; h = (h * 0x01000193) & 0xFFFFFFFF
    return h
def subset(uid, day, qids):       # أسئلة هالطالب: ترتيب حسب البصمة، وناخذ أول 10
    return sorted(range(len(qids)), key=lambda i: (h32(f"{uid}|{day}|{qids[i]}"), i))[:PER_ME]
def perm(uid, day, qid, n):       # ترتيب الخيارات عند هالطالب: perm[الخيار المعروض] = الخيار الأصلي
    return sorted(range(n), key=lambda j: (h32(f"{uid}|{day}|{qid}|{j}"), j))
def cost(stage): return (stage - 1) // PER_ISLAND + 1          # كل جزيرة أغلى: 1 خطوة للمرحلة بالأولى … 10 بالعاشرة
CUM = [0] * (TOTAL + 1)
for _s in range(1, TOTAL + 1): CUM[_s] = CUM[_s - 1] + cost(_s)
def stage_of(steps):
    lo, hi = 0, TOTAL
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if CUM[mid] <= steps: lo = mid
        else: hi = mid - 1
    return lo
def bag_day(dt): return dt.astimezone(BAG).strftime("%Y-%m-%d")
def week_key(dt):                 # الأسبوع يبدي الجمعة (نفس js/zgame.js)
    d = dt.astimezone(BAG).date(); return (d - timedelta(days=(d.weekday() - 4) % 7)).isoformat()
def day_window(day):
    s = datetime.fromisoformat(day).replace(tzinfo=BAG); return s, s + timedelta(days=1)
def clean_nick(nm):
    nm = re.sub(r"<[^>]*>|https?://\S+|www\.\S+|@\w+", "", str(nm or ""))
    nm = re.sub(r"[​-‏‪-‮<>{}\[\]\\]", "", nm)
    nm = re.sub(r"\s+", " ", nm).strip()[:24]
    return nm if len(nm) >= 2 else ""

def valid_q(x):
    o = x.get("o")
    return (isinstance(x.get("q"), str) and x["q"].strip() and isinstance(o, list) and 2 <= len(o) <= 6
            and all(isinstance(t, (str, int, float)) and str(t).strip() for t in o)
            and isinstance(x.get("a"), int) and 0 <= x["a"] < len(o) and not x.get("img") and x.get("id"))

def main(db, now, fs, log=print):
    out = {"now": now.isoformat()}
    meta_ref, board_ref, map_ref = db.document("isle/meta"), db.document("isle/board"), db.document("isleK/_map")
    meta = meta_ref.get().to_dict() or {}
    board = board_ref.get().to_dict() or {}
    pmap = map_ref.get().to_dict() or {}                       # pid → uid (سري: isleK ما تنقرا من التطبيق)
    pmap_n = len(pmap)
    uid2pid = {u: p for p, u in pmap.items()}
    P = board.get("p") or {}                                    # pid → [لقب، كروب، خطوات، مرحلة، خطوات الأسبوع، علامة]
    wk = week_key(now)
    if board.get("wk") != wk:                                   # أسبوع جديد: سباق الأسبوع يتصفّر
        for v in P.values(): v[4] = 0
    today = bag_day(now)
    players, dirty = {}, set()
    def player(uid):
        if uid not in players:
            d = db.document(f"isleP/{uid}").get().to_dict()
            if d is None:
                u = db.document(f"users/{uid}").get().to_dict() or {}
                if u.get("status") == "rejected" or not u: players[uid] = None; return None
                pid = uid2pid.get(uid)
                while not pid or (pid in pmap and pmap[pid] != uid): pid = "p" + secrets.token_hex(3)
                pmap[pid] = uid; uid2pid[uid] = pid
                d = {"pid": pid, "sg": str(u.get("subgroup") or "")[:3], "steps": 0, "stage": 0, "hold": 0, "log": [], "season": SEASON}
            players[uid] = d
        return players[uid]
    def award(uid, n, why, day, extra=None):
        p = player(uid)
        if p is None or n <= 0: return
        p["steps"] = int(p.get("steps", 0)) + n
        p["stage"] = stage_of(p["steps"])
        w = p.get("wk") or {}
        p["wk"] = {"k": wk, "n": (w.get("n", 0) if w.get("k") == wk else 0) + n}
        p["log"] = ([{"d": day, "why": why, "n": n, **(extra or {})}] + list(p.get("log") or []))[:30]
        dirty.add(uid)

    # ---------- 1) تحدي اليوم (وباچر بعد الساعة 8 بالليل) ----------
    days = [today] + ([bag_day(now + timedelta(days=1))] if now.astimezone(BAG).hour >= 20 else [])
    pool = None
    meta["open"] = list(meta.get("open") or [])
    for day in days:
        if db.document(f"isleQ/{day}").get().exists:
            if day not in meta["open"]: meta["open"].append(day)
            continue
        if pool is None:
            pool = []
            for d in db.collection("qbank").stream():
                if d.id.startswith("_"): continue
                b = d.to_dict() or {}
                for x in b.get("qs") or []:
                    if isinstance(x, dict) and valid_q(x): pool.append((x, str(b.get("subject") or "")))
            out["pool"] = len(pool)
        if not pool: log("ماكو أسئلة صالحة بالبنك — ما انعمل تحدي"); break
        recent = set(meta.get("recent") or [])
        fresh = [t for t in pool if t[0]["id"] not in recent] or pool
        rnd = __import__("random").Random(h32("isle|" + day))
        pick = rnd.sample(fresh, min(POOL_DAY, len(fresh)))
        if len(pick) < min(POOL_DAY, len(pool)):
            rest = [t for t in pool if t not in pick]; pick += rnd.sample(rest, min(POOL_DAY - len(pick), len(rest)))
        qs = [{"id": x["id"], "q": x["q"][:1500], "o": [str(t)[:300] for t in x["o"]], "s": s} for x, s in pick]
        key = {"ans": {x["id"]: x["a"] for x, _ in pick}, "x": {x["id"]: str(x.get("x") or "")[:1500] for x, _ in pick}}
        db.document(f"isleK/{day}").set(key)
        db.document(f"isleQ/{day}").set({"day": day, "qs": qs, "n": len(qs), "me": min(PER_ME, len(qs)), "per": PER_Q, "season": SEASON, "at": fs.SERVER_TIMESTAMP})
        meta["recent"] = ([q["id"] for q in qs] + list(meta.get("recent") or []))[:POOL_DAY * 5]
        meta["open"].append(day)
        log(f"تحدي {day}: {len(qs)} سؤال"); out.setdefault("made", []).append(day)

    # ---------- 2) نكشف أجوبة الأيام اللي خلصت (حتى الطلاب يتعلمون من غلطهم) ----------
    for day in list(meta["open"]):
        if day >= today: continue
        k = db.document(f"isleK/{day}").get().to_dict() or {}
        if k: db.document(f"isleQ/{day}").set({"rev": {"ans": k.get("ans", {}), "x": k.get("x", {})}}, merge=True)
        meta["open"].remove(day); log(f"انكشفت أجوبة {day}")
    meta["open"] = sorted(set(meta["open"]))

    # ---------- 3) تصحيح المحاولات ----------
    last = meta.get("lastSub")   # نرجع دقيقتين لورا احتياط (المصحّح قبل ما ينعاد)
    q = db.collection("isleS").order_by("sub").limit(500)
    if last: q = db.collection("isleS").where(filter=fs.FieldFilter("sub", ">", last - timedelta(minutes=2))).order_by("sub").limit(500)
    subs = list(q.stream()); cache = {}; graded = flagged = 0
    for s in subs:
        d = s.to_dict() or {}
        if d.get("sub") and (not meta.get("lastSub") or d["sub"] > meta["lastSub"]): meta["lastSub"] = d["sub"]
        uid, day, st, sb, ans = d.get("uid"), d.get("day"), d.get("start"), d.get("sub"), d.get("ans")
        if not (uid and day and st and sb and isinstance(ans, list)) or s.id != f"{uid}_{day}": continue
        a0, a1 = day_window(day)
        if not (a0 <= st < a1): log("محاولة برا وقت يومها — تنرفض"); continue
        if day not in cache:
            qd = db.document(f"isleQ/{day}").get().to_dict() or {}; kd = db.document(f"isleK/{day}").get().to_dict() or {}
            cache[day] = (qd.get("qs") or [], kd.get("ans") or {})
        qs, key = cache[day]
        if not qs: continue
        mine = subset(uid, day, [x["id"] for x in qs])
        ok = 0
        for k, qi in enumerate(mine):
            if k >= len(ans): break
            pick = ans[k]; qq = qs[qi]
            if isinstance(pick, int) and 0 <= pick < len(qq["o"]) and perm(uid, day, qq["id"], len(qq["o"]))[pick] == key.get(qq["id"]): ok += 1
        secs = max(0.0, (sb - st).total_seconds())
        p = player(uid)
        if p is None: continue
        if any(e.get("d") == day and e.get("why") == "quiz" for e in p.get("log") or []): continue   # مصحّح قبل
        if ok == len(mine) and ok >= 5 and secs < FAST * len(mine):
            p["hold"] = int(p.get("hold", 0)) + ok; p["flag"] = "fast"
            p["log"] = ([{"d": day, "why": "quiz", "n": 0, "ok": ok, "of": len(mine), "s": int(secs), "held": ok}] + list(p.get("log") or []))[:30]
            dirty.add(uid); flagged += 1; continue
        if ok: award(uid, ok, "quiz", day, {"ok": ok, "of": len(mine), "s": int(secs)})
        else:
            p["log"] = ([{"d": day, "why": "quiz", "n": 0, "ok": 0, "of": len(mine), "s": int(secs)}] + list(p.get("log") or []))[:30]; dirty.add(uid)
        graded += 1
    out.update(graded=graded, flagged=flagged)

    # ---------- 4) خطوات التركيز من سجل الدوري (الأسبوع الحالي + اللي قبله) ----------
    lastF = meta.get("lastFocus"); nf = 0
    for w in sorted({wk, week_key(now - timedelta(days=7))}):
        col = db.collection(f"league/{w}/m")
        q = col.where(filter=fs.FieldFilter("at", ">", lastF - timedelta(minutes=2))) if lastF else col
        for m in q.stream():
            d = m.to_dict() or {}; t, at = int(d.get("t") or 0), d.get("at")
            if at and (not meta.get("maxFocus") or at > meta["maxFocus"]): meta["maxFocus"] = at
            p = player(m.id)
            if p is None: continue
            f = p.get("focus") or {}
            prev = f.get("t", 0) if f.get("w") == w else 0
            new = max(0, t - prev)
            if not new: continue                                  # نفس السجل (إعادة) — ما يتحسب مرتين
            dayk = bag_day(at or now); same = f.get("d") == dayk
            used = f.get("n", 0) if same else 0
            secs = (f.get("rem", 0) if same else 0) + new
            n = min(secs // FOCUS_STEP, max(0, FOCUS_CAP - used))
            rem = secs - n * FOCUS_STEP if used + n < FOCUS_CAP else 0   # بعد السقف الزايد ما ينحسب
            p["focus"] = {"w": w, "t": t, "rem": int(rem), "d": dayk, "n": used + n}
            dirty.add(m.id)
            if n: award(m.id, n, "focus", dayk); nf += n
    if meta.get("maxFocus"): meta["lastFocus"] = meta["maxFocus"]
    out["focusSteps"] = nf

    # ---------- 5) الألقاب + طلبات تصفير الكادر ----------
    lastN = meta.get("lastNick")
    q = db.collection("isleU").where(filter=fs.FieldFilter("at", ">", lastN - timedelta(minutes=2))) if lastN else db.collection("isleU")
    nicks = {}
    for u in q.stream():
        d = u.to_dict() or {}; nicks[u.id] = clean_nick(d.get("nm"))
        if d.get("at") and (not meta.get("lastNick") or d["at"] > meta["lastNick"]): meta["lastNick"] = d["at"]
    for mref in db.collection("isleMod").stream():
        uid = pmap.get(mref.id)
        if uid:
            nicks[uid] = ""; db.document(f"isleU/{uid}").set({"nm": "", "at": fs.SERVER_TIMESTAMP})
            log("تصفير لقب بطلب الكادر")
        mref.reference.delete()
    for uid, nm in nicks.items():
        p = player(uid)
        if p is None or p.get("nm", None) == nm: continue
        p["nm"] = nm; dirty.add(uid)

    # ---------- 6) نكتب التقدّم + لوحة الترتيب ----------
    for uid in dirty:
        p = players.get(uid)
        if not p: continue
        p["updatedAt"] = fs.SERVER_TIMESTAMP
        db.document(f"isleP/{uid}").set(p)
        w = p.get("wk") or {}
        P[p["pid"]] = [p.get("nm", ""), p.get("sg", ""), int(p.get("steps", 0)), int(p.get("stage", 0)), int(w.get("n", 0)) if w.get("k") == wk else 0, p.get("flag", "")]
    groups = {}
    for v in P.values():
        sg = v[1] or ""
        if v[4] and re.fullmatch(r"[AB][1-6]", sg):
            groups[sg] = groups.get(sg, 0) + v[4]; groups[sg[0]] = groups.get(sg[0], 0) + v[4]
    if dirty or board.get("wk") != wk or not board:
        board_ref.set({"season": SEASON, "wk": wk, "p": P, "g": groups, "n": len(P), "at": fs.SERVER_TIMESTAMP,
                       "rule": {"me": PER_ME, "per": PER_Q, "focus": FOCUS_STEP, "cap": FOCUS_CAP, "isl": PER_ISLAND}})
    if len(pmap) != pmap_n: map_ref.set(pmap)
    meta["at"] = fs.SERVER_TIMESTAMP
    meta_ref.set(meta)
    out.update(players=len(P), updated=len(dirty))
    log(json.dumps({k: v for k, v in out.items() if k != "now"}, ensure_ascii=False))
    return out

if __name__ == "__main__":
    import firebase_admin
    from firebase_admin import credentials, firestore
    from google.cloud.firestore_v1.base_query import FieldFilter
    firebase_admin.initialize_app(credentials.Certificate(json.loads(os.environ["SA"])))
    class FS: SERVER_TIMESTAMP = firestore.SERVER_TIMESTAMP; FieldFilter = FieldFilter
    res = main(firestore.client(), datetime.now(timezone.utc), FS)
    if os.environ.get("OUT"):
        os.makedirs(os.environ["OUT"], exist_ok=True); json.dump(res, open(os.path.join(os.environ["OUT"], "isle.json"), "w"), ensure_ascii=False, indent=1, default=str)
