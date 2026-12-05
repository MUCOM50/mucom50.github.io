# 🔎 أي نسخة من قواعد Firestore منشورة هسة؟ يقارن البصمة بس (محتوى القواعد ما يطلع من السيرفر)
import json, os, hashlib
from google.oauth2 import service_account
from google.auth.transport.requests import AuthorizedSession
KNOWN = {
    "dbbd87747ae53977dad4dff00f417435a6358c43d89cdebfdb53f9bbbc0b3816": "v1 — نسخة الزون (قبل تشديد الدوري)",
    "cfe1e246139dda10541f99a766d92314a65f559a2164bce747aaedbdc45f1cc6": "v2 — الدوري مشدّد (بدون سجل الطالب)",
    "11f6d1759f94c2e5a77aa60298470364395e619ea704ab1984405a4e0761bda8": "v3 ✅ — الدوري مشدّد + سجل لكل طالب",
}
info = json.loads(os.environ["SA"]); pid = info["project_id"]
ses = AuthorizedSession(service_account.Credentials.from_service_account_info(info, scopes=["https://www.googleapis.com/auth/firebase.readonly"]))
rel = ses.get(f"https://firebaserules.googleapis.com/v1/projects/{pid}/releases/cloud.firestore", timeout=30)
if rel.status_code != 200: raise SystemExit(f"release: {rel.status_code} {rel.text[:200]}")
R = rel.json(); rs = ses.get(f"https://firebaserules.googleapis.com/v1/{R['rulesetName']}", timeout=30).json()
src = "\n".join(f.get("content", "") for f in rs.get("source", {}).get("files", []))
norm = "\n".join(l.rstrip() for l in src.replace("\r\n", "\n").strip().split("\n"))
h = hashlib.sha256(norm.encode()).hexdigest()
out = {"live": KNOWN.get(h, "نسخة غير معروفة (مو وحدة من نسخنا)"), "sha": h[:16], "updated": R.get("updateTime"),
       "hasLeague": "match /league/{wk}" in src, "hasLeagueMember": "match /m/{u}" in src, "lines": src.count("\n") + 1}
print(json.dumps(out, ensure_ascii=False))
