// 🆕 «شنو الجديد» (2026-12-13، حسن: «هسة شنو»): الأدوات الجديدة تطلع للطالب ببطاقة بشريط «مهم هسة» بالرئيسية،
//    وورقة بيها كل أداة بسطر عراقي وزر يفتحها بضغطة.
//  - القائمة ثابتة هنا بالكود: صفر قراءات من السيرفر، وتشتغل بدون نت.
//  - كل أداة «جديدة» 14 يوم من تاريخها وبعدها تختفي وحدها (2 الظهر، goneAt — قاعدة اليوم الدراسي).
//  - البطاقة تطلع لحد ما تفتح الورقة أو تضغط «فهمت»، وترجع بس إذا انضافت أداة جديدة ما شفتها.
//  - الورقة تبقى بـ«؟» التعليمات ← «🆕 شنو الجديد» حتى بعد ما تشوفها.
//  - أداة جديدة؟ سطر بـ NEW (تاريخها، والزر يفتحها) — ورحلة «whatsnew» بـ trial.py تفحص كل زر.
import { S, isStaff, isLeader, canLectures, goneAt, needMember, isOwner } from "./state.js";
import { $, $$, esc, openSheet, closeSheet, toast } from "./ui.js";

const DAYS = 14, DAY = 864e5;
const tab = (t) => { const b = document.querySelector(`[data-tab="${t}"]`); if (b) b.click(); };
const spot = async () => ((await (await import("./spot.js")).activeSpots().catch(() => []))[0] || null);
const review = () => isStaff() || isLeader() || canLectures();

