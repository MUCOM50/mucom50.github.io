# 🚚 نقل المنصة إلى mucom50.whitecoatclub.org

> 🏛️ **العنوان (حسن 19/12):** White Coat Club هي المنصة الأم على `whitecoatclub.org` (مستودع `MUCOM50/whitecoatclub`)، وMUCOM 50 نسخة الدفعة ← عنوانها الجديد **`mucom50.whitecoatclub.org`**. `whitecoatclub.org` و`www` صاروا موقع ثاني: ما ينحطون على مستودع `www`، وأداة النقل والدخول ما يوثقون بيهم (`NEWS` بـ `js/move.js`، `AUTH_HOSTS` بـ `js/data.js`).

حسن حجز `whitecoatclub.org` (Porkbun، 18/12). النقل الفعلي **بعد 23/1** (بعد امتحانات نصف السنة)، وأي تغيير بكارت موافقة من حسن.
نفس الكود ونفس Firebase ونفس الحسابات — يتغيّر العنوان بس. صاحب الخطة: 🏛️ «المنصة» (والأمان والصلاحيات تمر على 🔒).

## الفكرة بسطرين
- بيانات التلفون (دفتري، التقدّم، التحميلات) مربوطة بالعنوان. بالجديد تبدي فارغة ← `js/move.js` ينقلها بدوسة، من صفحة لصفحة بنفس التلفون، وما تطلع منه.
- العنوان القديم **ما ينطفي**: يبقى «جسر» ينقل بيانات الطالب ويحوّله للجديد. لهذا الجديد ينشر من **مستودع ثاني** `MUCOM50/www`.

## ليش مستودع ثاني (أهم قرار)
إذا انحط الدومين على هالمستودع، GitHub يحوّل كل `mucom50.github.io` للجديد وحده، وهذا يكسر شيئين:
1. **النقل:** البيانات بالقديم تحتاج كود يشتغل على القديم حتى تطلع. بعد التحويل ماكو كود هناك ← بيانات الطالب تضيع.
2. **التطبيق المحفوظ:** الـ service worker الحالي يتبع التحويل (`fetch` لعنوان ثاني)، والمتصفح يرفض هيچ رد للصفحة ← «خطأ شبكة» بدل المنصة.

فالقديم يبقى ينشر من هنا مثل هسة، والجديد ينشر من `MUCOM50/www` بنفس الملفات: يسحب آخر نسخة عبرت الفحص كل ربع ساعة (القالب `.github/move/www.yml` — بلا أسرار).

## أداة النقل (`js/move.js` + الصفحة `/move/`) — مبنية ومفحوصة (رحلة `move`)
- **ينتقل:** القواعد المحلية `mucom50-*` (دفتري والدفاتر `mucom50-reader`، صفحات الملازم `mucom50-ai`، `mucom50-mine`) · `localStorage` `mucom50.*` · التحميلات `mucom50-data` و`mucom50-off-v1` (بنفس المسار بالجديد).
- **ما ينتقل:** جلسة الدخول (يدخل بـ Google بالجديد) والرموز (`gtok`…) وملفات المنصة نفسها (`mucom50-vNNN`، الخطوط) وأي ملف ينفّذ (JS/HTML/CSS/SVG) — حتى ملف نسخة مصنوع ما يدخل منه شي خطر.
- **ما يكتب فوق:** اللي موجود بالجديد يبقى (`add` بس)، والقاعدة الموجودة ما تترقّى.
- **الطرق:** (1) القديم يفتح الجديد ويرسل (`send`) · (2) الجديد يفتح القديم ويسحب (`pull`) · (3) ملف نسخة `.wcc` (تطبيق الشاشة الرئيسية بالآيفون مفصول عن سفاري — هذا طريقه).
- **الأمان:** كل طرف يقبل بس من عنوان المنصة الثاني (`OLD` ↔ `NEW`/`TEST` بس) ويا رمز مرة وحدة، والبيانات تروح لعنوان محدد (مو `*`). صفر Firebase (م10)، وما تطلع من التلفون (م2، م3).
- **للطلاب هسة:** ولا شي. القديم نايم لحد `config/public.move = {on: true, to}`؛ والجديد عليه كارت «رجّع بياناتي» (ماكو طلاب هناك). قسم «🚚 النقل» بالإدارة لحسن وأحمد بس (`brainMe`).
- **الدخول بالجديد:** `AUTH_HOSTS` بـ `js/data.js` ← الدخول من نفس العنوان (يشتغل بالآيفون والآيباد والتطبيق)، وملف `__/firebase/init.json` يتعدّل لعنوانه وقت النشر (`www.yml`).

