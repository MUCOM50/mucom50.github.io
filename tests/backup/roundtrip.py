# 🧪 نسخ ثم استرجاع كامل على محاكي Firestore ببيانات وهمية — يتأكد إن كل وثيقة ترجع مثل ما كانت بالضبط
import os, sys, json, subprocess, datetime, tempfile, shutil
from datetime import timezone
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", ".github", "scripts"))
import fsbackup as B
from google.cloud import firestore
from google.auth.credentials import AnonymousCredentials
A = lambda p: firestore.Client(project=p, credentials=AnonymousCredentials())
src, dst = A("demo-bk"), A("demo-bk2")
now = datetime.datetime.now(timezone.utc); old = now - datetime.timedelta(days=5)
src.document("config/public").set({"piVer": 5, "requireApproval": True})
src.document("users/u1").set({"name": "طالب تجريبي", "at": now, "ref": src.document("roster/A01"), "m": {"x": [1, 2, {"y": "z"}]}, "geo": firestore.GeoPoint(33.3, 44.4), "b": b"\x00\x01"})
src.document("users/u1/done/l1").set({"at": now})
src.document("users/u1/tokens/t1").set({"at": now, "ua": "x"})
src.document("roster/A01").set({"name": "طالب تجريبي", "subgroup": "A1"})
src.document("personalInfo/s1").set({"v": now, "title": "نتيجة جديدة"}); src.document("personalInfo/s1/rows/A01").set({"g": 95})
src.document("personalInfo/s2").set({"v": old, "title": "نتيجة قديمة"}); src.document("personalInfo/s2/rows/A01").set({"g": 80})
src.document("league/2026-11-29").set({"A3": 600, "A": 600}); src.document("league/2026-11-29/m/u1").set({"t": 600, "at": now})
src.document("audit/a1").set({"action": "x", "at": now})
src.document("announcements/n1").set({"title": "t"}); src.document("announcements/n1/reads/u1").set({"at": now})
src.document("announcements/n1/surprise/s").set({"k": "قسم فرعي جديد ما نعرفه"})
for i in range(6): src.document(f"hubpicd/h{i}").set({"d": "x" * 900_000, "uid": "u1"})

tmp = tempfile.mkdtemp(); os.chdir(tmp)
subprocess.run(["openssl", "genpkey", "-algorithm", "RSA", "-pkeyopt", "rsa_keygen_bits:3072", "-out", "priv.pem"], check=True, capture_output=True)
subprocess.run(["openssl", "rsa", "-in", "priv.pem", "-pubout", "-out", "pub.pem"], check=True, capture_output=True)
open("code.txt", "w").write("TEST-CODE-1234")
subprocess.run(["openssl", "pkcs8", "-topk8", "-v2", "aes-256-cbc", "-in", "priv.pem", "-out", "rec.p8.pem", "-passout", "file:code.txt"], check=True)
os.environ.update(BK_REC_PUB=os.path.abspath("pub.pem"), BK_REC_KEY=os.path.abspath("rec.p8.pem"), BK_FAKE_SA='{"fake":"sa"}', BK_PROJECT="demo-bk")
fails = 0
def ok(name, cond, extra=""):
    global fails; fails += 0 if cond else 1; print(("✅ " if cond else "❌ ") + name + (f" — {extra}" if extra else ""))

wk, man = B.backup("weekly", "out")
ok("نسخة أسبوعية فيها كلشي (21 وثيقة)", man["docs"] == 21, f"{man['docs']} وثيقة")
ok("اكتشف القسم الفرعي الجديد تلقائياً", any("surprise" in u for u in man["unknownGroups"]), ", ".join(man["unknownGroups"]))
dy, mand = B.backup("daily", "out_d")
ok("اليومية: الدرجات بس للنتيجة اللي تغيّرت", mand["rowsSets"] == ["s1"], str(mand["rowsSets"]))
ok("اليومية تتخطى الثقيل (سجل/صور/قراءات)", {"audit", "hubpicd", "*/reads", "*/done", "*/tokens"} <= set(mand["skipped"]), ", ".join(mand["skipped"]))
m1, r1 = B.open_bundle(wk, use_sa=True); ok("تنفك بمفتاح GitHub (السر)", m1["docs"] == man["docs"]); os.remove(r1)
m2, r2 = B.open_bundle(wk, code_file="code.txt"); ok("تنفك برمز الاسترجاع", m2["docs"] == man["docs"]); os.remove(r2)
open("bad.txt", "w").write("WRONG-CODE")
try: B.open_bundle(wk, code_file="bad.txt"); ok("رمز غلط ينرفض", False)
except Exception: ok("رمز غلط ينرفض", True)
# تلاعب بالملف
import tarfile
t = tempfile.mkdtemp(); tarfile.open(wk).extractall(t, filter="data"); b = bytearray(open(f"{t}/data.bin", "rb").read()); b[100] ^= 0xFF; open(f"{t}/data.bin", "wb").write(bytes(b))
with tarfile.open("tampered.tar", "w") as x:
    for fn in ["manifest.json", "data.bin", "key.rec", "key.ci"]: x.add(f"{t}/{fn}", arcname=fn)
try: B.open_bundle("tampered.tar", use_sa=True); ok("ملف متلاعب بيه ينرفض", False)
except BaseException: ok("ملف متلاعب بيه ينرفض", True)
# تجربة بدون كتابة
todo = B.restore(wk, use_sa=True, project="demo-bk2"); ok("التجربة ما كتبت شي", not list(dst.collection("users").stream()))
# استرجاع حقيقي لمشروع فاضي ومقارنة كل وثيقة
B.restore(wk, apply=True, use_sa=True, project="demo-bk2")
def dump(db):
    out = {}
    def walk(col):
        for d in col.stream():
            v = d.to_dict(); out[d.reference.path] = json.dumps(B.enc(v), sort_keys=True, ensure_ascii=False)
            for sc in d.reference.collections(): walk(sc)
    for c in db.collections(): walk(c)
    return out
a, z = dump(src), dump(dst)
diff = [k for k in set(a) | set(z) if a.get(k) != z.get(k)]
ok("الاسترجاع رجّع كل وثيقة مثل ما كانت (أنواع + أقسام فرعية + صور كبيرة)", not diff and len(a) == len(z), f"{len(a)} وثيقة" + (f" | اختلاف: {diff[:5]}" if diff else ""))
# استرجاع جزئي
dst.document("users/u1").set({"name": "تخرّب"}); B.restore(wk, only={"users"}, prefix="users/u1", apply=True, use_sa=True, project="demo-bk2")
ok("استرجاع وثيقة وحدة بس", dst.document("users/u1").get().to_dict()["name"] == "طالب تجريبي")
shutil.rmtree(tmp, ignore_errors=True)
print("\n🛡️ النسخ والاسترجاع شغالين" if not fails else f"\n⛔ {fails} فحص فشل"); sys.exit(1 if fails else 0)