export const NEW = [
  { id: "fg1", at: "2027-01-01", i: "🖼️", t: "🖼️ صور الشرح جنب البطاقة — خانة الأمراض النظري",
    d: "صور الملزمة اللي تخص كل بطاقة (الشرايح المجهرية والرسوم) صارت تحت البطاقة نفسها — بدون ما تفتح الصفحة. دوسة على الصورة تكبر. أول مرة تنزل الملزمة وبعدها تبقى بتلفونك.",
    b: "افتحها", when: async () => { const m = await import("./pathx.js"), a = await m.activeExam(); return !!(a && a.px === "pa1"); }, go: async () => { const m = await import("./pathx.js"); m.open("pa1", "study"); } },
  { id: "cs1", at: "2026-12-31", i: "🩺", t: "🩺 الكيسات — خانة الأمراض النظري",
    d: "قسم لحاله بـ«اختبر»: كيسات (قصة مريض وأسئلتها) لكل المواضيع الـ11. كيسات السنوات بنصها أول، وبعدها 125 كيس من عندنا بنمط الامتحان — والجواب والشرح وسطر الملزمة بعد كل سؤال.",
    b: "افتحها", when: async () => { const m = await import("./pathx.js"), a = await m.activeExam(); return !!(a && a.px === "pa1"); }, go: async () => { const m = await import("./pathx.js"); m.open("pa1", "cs"); } },
  { id: "gls", at: "2026-12-26", i: "🫧", t: "🫧 «زجاج» — شكل رابع للمنصة",
    d: "كل المنصة تصير زجاج بارز: البطاقات والأزرار والشريط السفلي والزون وخانة الامتحان و«دفتري»، بالنهاري والليلي. تختاره من زر الأشكال بالرئيسية أو بحسابك، وترجع لشكلك القديم بنفس الزر.",
    b: "جرّب «زجاج»", go: async () => (await import("./skin.js")).setSkin("glass") },
  { id: "nt1", at: "2026-12-27", i: "🌙", t: "🌙 ليلة الامتحان — مراجعة شاملة للأدوية",
    d: "المادة كلها بمحطات مرتبة حسب وزنها بالامتحان: اللي انسأل بالسنوات، والمرشحات ويا سببها، ومفاتيح «إذا إجاك»، وأسئلة سريعة — وبالأخير امتحان أخير 40 سؤال. وويّاها ⚡ High yield MCQ points من كل الملازم، و146 سؤال جديد «بنمط المصادر العالمية» جوابها من ملزمتكم.",
    b: "افتحها", when: async () => { const m = await import("./pathx.js"), a = await m.activeExam(); return !!(a && a.px === "ph1"); }, go: async () => { const m = await import("./pathx.js"); m.open("ph1", "nt"); } },
  { id: "ik1", at: "2026-12-26", i: "🔑", t: "🔑 إذا إجاك… شنو تختار — الأدوية",
    d: "راجعنا الملازم كلها من أول ملزمة لآخر ملزمة: لكل محاضرة الكلمة اللي تدلّك بالسؤال، والجواب اللي تختاره من الملزمة حرفياً، وطريقة تحفظه بيها — وجولة أسئلة عليها.",
    b: "افتحها", when: async () => { const m = await import("./pathx.js"), a = await m.activeExam(); return !!(a && a.px === "ph1"); }, go: async () => { const m = await import("./pathx.js"); m.open("ph1", "ikh"); } },
  { id: "pv1", at: "2026-12-27", i: "📄", t: "📄 صفحة الملزمة جنب كل بطاقة",
    d: "بخانة الأمراض النظري: دوس رقم الصفحة تحت البطاقة تطلعلك صفحة الملزمة نفسها والأسطر مأشّرة بالأصفر، وجنبها ▶️ شرح يوتيوب. و🔎 بالشريط يدوّر بمادة الامتحان بس.",
    b: "جرّبها", when: async () => { const m = await import("./pathx.js"), a = await m.activeExam(); return !!(a && a.px === "pa1"); }, go: async () => { const m = await import("./pathx.js"); m.open("pa1", "study"); } },
  { id: "pa1", at: "2026-12-27", i: "🔬", t: "🔬 خانة امتحان الأمراض النظري",
    d: "11 قسم بنفس توزيع أسئلة الامتحان (80 MCQ): بطاقات من ملازمكم الـ41، وجداول «قارن وميّز»، وخطتين للأيام قبل امتحان 5/1.",
    b: "افتح الخانة", when: async () => { const m = await import("./pathx.js"), a = await m.activeExam(); return !!(a && a.px === "pa1"); }, go: async () => { const m = await import("./pathx.js"); m.open("pa1", "study"); } },
  { id: "pt1", at: "2026-12-26", i: "🎯", t: "🎯 أشّر واشرح — بخانة الامتحان",
    d: "علگت بكلمة أو جملة؟ تحت كل بطاقة صار زر 🎯: تطلعلك دائرة تحرّكها بإصبعك لأول كلمة ما فاهمها، وبعدين تسحبها لآخر كلمة — ويطلعلك شرح بسيط بالعراقي لهالجزء بالذات.",
    b: "افتح الخانة", when: async () => { const m = await import("./pathx.js"), a = await m.activeExam(); return !!(a && a.px === "ph1"); }, go: async () => { const m = await import("./pathx.js"); m.open("ph1", "study"); } },
  { id: "an1", at: "2026-12-24", i: "🔬", t: "📡 رادار الامتحان — الأدوية",
    d: "بخانة الأدوية صار «رادار الامتحان»: درسنا 357 سؤال سنوات من 12 ملف وربطنا كل سؤال بمحاضرته وسطره بالملزمة. تلگه شلون يسألون ووين تتركز الأسئلة، وصفحة لكل محاضرة بيها الخلاصة حرفياً من الملزمة (🔁 اللي انسأل و🎯 المرشح وليش)، وجدول زوايا السؤال، وأسئلتها الحقيقية، وجولة أسئلة عليها. المرشح مو توقّع — هو أقوى دليل عندنا، والامتحان من الملزمة كلها.",
    b: "افتح الرادار", when: async () => { const m = await import("./pathx.js"), a = await m.activeExam(); return !!(a && a.px === "ph1"); }, go: async () => { const m = await import("./pathx.js"); m.open("ph1", "anat"); } },
  { id: "zb1", at: "2026-12-23", i: "🧈", t: "🧈 الزبدة — شنو أحفظ من الأخير",
    d: "بخانة الأدوية صار زر «🧈 الزبدة وشنو أحفظ» جنب «ترجملي» و«اشرحلي ببساطة» بكل بطاقة: جملة وحدة عن الموضوع، والأسطر اللي تحفظها أول — والأول منها اللي إجا بأسئلة السنوات من ملفاتكم. وبصفحة كل قسم «زبدة القسم»: أهم أسطره بمكان واحد لليلة الامتحان، وتگدر تخفيها وتختبر نفسك. الأسطر من البطاقات حرفياً، وهي بداية — الامتحان من الملزمة كلها.",
    b: "افتح الخانة", when: async () => { const m = await import("./pathx.js"), a = await m.activeExam(), z = await import("./zbda.js"); return !!(a && z.has(a.px)); }, go: async () => { const m = await import("./pathx.js"), a = await m.activeExam(); m.open(a ? a.px : "ph1", "zb"); } },
  { id: "trl1", at: "2026-12-23", i: "🌐", t: "🌐 ترجملي — والمصطلحات تبقى إنگليزي",
    d: "بخانة الامتحان صار زر «🌐 ترجملي» جنب «🧒 اشرحلي ببساطة»: يترجم نفس الكلام سطر سطر للعراقي، وكل مصطلح ورقم يبقى مثل ما مكتوب بالنص. كل سطر ينفحص قبل ما يطلعلك، واللي ما يعبر يبقى بالإنگليزي. البطاقات تتجهّز مسبقاً فتفتح فوراً، واللي فتحته يبقى بدون نت. تريد الفكرة نفسها؟ هذا شغل 🧒. إذا اختلفت ويا الملزمة، الملزمة أصح.",
    b: "افتح الخانة", when: async () => !!(await (await import("./pathx.js")).activeExam()), go: async () => { const m = await import("./pathx.js"), a = await m.activeExam(); m.open(a ? a.px : "path1", "study"); } },
  { id: "ph1", at: "2026-12-22", i: "💊", t: "💊 خانة امتحان الأدوية (نصف السنة)",
    d: "بنفس شكل خانة الأمراض: خطة يوم بيوم، كل مفهوم ودوا ببطاقة من ملازمكم، جداول تقارن المتشابه، «شنو هذا؟» تختبر نفسك، و«راجع» بعد كل قسم يفتح اللي بعده. تختار شلون تدرس: جدول د. محمد شاكر، خطة المنصة، أو ترتّب أيامك بنفسك. وبكل قسم «📚 حل من المصادر»: شنو تحل من Lippincott 7th وشنو تعوف لأنه مو بملازمكم. و«✍️ MCQ بشكل الامتحان»: أسئلة السنوات من ملفاتكم حسب القسم والملف، وامتحان تجريبي 80 سؤال بوقت الامتحان.",
    b: "افتح الخانة", when: async () => ((await (await import("./pathx.js")).activeExam()) || {}).px === "ph1", go: async () => (await import("./pathx.js")).open("ph1") },
  { id: "fs1", at: "2026-12-18", i: "🖥️", t: "🖥️ شاشة كاملة وانت تقرا",
    d: "بخانة الامتحان ووضع الدراسة و«دفتري» صار زر الشاشة الكاملة فوگ (جنب ✏️): يخفي أشرطة المنصة وشريط المتصفح ويخلي الشرح على كل الشاشة، وزر صغير بالزاوية يطلّعك. بالآيفون شريط Safari يختفي إذا المنصة مضافة للشاشة الرئيسية.",
    b: "افتح الخانة", when: async () => !!(await (await import("./pathx.js")).activeExam()), go: async () => { const m = await import("./pathx.js"), a = await m.activeExam(); m.open(a ? a.px : "path1", "study"); } },
  { id: "iso1", at: "2026-12-17", i: "🔇", t: "🔇 5 أصوات للعزل والتركيز",
    d: "بقائمة 🎵 بوضع الدراسة: عازل الكلام، نبع جبلي، شلال، ضوضاء وردية، ومبردة — أصوات ثابتة تغطي حچي اللي حواليك بالسماعة. البحوث لقت إن الصوت الثابت اللي يغطي الحچي يقلل التشتت، وإن صوت الماي يهدّي. بالمكان الهادي السكوت أحسن، وخلي الصوت على قد ما يغطي.",
    b: "افتح الأصوات", go: async () => { const m = await import("./studymode.js"); await m.openStudy(); setTimeout(() => { const b = document.querySelector("#study #sm-snd"); if (b) b.click(); }, 250); } },
  { id: "npad1", at: "2026-12-17", i: "✏️", t: "✏️ ورقة ملاحظات وانت تقرا",
    d: "بوضع الامتحان ووضع الدراسة صار زر ✏️ فوگ: يطلّعلك ورقة من «دفتري» فوگ اللي دا تقراه — تسحبها من شريطها، وتكبّرها وتصغّرها من زاويتها، وتكتب بالقلم أو بإصبعك. كلشي ينحفظ بتلفونك ويطلع بـ«مكتبتي».",
    b: "افتح الخانة", when: async () => !!(await (await import("./pathx.js")).activeExam()), go: async () => { const m = await import("./pathx.js"), a = await m.activeExam(); m.open(a ? a.px : "path1", "study"); } },
  { id: "spk1", at: "2026-12-17", i: "🔊", t: "🔊 اقرالي بوضع الامتحان",
    d: "جنب «🧒 اشرحلي ببساطة» صار زر 🔊: يقرالك الكلام الإنگليزي جملة جملة بصوت جهازك ويضوّي الجملة اللي دا يقراها، ودوسة ثانية توگّفه. يشتغل بدون نت إذا جهازك بيه صوت إنگليزي. لفظ المصطلحات تقريبي — الأستاذ والملزمة أصح.",
    b: "افتح الخانة", when: async () => !!(await (await import("./pathx.js")).activeExam()), go: async () => { const m = await import("./pathx.js"), a = await m.activeExam(); m.open(a ? a.px : "path1", "study"); } },
  { id: "mach1", at: "2026-12-17", i: "🪤", t: "اصطاد الفخ + «متأكد؟»",
    d: "بقسم «راجع» بالزون صار «اصطاد الفخ»: نص من ملزمتك نفسها بيه كلمات متبدلة مثل فخاخ الامتحان (usually ↔ always، increase ↔ decrease، hypo ↔ hyper، الأرقام…) وانت تصيدها قبل لا يخلص الوقت، وبالآخر يطلع نص ملزمتك الحرفي. يشتغل على أي ملزمة محفوظة بتلفونك حتى بدون نت. وبالبنك ويا 🧠 «استرجع قبل لا تشوف» صرت تگول شگد متأكد قبل لا تنكشف الخيارات: الغلط وانت متأكد ياخذ 🚩 ويتصدّر دفتر أغلاطي، والصح بالحظ 🍀 يرجعلك باچر.",
    b: "جرّب اصطاد الفخ", go: async () => (await import("./trap.js")).open() },
  { id: "pxhem", at: "2026-12-16", i: "🩸", t: "Commons: أسئلة هيماتو وملفات جديدة",
    d: "انضاف لـ«أسئلة السنوات» 19 سؤال من مادتكم — منها 11 هيماتو (RBC وWBC): من امتحان گروب B1 (Set B)، وملف Test Yourself، وملف Practical pathology. جواب الملف حرفياً، ووين يختلف عن ملزمتكم مكتوب. وبالخانة صارت رسمة أعراض Turner (ومنها coarctation of aorta) وصورة hydrops fetalis من الملزمة.",
    b: "افتح Commons", when: async () => ((await (await import("./pathx.js")).activeExam()) || {}).px === "path1", go: async () => { const m = await import("./pathx.js"), a = await m.activeExam(); m.open(a ? a.px : "path1", "com"); } },
  { id: "pxcom", at: "2026-12-16", i: "⭐", t: "Commons بخانة الأمراض العملي — وأزرار أقل",
    d: "صار بخانة الأمراض مكان واحد للـ Commons: أسئلة امتحانات سابقة (الشهري B1 لدفعة 48، والعملي B4، وامتحان گروب B1، وتذكّر الطلاب) وملفات الطلاب بنفس نمط امتحانكم — صورة وفروع A/B — تمرّن عليها وحدة وحدة لو اقراها كلها، والحالات الشائعة (⭐ بالملازم و🔁 اللي نزلت قبل)، والورقتين كاملة بالقاعة. جواب الملف حرفياً، والناقص من ملزمتكم، ووين يختلفون مكتوب. وخففنا الأزرار بالخانة: نفس الطرق بس أرتب.",
    b: "افتح Commons", when: async () => ((await (await import("./pathx.js")).activeExam()) || {}).px === "path1", go: async () => { const m = await import("./pathx.js"), a = await m.activeExam(); m.open(a ? a.px : "path1", "com"); } },
  { id: "pxk2", at: "2026-12-16", i: "🔬", t: "خانة امتحان الأمراض العملي — بشكل جديد",
    d: "صارت تطبيق يملي الشاشة بأربع تبويبات تحت: الرئيسية · ادرس · اختبر · امتحن، وكل شي ينفتح بصفحة كاملة (زر الرجوع يرجّعك خطوة خطوة). بيها شرح الملازم السبعة بصورها، Spot بجولات، Short essay، بطاقات، «قارن وميّز»، خطة لحد الامتحان، وامتحان تجريبي بقاعة 3D.",
    b: "افتح الخانة", when: async () => ((await (await import("./pathx.js")).activeExam()) || {}).px === "path1", go: async () => { const m = await import("./pathx.js"), a = await m.activeExam(); m.open(a ? a.px : "path1"); } },
  { id: "nvx2", at: "2026-12-15", i: "🗄️", t: "NORVIXO: أضوى، وملفاتك صارت بالأرشيف",
    d: "صار أفتح (رمادي فحمي بدل الأسود)، واسم كل قسم ينكتب بآلة كاتبة ويّا شريط فلم. بالرئيسية «ملف اليوم» (امتحانك الجاي، الجديد، أغلاطك، ووقتك)، وكل جمعة ظرف مختوم بأسبوعك. وبالأرشيف شاشة عرض وآلة كاتبة ومكبّرة، وكل درج يطلّع كارت بملخص قسمه، ودرج «إنجازاتك» بالمحاضرات المختومة RECOVERED.",
    b: "ادخل الأرشيف", go: async () => { const s = await import("./skin.js"); if (s.skinNow() !== "norvixo") { s.setSkin("norvixo"); await s.nvxIntro("full"); } await s.enterArchive(); } },
  { id: "evb", at: "2026-12-15", i: "🧵", t: "لوحة الأدلة",
    d: "كل غلطة بدفتر أغلاطك مربوطة بخيط أحمر بالمحاضرة اللي جاية منها — الخيط الأثخن = ضعف أكثر. دوس على أي ملف وراجع أغلاطه بس. موجودة ببطاقة «🧵 لوحة الأدلة» بالبنك.",
    b: "افتح لوحة الأدلة", go: () => import("./evidence.js").then((m) => m.open()) },
  { id: "nvx", at: "2026-12-15", i: "🎞️", t: "NORVIXO — شكل جديد بدل البنفسجي",
    d: "أسود وأبيض وأحمر قليل، بمقدمة سينمائية وموسيقى (بالمقدمة والأرشيف بس، والدراسة صامتة). كل يوم «لحظة أولى» من تاريخ الطب بمصادرها، و«ملفّك» ينكشف كل ما تدرس، وقاعة أرشيف 3D كل درج بيها يفتح قسم.",
    b: "جرّب NORVIXO", go: async () => (await import("./skin.js")).setSkin("norvixo") },
  { id: "rcl", at: "2026-12-15", i: "🧠", t: "استرجع قبل لا تشوف",
    d: "بتدريب البنك الخيارات تبقى مغطّاة لحد ما تجاوب براسك، وبعدين تكشفها وتختار — هيچ المعلومة تنطبع بالذاكرة (active recall). تطفيها وتشغّلها من زر 🧠 فوك السؤال.",
    b: "شغّلها وافتح البنك", go: () => { try { localStorage.setItem("mucom50.recall", "1"); } catch {} tab("qbank"); toast("🧠 شغّالة: جاوب براسك أول، وبعدين اكشف الخيارات"); } },
  { id: "bab2", at: "2026-12-14", i: "🏙️", t: "مدينة بابل 3D — تدخلها من الرئيسية",
    d: "بوضع «بابِلِم» المنصة بنفس ترتيبها بس بشكل بابل، واسم كل قسم البابلي صغير تحت اسم المنصة (دوسه: معناه بالأكدي ومصادره). ومن زر «🏛️ ادخل مدينة بابل» بالرئيسية تدخل بابل الحقيقية 3D بمقياسها ومخططها من الحفريات، بشمسها وظلالها هسه، وبيها حياة وأصوات، وكل قسم علامة على بنايته، وأكثر من 40 معلم بقصصها ومصادرها. وبيها: ختمك الأسطواني، زقّورة تقدّمك بكل مادة، طب بابل اليومي، خريطة العالم البابلية، وبالليل 🌌 الكواكب والأبراج بأسمائها البابلية — وبأكيتو (نيسان) موكب مردوخ يمشي بشارع الموكب.",
    b: "ادخل المدينة", go: async () => { const s = await import("./skin.js"); if (s.skinNow() !== "babylon") { s.setSkin("babylon"); await s.enterGate("full"); } s.enterCity(); } },   // أول مرة: البوابة الكاملة ثم المدينة
  { id: "bab", at: "2026-12-13", i: "🏛️", t: "وضع «بابِلِم» — ادخل بابل",
    d: "شكل ثالث للمنصة من صور آثار بابل الحقيقية: ألواح طين، طابوق مزجّج، وأسد شارع الموكب. وتمشي بشارع الموكب لحد بوابة عشتار 3D وتنفتحلك، بشمس بابل الحقيقية هسه، وكل أثر تضغطه يطلعلك قصته ومصدره.",
    b: "ادخل بابل", go: async () => (await import("./skin.js")).setSkin("babylon") },
  { id: "why", at: "2026-12-13", i: "🔎", t: "«ليش؟» لكل خيار",
    d: "تجاوب سؤال بالبنك ويطلعلك: ليش اختيارك غلط، وليش الصح صح، و🪤 فخ الامتحان. جاهز للدفعة كلها ويفتح بدون نت.",
    b: "افتح البنك", go: () => tab("qbank") },
  { id: "alt", at: "2026-12-13", i: "🔁", t: "نفس الفكرة بسؤال ثاني",
    d: "تحت «ليش؟» سؤال جديد يفحص نفس الفكرة، و«🎯 أخطائي» يعيد غلطاتك بأسئلة جديدة — حتى تتأكد إنك فاهمها مو حافظ مكان الجواب.",
    b: "🎯 أخطائي", go: async () => (await import("./qbank.js")).reviewWrong() },
  { id: "snap", at: "2026-12-13", i: "📸", t: "صوّر سؤال وحلّه",
    d: "صوّر سؤال MCQ من ورقة قديمة أو ملزمة: يطلعلك الجواب و«ليش؟» لكل خيار، ويدخل دفتر أغلاطك.",
    b: "صوّر سؤال", go: async () => (await import("./qsnap.js")).openSnap() },
  { id: "srch", at: "2026-12-13", i: "❓", t: "البحث يلگى الأسئلة",
    d: "من 🔎 فوك اكتب كلمة مثل catalase أو Taenia: يطلعلك كل سؤال بالبنك بيها، تفتحه وتحله ويا «ليش؟».",
    b: "ابحث", go: () => { const s = document.getElementById("t-search"); if (s) s.click(); } },
  { id: "weak", at: "2026-12-13", i: "🎯", t: "ركّز على أضعف مواضيعك",
    d: "بالبنك فوك المواد: المواضيع اللي غلطك بيها أكثر (من حلّك إنت) — ضغطة وحدة تبدي تمرين بالأسئلة اللي غلطت بيها أول.",
    b: "افتح البنك", go: () => tab("qbank") },
  { id: "oral", at: "2026-12-13", i: "🗣️", t: "تمرّن على الـ Oral بصوتك",
    d: "بخانة الامتحان العملي جاوب بـ🎤 أو اكتب، و«🤖 صحّحلي» يصحّح مثل الممتحن ويگلك شنو ناقص.",
    b: "تمرّن", when: async () => !!(await spot()), go: async () => { const s = await spot(); if (s) (await import("./spot.js")).openSpot(s.id, { to: "oralm" }); } },
  { id: "eli", at: "2026-12-12", i: "🧒", t: "اشرحلي ببساطة",
    d: "تحت أي كلام دراسي إنگليزي زر يشرحه بالعراقي. وبـ«دفتري» اسحب على جزء من الملزمة، و«🃏 سوّيها بطاقات» يحوّله بطاقات مراجعة.",
    b: "افتح دفتري", go: async () => (await import("./reader.js")).openLibrary() },
  { id: "snd", at: "2026-12-12", i: "🎧", t: "أصوات دراسة صافية",
    d: "بالزون: بيانو، گيتار، وتريات، Lo-fi، جدول ماي، عصافير، ليل صيفي وأوعية تأمل — جودة عالية بدون تشويش، وتشتغل بدون نت بعد أول مرة.",
    b: "افتح الزون", go: () => tab("study") },
  { id: "off", at: "2026-12-12", i: "📴", t: "ادرس بدون نت",
    d: "«📥 جهّز الدراسة بدون نت» ينزّل اللي تحتاجه، والبنك والمحاضرات ودفتري يشتغلون بلا إنترنت.",
    b: "جهّز", go: async () => (await import("./offline.js")).panel() },
  { id: "flag", at: "2026-12-13", i: "👎", t: "شرح غلط؟ بلّغ",
    d: "جنب أي شرح جاهز للدفعة زر «👎 غلط؟». إذا يخالف الملزمة اكتب ليش، ويوصل للكادر يصلّحه للكل." },
  // للكادر بس
  { id: "s-ctl", at: "2026-12-15", staff: true, i: "🎛️", t: "المتحكم — تتحكم بالمنصة من داخلها",
    d: "بالإدارة ← «🤖 مساعد الإدارة»: مفاتيح تشغيل وإطفاء، شريط تنبيه للكل، أتمتة تشتغل وحدها (تذكير الامتحانات وملخصك اليومي)، أوامر مجدولة، وتعديل جدول الامتحانات. أو اكتبله أمرك بكلامك: كل أمر يطلع كارت وما يتنفذ إلا بدوستك.",
    b: "افتح المتحكم", when: async () => isOwner(), go: async () => { S.adminSec = "ops"; const t = document.querySelector('[data-tab="admin"]'); if (t) t.click(); } },
  { id: "s-rev", at: "2026-12-13", staff: true, i: "📋", t: "بلاغات «👎» بالمراجعة",
    d: "بلاغ الطالب على شرح الذكاء الاصطناعي يطلع بالبنك ← «المراجعة». «♻️ امسح الشرح» يشيله من عند الكل هسه ويتجهّز من جديد بالليل. ويوصلك إشعار إذا أكو جديد.",
    b: "المراجعة", go: async () => (await import("./qbank.js")).openReview() },
  { id: "s-cov", at: "2026-12-13", staff: true, i: "📊", t: "تغطية البنك",
    d: "كل مادة ومواضيعها: كم سؤال، و«ليش؟» جاهزة لكم واحد (وشكد منها لسه خفيف)، والمواضيع اللي بيها ملازم وماكو بيها أسئلة — «➕ سؤال» مباشرة.",
    b: "📊 التغطية", go: async () => (await import("./qbank.js")).openCoverage() },
  { id: "s-dbt", at: "2026-12-13", staff: true, i: "🤔", t: "الأجوبة المشكوك بيها",
    d: "إذا الذكاء الاصطناعي يشك بجواب مأشّر بالبنك تطلع قائمة 🤔 فوك البنك: «✓ صح» أو «✏️ صلّحه» بضغطة.",
    b: "افتح البنك", go: () => tab("qbank") },
];