## المرحلة 0 — هسة، بدون ما يحس الطلاب
| # | الخطوة | منو |
|---|---|---|
| 1 | الكود أعلاه (نايم) يترفع بعد الموافقة | Claude |
| 2 | GitHub → MUCOM50 → New repository: `www` (Public، فارغ) | حسن |
| 3 | Porkbun → DNS: سجل `CNAME`، Host `test`، Answer `mucom50.github.io` | حسن |
| 4 | (يحمي الدومين) GitHub → MUCOM50 → Settings → Pages → Add a domain `whitecoatclub.org` ← سجل TXT بـ Porkbun ← Verify | حسن |
| 5 | `www.yml` بالمستودع الجديد (بعد ما ينضاف للجلسة) + أول نشر | Claude |
| 6 | `www` → Settings → Pages: Source = GitHub Actions · Custom domain = `test.whitecoatclub.org` · Enforce HTTPS | حسن |
| 7 | Google Cloud Console (مشروع mucom50) → APIs & Services → Credentials → «Web client (auto created by Google Service)»: Authorized JavaScript origins + `https://test.whitecoatclub.org` و`https://whitecoatclub.org` · Authorized redirect URIs + `https://test.whitecoatclub.org/__/auth/handler` و`https://whitecoatclub.org/__/auth/handler`. وإذا مفتاح الـ Browser key عليه Website restrictions: + `https://test.whitecoatclub.org/*` و`https://whitecoatclub.org/*` | حسن |
| 8 | Firebase Console → Authentication → Settings → Authorized domains: + `test.whitecoatclub.org` و`whitecoatclub.org` | حسن |
| 9 | التجربة: الإدارة ← «🚚 النقل» ← «🧪 جرّب النقل» ← تنفتح التجربة وتستلم ← دخول بـ Google هناك ← يتأكد من دفتري وتقدّمه وتحميلاته. وبتطبيق الآيفون: «جهّز ملف النسخة» ← بالتجربة «رجّع من ملف» | حسن (+ أحمد بجهاز ثاني) |

**الحالة 23/12:** ✅ كل الخطوات 1–8 (الدومين موثّق بالـ org — **سجل TXT `_github-pages-challenge-MUCOM50` يبقى بـ Porkbun، لا ينمسح**؛ وEnforce HTTPS شغّال على test) · ✅ 9 بأندرويد حسن (النقل، الدخول بـ Google، دفتري والتقدّم). باقي: 9 بالآيفون (ملف النسخة).
- 🔒 **`test.whitecoatclub.org` مقفول من 19/12 بطلب حسن** (سجله انشال من `dns.json` بـ `MUCOM50/www`، والنادي نفسه مقفول من 23/12). للتجربة: رجّع سجل `CNAME test` بـ `dns.json` (وشيله من `remove`) + `TEST_OPEN = true` بـ `js/move.js`.
- 🔑 الـ Browser key **مقيّد بالموقع**: بلا `test.whitecoatclub.org/*` الدخول ينرفض قبل Google (الـ handler يگول «The requested action is invalid»، والمنصة «فشل تسجيل الدخول»). حسن ضاف `https://test.whitecoatclub.org/*` و`https://whitecoatclub.org/*`. **لا تشيلون `mucom50.github.io`** منه — `decode_auto.py` ينزّل من درايف بيه.
- النقل مرة ثانية ما يكتب فوق شي، فرسالته «ماكو شي جديد — بياناتك كلها (N) موجودة هناك من قبل» (`have` منفصل عن `skip`).

