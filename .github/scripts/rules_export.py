# 🔐 نسخة مشفّرة من القواعد المنشورة (Firestore + Storage إذا موجودة) — للمراجعة الأمنية بس
# صلاحية قراءة فقط. الإيميلات تنشال (تصير <email-1>…) قبل التشفير، وما ينطبع ولا سطر قواعد بالـ log.
# التقرير يتشفّر بـ .github/ci-results-pub.pem (seal.sh) وينفك بس بالمفتاح الخاص عند اللي بدّل المفتاح العام.
import json, os, re, hashlib
from google.oauth2 import service_account
from google.auth.transport.requests import AuthorizedSession

info = json.loads(os.environ["SA"]); pid = info["project_id"]
ses = AuthorizedSession(service_account.Credentials.from_service_account_info(info, scopes=["https://www.googleapis.com/auth/firebase.readonly"]))
API = "https://firebaserules.googleapis.com/v1"
OUT = os.environ["OUT"]; os.makedirs(OUT, exist_ok=True)
EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")

def norm(t): return "\n".join(l.rstrip() for l in t.replace("\r\n", "\n").strip().split("\n"))
r = ses.get(f"{API}/projects/{pid}/releases", params={"pageSize": 50}, timeout=30)
if r.status_code != 200: raise SystemExit(f"releases: {r.status_code}")
meta, emails = [], []
for rel in r.json().get("releases", []):
    name = rel["name"].split("/releases/", 1)[1]
    rs = ses.get(f"{API}/{rel['rulesetName']}", timeout=30)
    if rs.status_code != 200: meta.append({"release": name, "error": rs.status_code}); continue
    src = norm("\n".join(f.get("content", "") for f in rs.json().get("source", {}).get("files", [])))
    for e in EMAIL.findall(src):
        if e not in emails: emails.append(e)
    red = src
    for i, e in enumerate(emails): red = red.replace(e, f"<email-{i + 1}>")
    fn = re.sub(r"[^A-Za-z0-9._-]+", "_", name) + ".rules"
    open(os.path.join(OUT, fn), "w").write(red)
    meta.append({"release": name, "file": fn, "updated": rel.get("updateTime"), "lines": src.count("\n") + 1,
                 "sha": hashlib.sha256(src.encode()).hexdigest(), "sha_redacted": hashlib.sha256(red.encode()).hexdigest()})
json.dump({"project": pid, "emails_redacted": len(emails), "releases": meta}, open(os.path.join(OUT, "meta.json"), "w"), indent=1)
print(f"exported {len(meta)} release(s), {len(emails)} email(s) redacted — sealed, nothing printed")