const K = () => "mucom50.new." + (S.user?.uid || "x");
const seen = () => { try { return JSON.parse(localStorage.getItem(K()) || "[]"); } catch { return []; } };
const mark = (ids) => { try { localStorage.setItem(K(), JSON.stringify([...new Set([...seen(), ...ids])].slice(-80))); } catch {} };
// تاريخ الأداة (يوم بتوقيت الجهاز) ← تختفي 2 الظهر من يومها الـ14
const until = (x) => goneAt(new Date(x.at + "T12:00:00").getTime() + DAYS * DAY);

// الأدوات الحالية لهالشخص (للكادر أدواتهم فوك). أداة بيها when (مثلاً خانة امتحان عملي فعّالة) تطلع بس إذا متوفرة هسه
export async function current() {
  if (!S.user || S.guest) return [];
  const st = review(), L = NEW.filter((x) => Date.now() < until(x) && (!x.staff || st));
  const ok = await Promise.all(L.map((x) => (x.when ? x.when().catch(() => false) : true)));
  return L.filter((_, i) => ok[i]).sort((a, b) => !!b.staff - !!a.staff);
}

// بطاقة الرئيسية (بشريط «مهم هسة»)
export async function card(el) {
  if (!el) return;
  const L = await current(), s = seen(), fresh = L.filter((x) => !s.includes(x.id));
  if (!fresh.length) { el.innerHTML = ""; return; }
  el.innerHTML = `<article class="wn-card" id="wn-card" tabindex="0" role="button" aria-label="شنو الجديد بالمنصة">
    <div class="wn-top"><span class="wn-badge">🆕 جديد بالمنصة</span><b>${fresh.length === 1 ? "أداة وحدة" : `${fresh.length} أدوات`}</b></div>
    <h3>أدوات جديدة تساعدك تدرس أسرع</h3>
    <div class="wn-ics" aria-hidden="true">${fresh.slice(0, 6).map((x) => `<i>${x.i}</i>`).join("")}</div>
    <div class="wn-act"><button class="btn primary" type="button" data-wn="open">شوف الجديد ←</button><button class="btn ghost" type="button" data-wn="ok">فهمت</button></div></article>`;
  const c = $("#wn-card", el);
  c.onclick = (e) => {
    if (e.target.closest('[data-wn="ok"]')) { mark(L.map((x) => x.id)); el.innerHTML = ""; dispatchEvent(new Event("nowstrip")); return; }
    open();
  };
  c.onkeydown = (e) => { if (e.key === "Enter" && e.target === c) open(); };
}

