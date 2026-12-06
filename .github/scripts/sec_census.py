# 🔎 فحص أمان للقراءة بس — أرقام مجمّعة وأسماء حقول بس (بدون أي اسم طالب، إيميل، أو قيمة مفتاح). النتيجة تتشفّر (seal.sh).
#   1) إعدادات الدخول (Firebase Auth): أي طرق دخول مفعّلة، الدومينات المسموحة
#   2) App Check + قيود مفاتيح الـ API (إذا الحساب يقدر يشوفها)
#   3) سلامة البيانات: صور/روابط مو بالشكل الصحيح (محاولات حقن قديمة؟)، أكواد مكررة، القائمة الرسمية، التبليغات العامة
#   4) الأسرار: config/private و config/ai — أسماء الحقول بس + فحوصات بدون ما تطلع القيمة:
#      رمز GitHub: نوعه، انتهاؤه، وهل يقدر يكتب كود (طلب مرفوض حتماً: ref بـ sha وهمي — ما ينكتب شي)
#      مفتاح Gemini: هل يشتغل من غير موقع المنصة (يعني مو مقيّد)
import json, os, re, hashlib, urllib.request, urllib.error
from datetime import datetime, timezone, timedelta
import firebase_admin
from firebase_admin import credentials, firestore
from google.oauth2 import service_account
from google.auth.transport.requests import AuthorizedSession

info = json.loads(os.environ["SA"]); pid = info["project_id"]
OUT = os.environ["OUT"]; os.makedirs(OUT, exist_ok=True)
rep = {"at": datetime.now(timezone.utc).isoformat(timespec="seconds")}
IMG = re.compile(r"^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$")
def http(url, method="GET", headers=None, data=None):
    req = urllib.request.Request(url, method=method, headers=headers or {}, data=data)
    try:
        with urllib.request.urlopen(req, timeout=20) as r: return r.status, dict(r.headers), r.read()[:4000]
    except urllib.error.HTTPError as e: return e.code, dict(e.headers), e.read()[:4000]
    except Exception as e: return 0, {}, str(e).encode()[:200]

ses = AuthorizedSession(service_account.Credentials.from_service_account_info(info, scopes=["https://www.googleapis.com/auth/cloud-platform"]))
def gget(url):
    try: r = ses.get(url, timeout=30); return r.status_code, (r.json() if r.headers.get("content-type", "").startswith("application/json") else {})
    except Exception as e: return 0, {"err": str(e)[:120]}

# ---------- 1) الدخول ----------
st, c = gget(f"https://identitytoolkit.googleapis.com/admin/v2/projects/{pid}/config")
if st == 200:
    si = c.get("signIn") or {}
    rep["auth"] = {"email": {k: (si.get("email") or {}).get(k) for k in ("enabled", "passwordRequired")},
                   "anonymous": (si.get("anonymous") or {}).get("enabled"), "phone": (si.get("phoneNumber") or {}).get("enabled"),
                   "allowDuplicateEmails": si.get("allowDuplicateEmails"), "authorizedDomains": c.get("authorizedDomains"),
                   "mfa": (c.get("mfa") or {}).get("state"), "emailPrivacy": (c.get("emailPrivacyConfig") or {}).get("enableImprovedEmailPrivacy"),
                   "signUpQuota": ((c.get("quota") or {}).get("signUpQuotaConfig") or {}).get("quota"), "blockingFunctions": bool((c.get("blockingFunctions") or {}).get("triggers"))}
else: rep["auth"] = {"error": st}
st, c = gget(f"https://identitytoolkit.googleapis.com/admin/v2/projects/{pid}/defaultSupportedIdpConfigs")
rep["idps"] = [{"id": x.get("name", "").split("/")[-1], "enabled": x.get("enabled")} for x in c.get("defaultSupportedIdpConfigs", [])] if st == 200 else {"error": st}

# ---------- 2) App Check + مفاتيح الـ API ----------
st, c = gget(f"https://firebaseappcheck.googleapis.com/v1/projects/{pid}/services")
rep["appCheck"] = [{"service": s.get("name", "").split("/")[-1], "mode": s.get("enforcementMode")} for s in c.get("services", [])] if st == 200 else {"error": st}
st, c = gget(f"https://firebaseappcheck.googleapis.com/v1/projects/{pid}/apps/-/recaptchaV3Config")
rep["appCheckRecaptcha"] = st
st, c = gget(f"https://apikeys.googleapis.com/v2/projects/{pid}/locations/global/keys")
rep["apiKeys"] = [{"name": k.get("displayName"), "referrers": ((k.get("restrictions") or {}).get("browserKeyRestrictions") or {}).get("allowedReferrers"),
                   "android": bool((k.get("restrictions") or {}).get("androidKeyRestrictions")),
                   "apis": [t.get("service") for t in ((k.get("restrictions") or {}).get("apiTargets") or [])]} for k in c.get("keys", [])] if st == 200 else {"error": st}