## المرحلة 1 — يوم النقل (بعد 23/1، كارت موافقة)
1. الـ DNS: سطر `CNAME`، Host `mucom50` ← `mucom50.github.io` بـ `dns.json` بمستودع `MUCOM50/www` (`dns.yml` يكتبه بـ Porkbun وحده). **`@` و`www` ما ينلمسون** — صفحة White Coat Club.
2. `www` → Settings → Pages: Custom domain = `mucom50.whitecoatclub.org` (بدل test) + Enforce HTTPS بعد الشهادة.
2b. نفس تجهيز الخطوتين 7 و8 بس للعنوان الجديد (حسن، بنفس الصفحات اللي سواها لـ test — كل وحدة **قبل** التفعيل):
   - OAuth «Web client»: origin `https://mucom50.whitecoatclub.org` + redirect `https://mucom50.whitecoatclub.org/__/auth/handler`.
   - Browser key: `https://mucom50.whitecoatclub.org/*`. (`https://whitecoatclub.org/*` اللي انضاف 18/12 ما يحتاجه بعد — ينشال وقتها.)
   - Firebase Authorized domains: `mucom50.whitecoatclub.org`.
   - مفاتيح الذكاء الاصطناعي (`config/ai` — 🧠 AI) إذا مقيّدة بموقع المنصة: نفس العنوان، وإلا «اسأل المنصة» و🧒 يوقفون بالجديد (`sec-census` يبيّن أي مفتاح مقيّد).
3. الروابط بالكود: كل `mucom50.github.io` (`grep -rl mucom50.github.io`): روابط الإشعارات بالسكربتات (`push_test.py`، `auto.py`، `health.py`، `brain.py`، `santa.py`، `ops_watch.py`…)، `index.html` (og:image)، نصوص التثبيت بـ `app.js`، `fun.js`.
4. الإشعارات: الإذن مربوط بالعنوان ← الطالب يفعّلها مرة ثانية بالجديد (كارت «فعّل الإشعارات» موجود). وبعد النقل القديم يمسح رمزه (`deleteToken`) حتى ما توصل مرتين — ينبني بهالمرحلة.
5. تطبيق الأندرويد (TWA بـ `android/`): العنوان الجديد + `assetlinks.json` ← APK جديد بنفس الحزمة (تحديث فوق القديم).
6. التفعيل: `config/public.move = {on: true, to: "https://mucom50.whitecoatclub.org"}` ← كل طالب يفتح القديم: «المنصة صار عنوانها الرسمي» ← دوسة ← ينقل ويحوّل؛ وبعدها القديم يحوّله وحده.
7. تبليغ رسمي بالعنوان الجديد + خطوات الآيفون (تطبيق الشاشة الرئيسية = ملف النسخة).
8. المراقبة: «العقل» (أخطاء التلفونات والنشر) + كلام الطلاب للممثل.

## الرجوع إذا صار شي
`config/public.move.on = false` ← القديم يرجع طبيعي فوراً. النقل **ينسخ** — ما يمسح شي من القديم، فماكو بيانات تضيع. والدومين يتشال من `www` بدوسة.

## الكلفة
الدومين سنوي (دفعه حسن). GitHub Pages وActions مجانية للمستودعات العامة. Firebase نفس الخطة (Spark) — صفر قراءات زايدة.

## القياس (المراجعة بعد أسبوع من التفعيل)
أخطاء التلفونات بالعقل، وكلام الطلاب للممثل. عدد المنتقلين يحتاج حقل صغير بحساب الطالب (قواعد 🔒) — يتقرر بالمرحلة 1.
