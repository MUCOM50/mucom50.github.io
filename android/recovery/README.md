# 🔐 استرجاع مفتاح توقيع تطبيق الأندرويد — Signing key recovery

مفتاح توقيع التطبيق (`keystore`) هو اللي يثبت إن أي تحديث للتطبيق صادر من MUCOM 50. بدونه، النسخ الجديدة ما تتثبت فوق القديمة.

النسخة اليومية منه مشفّرة بـ `android/keystore.enc` (يفكها GitHub Actions من سر `FIREBASE_SA`).
وهذا المجلد يحتوي **نسخة احتياطية ثانية مستقلة** تنفتح فقط بـ **رمز الاسترجاع** اللي عند ممثل الدفعة —
حتى لو تغيّر سر `FIREBASE_SA` أو انحذف، المفتاح ما يضيع.

| الملف | شنو هو |
|---|---|
| `recovery-pub.pem` | المفتاح العام — GitHub يشفّر بيه النسخة الاحتياطية (ما يفك شي) |
| `recovery-key.p8.pem` | المفتاح الخاص، مشفّر برمز الاسترجاع (AES-256 + PBKDF2-SHA512 ×1,000,000) |
| `keystore-backup.key` | مفتاح AES عشوائي مشفّر بـ RSA-OAEP-SHA256 |
| `keystore-backup.bin` | `ks.jks` + `ks.pass` مشفّرة بـ AES-256 |

## الاسترجاع (يحتاج رمز الاسترجاع فقط)

```bash
cd android/recovery
umask 077
printf '%s' 'XXXX-XXXX-XXXX-XXXX-XXXX-XXXX' > /tmp/code.txt          # رمز الاسترجاع
openssl pkey -in recovery-key.p8.pem -passin file:/tmp/code.txt -out /tmp/priv.pem
openssl pkeyutl -decrypt -inkey /tmp/priv.pem -pkeyopt rsa_padding_mode:oaep -pkeyopt rsa_oaep_md:sha256 \
  -in keystore-backup.key -out /tmp/aes.key
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass file:/tmp/aes.key -in keystore-backup.bin -out /tmp/bundle.tar
mkdir -p /tmp/restored && tar -C /tmp/restored -xf /tmp/bundle.tar      # ks.jks + ks.pass
keytool -list -v -keystore /tmp/restored/ks.jks -storepass "$(cat /tmp/restored/ks.pass)" | grep SHA256
# لازم تطلع: 8B:09:A7:19:12:F8:D7:99:68:1C:D4:CD:0C:BC:9A:75:06:76:74:D8:B4:0A:38:4D:CD:99:30:03:8B:6A:22:B6
shred -u /tmp/code.txt /tmp/priv.pem /tmp/aes.key /tmp/bundle.tar
```

بعدها يتشفّر المفتاح من جديد بالسر الجديد ويحل محل `android/keystore.enc`.

> ⚠️ رمز الاسترجاع + هذا المجلد = مفتاح التوقيع. الرمز ما ينكتب بالريبو ولا يندز لأحد.