# ---------- 3) البيانات ----------
firebase_admin.initialize_app(credentials.Certificate(info)); db = firestore.client()
pub = db.document("config/public").get().to_dict() or {}
rep["public"] = {"requireApproval": pub.get("requireApproval"), "keys": sorted(pub.keys()), "qvKeys": len(pub.get("qv") or {}),
                 "qvNonInt": sum(1 for v in (pub.get("qv") or {}).values() if not isinstance(v, int)), "approxBytes": len(json.dumps(pub, default=str))}
users = [(d.id, d.to_dict() or {}) for d in db.collection("users").stream()]
byrole = {}
for _, u in users: k = f"{u.get('role', '?')}/{u.get('status', '?')}"; byrole[k] = byrole.get(k, 0) + 1
codes = {}
for uid, u in users:
    if u.get("status") == "approved" and u.get("code"): codes.setdefault(str(u["code"]).upper(), []).append(uid)
roster = {d.id: (d.to_dict() or {}) for d in db.collection("roster").stream()}
alive = {uid for uid, _ in users}
appr_students = [(uid, u) for uid, u in users if u.get("status") == "approved" and u.get("role") in ("student", "leader")]
rep["users"] = {"total": len(users), "byRoleStatus": byrole, "dupApprovedCodes": sum(1 for v in codes.values() if len(v) > 1),
                "approvedStudentsNoCode": sum(1 for _, u in appr_students if not u.get("code")),
                "approvedStudentsCodeNotInRoster": sum(1 for _, u in appr_students if u.get("code") and u["code"] not in roster),
                "approvedStudentsRosterClaimMismatch": sum(1 for uid, u in appr_students if u.get("code") in roster and roster[u["code"]].get("claimedBy") != uid),
                "withPerms": sum(1 for _, u in users if u.get("perms")), "nameWithMarkup": sum(1 for _, u in users if re.search(r"[<>\"']", str(u.get("name", ""))))}
rep["roster"] = {"total": len(roster), "claimedLive": sum(1 for r in roster.values() if r.get("claimedBy") in alive),
                 "unclaimed": sum(1 for r in roster.values() if not r.get("claimedBy") or r.get("claimedBy") not in alive),
                 "staffRows": sum(1 for r in roster.values() if r.get("role", "student") != "student"),
                 "staffRowsUnclaimed": sum(1 for r in roster.values() if r.get("role", "student") != "student" and r.get("claimedBy") not in alive)}
anns = [(d.id, d.to_dict() or {}) for d in db.collection("announcements").stream()]
rep["announcements"] = {"total": len(anns), "public": sum(1 for _, a in anns if a.get("public")),
                        "allNotPublic": sum(1 for _, a in anns if a.get("target") == "all" and not a.get("public")),
                        "linksNotHttps": sum(1 for _, a in anns for l in (a.get("links") or []) if not re.search(r"(^|\|)\s*https://\S+\s*$", str(l)))}
def badimgs(col, field):
    n = bad = 0; ids = []
    for d in db.collection(col).select([field]).stream():
        n += 1; v = (d.to_dict() or {}).get(field)
        if not (isinstance(v, str) and IMG.match(v)): bad += 1; ids.append(d.id) if len(ids) < 20 else None
    return {"docs": n, "notImage": bad, "ids": ids}
rep["images"] = {c: badimgs(c, f) for c, f in (("nimg", "d"), ("hubpicd", "d"), ("hubpics", "t"), ("annimg", "d"))}
nc = nbad = 0; bad_ids = []
for d in db.collection_group("contribs").stream():
    x = d.to_dict() or {}; nc += 1
    if x.get("url") and not str(x["url"]).startswith("https://"): nbad += 1; bad_ids.append(d.reference.path.split("/")[1]) if len(bad_ids) < 20 else None
