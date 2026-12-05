#!/usr/bin/env python3
"""🛡️ بوابة أمان التطبيق: تفحص الـ APK الموقّع قبل النشر. أي مخالفة = ما ينشر.
usage: apk_gate.py manifest.xml apksigner-verify.txt expected_cert_sha256"""
import sys, re, xml.etree.ElementTree as ET
A = "{http://schemas.android.com/apk/res/android}"
man, ver, want = sys.argv[1], sys.argv[2], sys.argv[3].lower().replace(":", "")
# apkanalyzer يطبع "&" بدون escape داخل القيم — نصلّحها قبل القراءة
txt = re.sub(r"&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)", "&amp;", open(man, encoding="utf-8").read())
root = ET.fromstring(txt); app = root.find("application"); bad = []; rep = []
def chk(name, ok, detail=""):
    rep.append(("✅" if ok else "❌") + " " + name + (f" — {detail}" if detail else ""))
    if not ok: bad.append(name)

# 1) الصلاحيات: الإشعارات فقط (+ صلاحية حماية داخلية من androidx بمستوى signature)
perms = sorted(p.get(A + "name") for p in root.iter("uses-permission"))
allowed = {"android.permission.POST_NOTIFICATIONS", "com.mucom50.app.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION"}
chk("الصلاحيات (الإشعارات فقط، بدون إنترنت)", set(perms) <= allowed and "android.permission.INTERNET" not in perms, ", ".join(perms) or "none")
for p in root.iter("permission"):
    if p.get(A + "name", "").startswith("com.mucom50.app."):
        chk(f"صلاحية داخلية محمية ({p.get(A + 'name').split('.')[-1]})", p.get(A + "protectionLevel") in ("signature", "0x2", "2"), p.get(A + "protectionLevel"))

# 2) إعدادات التطبيق
chk("مو debuggable", app.get(A + "debuggable") not in ("true", "0xffffffff", "-1"))
chk("مو testOnly", app.get(A + "testOnly") not in ("true",))
chk("النسخ الاحتياطي مسدود", app.get(A + "allowBackup") in ("false", "0x0", "0"))
chk("ممنوع http غير مشفّر", app.get(A + "usesCleartextTraffic") in ("false", "0x0", "0") and app.get(A + "networkSecurityConfig") is not None)
sdk = root.find("uses-sdk")
mn, tg = int(sdk.get(A + "minSdkVersion")), int(sdk.get(A + "targetSdkVersion"))
chk("minSdk ≥ 24 (بدون Janus)", mn >= 24, str(mn)); chk("targetSdk ≥ 35", tg >= 35, str(tg))

# 3) المكوّنات المكشوفة لبقية التطبيقات
OK_EXPORTED = {"com.google.androidbrowserhelper.trusted.LauncherActivity", "com.google.androidbrowserhelper.trusted.DelegationService"}
SYS_PERMS = {"android.permission.DUMP", "android.permission.BIND_JOB_SERVICE"}
exp = []
for tag in ("activity", "activity-alias", "service", "receiver", "provider"):
    for c in app.iter(tag):
        name = c.get(A + "name"); e = c.get(A + "exported")
        is_exp = e in ("true", "0xffffffff", "-1") or (e is None and c.find("intent-filter") is not None)
        if not is_exp: continue
        exp.append(name.split(".")[-1])
        if tag == "provider": chk(f"provider مكشوف: {name}", False); continue
        if name in OK_EXPORTED: continue
        chk(f"مكوّن مكشوف ({name.split('.')[-1]}) لازم يكون محمي بصلاحية نظام", c.get(A + "permission") in SYS_PERMS, c.get(A + "permission") or "بدون حماية!")
chk("المكوّنات المكشوفة", True, ", ".join(exp))

# 4) الروابط: نطاق المنصة فقط
la = [c for c in app.iter("activity") if c.get(A + "name", "").endswith("LauncherActivity")][0]
url = [m.get(A + "value") for m in la.iter("meta-data") if m.get(A + "name", "").endswith("DEFAULT_URL")][0]
chk("الرابط الأساسي https://mucom50.github.io", url.startswith("https://mucom50.github.io/"), url)
hosts = {d.get(A + "host") for d in la.iter("data") if d.get(A + "host")}
chk("الروابط المقبولة: mucom50.github.io فقط", hosts == {"mucom50.github.io"}, ", ".join(sorted(hosts)))

# 5) التوقيع
v = open(ver).read()
chk("توقيع v2", "Verified using v2 scheme (APK Signature Scheme v2): true" in v)
chk("توقيع v3 (يسمح بتدوير المفتاح مستقبلاً)", "Verified using v3 scheme (APK Signature Scheme v3): true" in v)
chk("بدون توقيع v1 القديم", "Verified using v1 scheme (JAR signing): false" in v)
digs = set(re.findall(r"certificate SHA-256 digest: ([0-9a-f]{64})", v))
chk("بصمة الشهادة = مفتاح MUCOM 50 الرسمي", digs == {want}, ", ".join(sorted(digs)) or "?")
chk("موقّع واحد فقط", "Number of signers: 1" in v)

print("\n".join(rep))
if bad:
    print(f"\n⛔ {len(bad)} مخالفة — النشر موقوف"); sys.exit(1)
print("\n🛡️ كل الفحوصات نجحت")