// يسد الورقة وينتظر رجوع التاريخ، وبعدين يفتح الأداة (ورقة جديدة فوك ورقة تنسد بالرجوع المتأخر)
function afterClose(fn) {
  if (!document.querySelector("#sheet-root.open")) return fn();
  let done = false;
  const go = () => { if (done) return; done = true; removeEventListener("popstate", go); setTimeout(() => Promise.resolve(fn()).catch((e) => { console.warn("whatsnew", e); toast("ما انفتحت — جرّب من مكانها", "err"); }), 40); };
  addEventListener("popstate", go); closeSheet(); setTimeout(go, 450);
}

export async function open() {
  if (needMember()) return;
  const L = await current();
  const b = openSheet(`<div class="wn-sheet"><h2>🆕 شنو الجديد</h2><p class="sec-hint">أدوات انضافت هالأيام — كل وحدة تنفتح بضغطة.</p>
    ${L.length ? L.map((x) => `<section class="wn-i${x.staff ? " st" : ""}" data-id="${esc(x.id)}"><i aria-hidden="true">${x.i}</i><div>
      <h3>${esc(x.t)}${x.staff ? ` <small>للكادر</small>` : ""}</h3><p>${esc(x.d)}</p>
      ${x.go ? `<button class="btn sm primary" type="button" data-go="${esc(x.id)}">${esc(x.b || "جرّبها")} ←</button>` : ""}</div></section>`).join("")
      : `<div class="empty"><p>ماكو شي جديد هسه — أول ما تنضاف أداة تطلعلك هنا 👌</p></div>`}
    ${isStaff() && L.some((x) => !x.staff) ? `<button class="btn block wn-ann" type="button" id="wn-ann">📣 سوّيها تبليغ للدفعة <small>(تراجعه وتنشره إنت)</small></button>` : ""}</div>`, "full");
  mark(L.map((x) => x.id));
  const el = document.getElementById("newcard"); if (el) { el.innerHTML = ""; dispatchEvent(new Event("nowstrip")); }
  $$("[data-go]", b).forEach((btn) => (btn.onclick = () => { const x = L.find((y) => y.id === btn.dataset.go); if (x && x.go) afterClose(x.go); }));
  // 📣 للممثلية: مسودة تبليغ جاهزة بالأدوات الجديدة (للطلاب بس) — تنفتح بنافذة التبليغ، والنشر بإيدك
  const an = $("#wn-ann", b); if (an) an.onclick = () => afterClose(async () => {
    const T = L.filter((x) => !x.staff), body = `أدوات جديدة بالمنصة تساعدكم بالدراسة:\n\n${T.map((x) => `${x.i} ${x.t}: ${x.d}`).join("\n\n")}\n\nكلها تلگونها بالرئيسية ← «🆕 جديد بالمنصة»، أو من «؟» ← «🆕 شنو الجديد».`;
    (await import("./compose.js")).openCompose({ draft: { isTemplate: true, title: "🆕 أدوات جديدة بالمنصة", body: body.slice(0, 4000), category: "general", target: "all" } });
  });
}
