# 🤖 فحص بوت التلگرام — كل 3 ساعات + عند الطلب (tg-doctor.yml)
#  - يتأكد: التوكن شغّال، القناة صحيحة والبوت مشرف بيها ويكدر ينشر، حساب الممثل يستلم رسائل البوت
#  - يصلّح «معرّف القناة» تلقائياً بس إذا القديم ما يشتغل وأكو بديل واحد واضح يشتغل (ويسجلها بسجل العمليات)
#  - ما ينشر ولا رسالة بقناة الطلبة — كله قراءة بس
#  - يكتب نسخة مشفّرة من (التوكن + حساب الممثل) حتى تنبيهات «صحة المنصة» توصل حتى لو Firestore واقف
#  السجل العام ما بيه أي معرّف أو اسم — التقرير الكامل يتشفّر
import json, os, sys, base64, hashlib, urllib.request, urllib.parse, urllib.error
import firebase_admin
from firebase_admin import credentials, firestore
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

info = json.loads(os.environ["SA"])
firebase_admin.initialize_app(credentials.Certificate(info)); db = firestore.client()
ROOT = os.environ.get("GITHUB_WORKSPACE", "."); OUT = os.environ.get("OUT", ""); FILE_OUT = os.environ.get("FILE_OUT", "")
ENC = os.path.join(ROOT, ".github/tg-alert.enc"); AAD = b"mucom50-tg-alert"
KEY = hashlib.sha256(("mucom50-tg-v1:" + info["private_key_id"] + info["private_key"]).encode()).digest()
rep, verdict = {}, []
def ok(k, good, msg): verdict.append({"k": k, "ok": bool(good), "msg": msg}); print(("✅ " if good else "❌ ") + msg)

pv = db.document("config/private").get().to_dict() or {}
tok = (pv.get("tgToken") or "").strip(); chat = str(pv.get("tgChat") or "").strip()
test = str(pv.get("tgTestChat") or "").strip(); admin = str(pv.get("tgAdmin") or "").strip()
rep["set"] = {"token": bool(tok), "chat": chat, "test": test, "admin": admin, "inbound": pv.get("tgInbound", True), "linkUsed": bool(pv.get("tgLinkUsed")), "instantPush": bool((pv.get("ghDispatch") or "").strip())}
rep["seen"] = pv.get("tgSeen") or []
pp = db.document("config/push").get().to_dict() or {}
rep["lastPost"] = {"at": str(pp.get("tgLast") or ""), "ok": pp.get("tgLastOk"), "err": str(pp.get("tgLastErr") or "")[:200]}

def api(meth, **p):
    try:
        r = urllib.request.urlopen(urllib.request.Request(f"https://api.telegram.org/bot{tok}/{meth}", data=urllib.parse.urlencode(p).encode()), timeout=20)
        return json.loads(r.read())
    except urllib.error.HTTPError as e:
        try: return json.loads(e.read())
        except Exception: return {"ok": False, "description": f"HTTP {e.code}"}
    except Exception as e: return {"ok": False, "description": type(e).__name__}

def channel(cid):   # يرجع (يشتغل؟, تفاصيل)
    c = api("getChat", chat_id=cid)
    if not c.get("ok"): return False, {"id": cid, "err": c.get("description", "")}
    c = c["result"]; d = {"id": c.get("id"), "type": c.get("type"), "title": c.get("title", ""), "username": c.get("username", "")}
    m = api("getChatMember", chat_id=c["id"], user_id=bot_id)
    mr = m.get("result") or {}
    d.update(status=mr.get("status") or m.get("description", ""), post=mr.get("can_post_messages"), edit=mr.get("can_edit_messages"), delete=mr.get("can_delete_messages"))
    good = d["status"] == "creator" or (d["status"] == "administrator" and (d["type"] != "channel" or bool(d["post"])))
    return good, d

def variants(raw):   # صيغ ثانية لنفس المعرّف (رابط ← @اسم، رقم ناقص ← -100رقم)
    r, v = raw.strip(), []
    if "t.me/" in r: r = "@" + r.split("t.me/", 1)[1].strip("/").split("/")[0].split("?")[0]; v.append(r)
    if r.lstrip("-").isdigit():
        n = r.lstrip("-")
        v += ["-" + n] if (n.startswith("100") and len(n) >= 13) else ["-100" + n, "-" + n]
    elif r and not r.startswith("@"): v.append("@" + r)
    return [x for x in dict.fromkeys(v) if x and x != raw]

if not tok:
    ok("token", False, "توكن البوت مو مضبوط بالإعدادات"); me = None
else:
    me = api("getMe")
    ok("token", me.get("ok"), "توكن البوت شغّال" if me.get("ok") else f"توكن البوت ما يشتغل ({me.get('description', '')[:60]})")
bot_id = (me or {}).get("result", {}).get("id")
rep["bot"] = (me or {}).get("result", {}).get("username", "")

