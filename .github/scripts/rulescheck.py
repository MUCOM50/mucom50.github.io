# فحص مؤقت: هل نسخة القواعد عندي نفس المنشورة؟ (يطبع بصمة وأسماء المسارات بس — بدون محتوى)
import os, json, hashlib, re
from google.oauth2 import service_account
from google.auth.transport.requests import AuthorizedSession
info = json.loads(os.environ["SA"])
cr = service_account.Credentials.from_service_account_info(info, scopes=["https://www.googleapis.com/auth/cloud-platform"])
s = AuthorizedSession(cr); p = info["project_id"]
r = s.get(f"https://firebaserules.googleapis.com/v1/projects/{p}/releases/cloud.firestore", timeout=30)
print("release", r.status_code)
if r.status_code == 200:
    rs = r.json()["rulesetName"]; print("updated", r.json().get("updateTime"))
    r2 = s.get(f"https://firebaserules.googleapis.com/v1/{rs}", timeout=30); print("ruleset", r2.status_code)
    src = r2.json()["source"]["files"][0]["content"]
    norm = "\n".join(l.rstrip() for l in src.strip().splitlines())
    print("sha", hashlib.sha256(norm.encode()).hexdigest()[:16], "lines", len(norm.splitlines()))
    for l in norm.splitlines():
        m = re.match(r"\s*match\s+(/\S+)", l)
        if m: print("M", m.group(1))
    print("has diag:", "match /diag" in src)
else:
    print(r.text[:300])