rep["contribs"] = {"docs": nc, "urlNotHttps": nbad, "lectures": bad_ids}
qb = qbig = qodd = 0
for d in db.collection("qbank").stream():
    for q in (d.to_dict() or {}).get("qs") or []:
        qb += 1; o = q.get("o") or []
        if any(not isinstance(x, str) for x in o): qodd += 1
        elif any(len(x) > 500 for x in o): qbig += 1
rep["qbank"] = {"questions": qb, "optionsOver500": qbig, "optionsNotString": qodd}
since = datetime.now(timezone.utc) - timedelta(days=7)
rep["diag7d"] = db.collection("diag").where("at", ">=", since).count().get()[0][0].value
rep["subq"] = db.collection("subq").count().get()[0][0].value

# ---------- 4) الأسرار (بدون قيم) ----------
priv = db.document("config/private").get().to_dict() or {}
ai = db.document("config/ai").get().to_dict() or {}
def shape(d):
    out = {}
    for k, v in d.items():
        if isinstance(v, dict): out[k] = shape(v)
        elif isinstance(v, str): out[k] = ("set" if v.strip() else "empty") + (f":{len(v.strip())}" if v.strip() else "")
        else: out[k] = type(v).__name__
    return out
rep["privateShape"] = shape(priv); rep["aiShape"] = shape(ai)
tok = str(priv.get("ghDispatch") or "").strip()
if tok:
    print(f"::add-mask::{tok}")
    H = {"Authorization": f"Bearer {tok}", "Accept": "application/vnd.github+json", "User-Agent": "mucom50-sec-census"}
    s1, h1, _ = http("https://api.github.com/repos/MUCOM50/mucom50.github.io", headers=H)
    s2, _, b2 = http("https://api.github.com/user/repos?per_page=100", headers=H)
    try: repos = [r.get("full_name") for r in json.loads(b2)] if s2 == 200 else s2
    except Exception: repos = "?"
    # طلب مرفوض حتماً (sha وهمي): 422 = الرمز يقدر يكتب كود بالمستودع، 403/404 = ما يقدر
    s3, _, _ = http("https://api.github.com/repos/MUCOM50/mucom50.github.io/git/refs", method="POST", headers={**H, "Content-Type": "application/json"},
                    data=json.dumps({"ref": "refs/heads/__sec_probe_never_created", "sha": "0" * 40}).encode())
    rep["ghDispatch"] = {"kind": "fine-grained" if tok.startswith("github_pat_") else ("classic" if tok.startswith("ghp_") else "other"),
                         "repoRead": s1, "expires": h1.get("github-authentication-token-expiration") or h1.get("GitHub-Authentication-Token-Expiration"),
                         "classicScopes": h1.get("x-oauth-scopes") or h1.get("X-OAuth-Scopes"), "reposVisible": repos,
                         "canWriteCode": {422: True, 403: False, 404: False}.get(s3, s3)}
def gkeys(d, path=""):
    for k, v in d.items():
        if isinstance(v, dict): yield from gkeys(v, f"{path}{k}.")
        elif isinstance(v, str) and re.fullmatch(r"AIza[0-9A-Za-z_-]{30,}", v.strip()): yield f"{path}{k}", v.strip()
rep["geminiKeys"] = {}
for where, key in gkeys(ai):
    print(f"::add-mask::{key}")
    u = f"https://generativelanguage.googleapis.com/v1beta/models?pageSize=1&key={key}"
    s_no, _, _ = http(u, headers={"User-Agent": "census"})
    s_ok, _, _ = http(u, headers={"User-Agent": "census", "Referer": "https://mucom50.github.io/"})
    rep["geminiKeys"][where] = {"fromOtherSites": s_no, "fromPlatform": s_ok, "restrictedByReferrer": s_no in (401, 403) and s_ok == 200}
try: fb_key = json.load(open(os.path.join(os.environ.get("GITHUB_WORKSPACE", "."), "__/firebase/init.json"))).get("apiKey", "")
except Exception: fb_key = ""   # مفتاح الويب العام (__/firebase/init.json — عام بطبيعته؛ السؤال: هل هو مقيّد بموقع المنصة؟)
s_no, _, _ = http(f"https://firestore.googleapis.com/v1/projects/{pid}/databases/(default)/documents/config/public?key={fb_key}", headers={"User-Agent": "census"})
rep["firebaseWebKeyFromOtherSites"] = s_no
json.dump(rep, open(os.path.join(OUT, "census.json"), "w"), ensure_ascii=False, indent=1, default=str)
print("security census done — sealed, nothing printed")