if bot_id:
    wh = api("getWebhookInfo").get("result") or {}
    rep["webhook"] = {"url": bool(wh.get("url")), "pending": wh.get("pending_update_count"), "lastErr": wh.get("last_error_message", "")}
    if not wh.get("url"):   # نفس أنواع التحديثات اللي push.yml يعالجها (رسائل الممثل + إضافة البوت مشرف) — بدون offset فما يأكّد/يضيّع أي تحديث
        sf = api("getUpdates", timeout=0, limit=1, allowed_updates=json.dumps(["channel_post", "edited_channel_post", "message", "my_chat_member"]))
        rep["filter"] = bool(sf.get("ok"))
    if test:
        tg, td = channel(test); rep["testChat"] = td; rep["testChatId"] = td.get("id") if tg else None
    # --- القناة ---
    if not chat: ok("channel", False, "معرّف القناة فارغ بالإعدادات")
    else:
        good, d = channel(chat); rep["channel"] = d
        if good: ok("channel", True, "القناة صحيحة والبوت مشرف ويكدر ينشر")
        else:
            fixed = None
            if "err" in d:   # المعرّف نفسه ما ينقرا — نجرب: (1) صيغ ثانية لنفس المعرّف (2) القنوات اللي البوت انضاف بيها مشرف (يسجلها push.yml)
                test_id = str((rep.get("testChatId") or ""))
                seen_ch = [str(x["id"]) for x in (pv.get("tgSeen") or []) if isinstance(x, dict) and x.get("kind") == "chat" and x.get("id")]
                cands = [(v, *channel(v)) for v in list(dict.fromkeys(variants(chat) + seen_ch))]
                rep["tried"] = [{"v": v, "good": g, **x} for v, g, x in cands]
                goods = {str(x["id"]): x for v, g, x in cands if g and str(x.get("id")) != test_id}
                if len(goods) == 1:
                    x = next(iter(goods.values())); fixed = str(x["id"])
                    db.document("config/private").set({"tgChat": fixed}, merge=True)
                    db.collection("audit").add({"actor": "system", "actorName": "🤖 الفحص الآلي", "action": "settings", "target": "tgChat",
                                                "detail": f"تصحيح معرّف قناة التلگرام تلقائياً: «{x.get('title', '')}» (المعرّف القديم ما كان يشتغل، وهاي القناة الوحيدة اللي البوت مشرف بيها)", "at": firestore.SERVER_TIMESTAMP})
                    rep["fixed"] = {"from": chat, "to": fixed, "title": x.get("title", "")}
                elif not rep.get("webhook", {}).get("url"):   # نشوف القنوات اللي البوت شافها (بدون ما نأكّد أي تحديث — ما يأثر على النشر)
                    u = api("getUpdates", timeout=0, limit=100)
                    seen = {}
                    for x in u.get("result") or []:
                        m = x.get("channel_post") or x.get("edited_channel_post") or (x.get("my_chat_member") or {})
                        c = m.get("chat") or {}
                        if c.get("type") in ("channel", "supergroup"): seen[c["id"]] = {"id": c["id"], "title": c.get("title", ""), "username": c.get("username", "")}
                    rep["seenUpdates"] = list(seen.values())
            if fixed: ok("channel", True, "معرّف القناة ما كان يشتغل — تصحّح تلقائياً للقناة الوحيدة اللي البوت مشرف بيها ✓ (انسجل بسجل العمليات)")
            elif "err" in d: ok("channel", False, "معرّف القناة ما ينقرا — إما غلط أو البوت مو مضاف للقناة")
            elif d.get("status") == "administrator": ok("channel", False, "البوت مشرف بالقناة بس ما عنده صلاحية «نشر الرسائل»")
            else: ok("channel", False, "البوت مو مشرف بالقناة — لازم ينضاف «مشرف» وبصلاحية «نشر الرسائل»")
    if test: ok("testChat", bool(rep.get("testChatId")), "قناة التجربة شغّالة" if rep.get("testChatId") else "قناة التجربة: البوت ما يكدر ينشر بيها (مو ضروري)")
    # --- حساب الممثل (التنبيهات الخاصة) ---
    if not admin: ok("admin", False, "معرّف حسابك (chat id) فارغ بالإعدادات")
    else:
        a = api("getChat", chat_id=admin); ar = a.get("result") or {}
        rep["admin"] = {"ok": a.get("ok"), "type": ar.get("type"), "name": (ar.get("first_name", "") + " " + ar.get("last_name", "")).strip(), "username": ar.get("username", ""), "err": a.get("description", "")}
        ok("admin", a.get("ok"),
           "حسابك يستلم رسائل البوت" if a.get("ok") else "البوت ما يكدر يراسلك — افتح البوت بالتلگرام واضغط Start (أو معرّف حسابك غلط)")

# --- النسخة المشفّرة للتنبيهات (تشتغل حتى لو Firestore واقف) ---
def read_enc():
    try:
        j = json.load(open(ENC)); return json.loads(AESGCM(KEY).decrypt(base64.b64decode(j["n"]), base64.b64decode(j["c"]), AAD))
    except FileNotFoundError: return None
    except Exception as e: return {"bad": type(e).__name__}
cur = read_enc(); want = {"t": tok, "a": admin}
admin_ok = any(v["k"] == "admin" and v["ok"] for v in verdict) and any(v["k"] == "token" and v["ok"] for v in verdict)
if admin_ok and (not cur or cur.get("t") != tok or str(cur.get("a")) != admin):
    n = os.urandom(12); c = AESGCM(KEY).encrypt(n, json.dumps(want).encode(), AAD)
    if FILE_OUT:
        os.makedirs(FILE_OUT, exist_ok=True)
        json.dump({"v": 1, "n": base64.b64encode(n).decode(), "c": base64.b64encode(c).decode()}, open(os.path.join(FILE_OUT, "tg-alert.enc"), "w"))
    rep["enc"] = "updated"; print("🔐 نسخة التنبيهات المشفّرة: تتحدث")
else:
    rep["enc"] = "unchanged" if admin_ok else "skipped (admin unreachable)"; print("🔐 نسخة التنبيهات المشفّرة:", rep["enc"])

rep["verdict"] = verdict
if OUT:
    os.makedirs(OUT, exist_ok=True); json.dump(rep, open(os.path.join(OUT, "tg.json"), "w"), ensure_ascii=False, indent=1, default=str)
