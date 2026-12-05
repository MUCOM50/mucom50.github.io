# 📱 تطبيق الأندرويد — التصميم الأمني وطريقة الإصدار

**الرابط الرسمي الوحيد:** https://mucom50.github.io/app/mucom50.apk
**الحزمة:** `com.mucom50.app` · **بصمة الشهادة (SHA-256):**
`8B:09:A7:19:12:F8:D7:99:68:1C:D4:CD:0C:BC:9A:75:06:76:74:D8:B4:0A:38:4D:CD:99:30:03:8B:6A:22:B6`

## شنو التطبيق
Trusted Web Activity (androidbrowserhelper): يفتح المنصة بـ Chrome بملء الشاشة. Chrome يوثّق التطبيق عن طريق
`/.well-known/assetlinks.json` — أي نسخة بتوقيع ثاني يطلع بيها شريط الرابط (تنكشف).

## الحماية داخل التطبيق
- صلاحية واحدة فقط: الإشعارات. **ماكو INTERNET** (Chrome هو اللي يتصل).
- androidbrowserhelper 2.8.0: يرفض أي رابط من تطبيقات ثانية إذا مو من `mucom50.github.io`.
- لا نسخ احتياطي ولا نقل بيانات، لا http، minSdk 24 (توقيع v2 — بدون Janus)، targetSdk 35، R8.
- المكوّنات المكشوفة: LauncherActivity + DelegationService (تتحقق من المتصل) + ProfileInstallReceiver (محمي بـ DUMP).

## الإصدار (`.github/workflows/android.yml`) — يشتغل بس إذا تغيّر `android/**`
1. **build** — بدون أسرار، قراءة فقط، Gradle wrapper ببصمة رسمية (والـ jar يتطابق مع قائمة Gradle الرسمية).
2. **sign** — فك المفتاح + التوقيع (v2+v3) بدون أي action خارجي، ثم `apk_gate.py`: أي مخالفة = توقف.
3. **test** — نفس الملف (بصمة sha256) على محاكي أندرويد 13 و14: فتح، توثيق ملء الشاشة، رفض رابط غريب، قبول `/hx/`، صفر crash.
   **test-extra** — أندرويد 15 و16 للمعلومات.
4. **publish** — يتأكد إن الملف هو نفسه اللي انفحص، وينشر `app/` و`assetlinks.json` بس.
5. **report** — كل السجلات **مشفّرة** بـ `.github/ci-results-pub.pem` وتنحفظ بفرع `ci/android-build`.

كل actions مثبّتة على commit SHA. ما ينسوى مفتاح جديد تلقائياً أبداً.

## المفاتيح
- `android/keystore.enc` — مفتاح التوقيع، مشفّر بمفتاح مشتق من سر `FIREBASE_SA` (لا تبدّل السر بدون ما تعيد تشفير المفتاح).
- `android/recovery/` — نسخة احتياطية مستقلة تنفك **برمز الاسترجاع** فقط (عند ممثل الدفعة). الخطوات بـ `android/recovery/README.md`.
- نتائج الفحص: المفتاح الخاص لـ `ci-results-pub.pem` ما محفوظ بأي مكان دائم. لقراءة النتائج بجلسة جديدة:
  سوّي زوج مفاتيح RSA جديد، بدّل `.github/ci-results-pub.pem` بالعام، واحتفظ بالخاص عندك.
