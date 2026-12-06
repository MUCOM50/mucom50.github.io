# 🧱 يبني نسخة قواعد جديدة من المنشورة نفسها + ملف تبديلات (.github/rules/<spec>.json) — للاختبار على المحاكي قبل النشر.
#    مقفول بالبصمة: المنشور لازم يطابق spec.from بالضبط، والناتج (بعد إخفاء الإيميلات) لازم يطابق spec.to_redacted بالضبط.
#    الناتج ينكتب بملف مؤقت (RULES_OUT) والإيميل متبدّل بإيميل اختبار — ما ينحفظ بالمستودع وما ينطبع منه ولا سطر.
import json, os, re, sys, hashlib
from google.oauth2 import service_account
from google.auth.transport.requests import AuthorizedSession

EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
def norm(t): return "\n".join(l.rstrip() for l in t.replace("\r\n", "\n").strip().split("\n"))
def sha(t): return hashlib.sha256(norm(t).encode()).hexdigest()
def redact(t):
    t = norm(t); seen = []
    for e in EMAIL.findall(t):
        if e not in seen: seen.append(e)
    for i, e in enumerate(seen): t = t.replace(e, f"<email-{i + 1}>")
    return t
def apply(text, spec):
    new = norm(text)
    for i, r in enumerate(spec["replace"]):
        if new.count(r["old"]) != 1: raise SystemExit(f"block {i + 1} not found exactly once")
        new = new.replace(r["old"], r["new"])
    return new + "\n"

if __name__ == "__main__":
    ROOT = os.environ.get("GITHUB_WORKSPACE", ".")
    spec = json.load(open(os.path.join(ROOT, ".github/rules", os.environ.get("SPEC", "sec-v6") + ".json"), encoding="utf-8"))
    info = json.loads(os.environ["SA"]); pid = info["project_id"]
    ses = AuthorizedSession(service_account.Credentials.from_service_account_info(info, scopes=["https://www.googleapis.com/auth/firebase.readonly"]))
    rel = ses.get(f"https://firebaserules.googleapis.com/v1/projects/{pid}/releases/cloud.firestore", timeout=30).json()
    src = "\n".join(f.get("content", "") for f in ses.get(f"https://firebaserules.googleapis.com/v1/{rel['rulesetName']}", timeout=30).json().get("source", {}).get("files", []))
    h0 = sha(src)
    if h0 != spec["from"]:
        if sha(redact(src)) == spec["to_redacted"]: print("live = target already (nothing to build)"); new = src
        else: sys.exit(f"live rules are not the expected base ({h0[:12]}) — nothing built")
    else:
        new = apply(src, spec)
        if sha(redact(new)) != spec["to_redacted"]: sys.exit("built text does not match the expected fingerprint — nothing built")
    test = EMAIL.sub("owner@test.local", norm(new)) + "\n"
    open(os.environ["RULES_OUT"], "w").write(test)
    print(f"built OK: base {h0[:12]} → target (redacted) {spec['to_redacted'][:12]}, {test.count(chr(10))} lines — text not printed")
