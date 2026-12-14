// 🏷️ «بابِلِم» — بطاقات الآثار: شنو هو، وين محفوظ هسه، ومصدره.
// كل معلومة هنا من مصدر مذكور تحت البطاقة. الكلام بالعربي بصياغتنا (مو نسخ من المصدر).
// المرحلة 1: البوابة، النقش، الأسود، الشارع، الطابوق. (الأماكن والطب والسماء بمراحل جاية)

export const CARDS = {
  gate: {
    i: "🏛️", t: "بوابة عشتار", s: "بناها نبوخذنصّر الثاني · بابل، حوالي 575 ق.م",
    p: [
      "المدخل الشمالي لبابل، وبنهايته يوصل شارع الموكب.",
      "كانت بوابة مزدوجة: بوابة أمامية أصغر، ووراها بوابة أكبر وأفخم.",
      "طابوقها مزجّج بالأزرق تقليداً لحجر اللازورد، وعليه صفوف ثيران وتنانين (مُشخُشّو) بالتناوب، بارزة من الطابوق نفسه.",
      "حسب نقش الملك، سقفها وأبوابها من خشب الأرز.",
      "المقاس هنا من إعادة بناء البوابة الأمامية ببرلين: عرض ≈ 26.4 م وارتفاع ≈ 14.7 م.",
    ],
    now: "متحف بيرغامون ببرلين (أعادوا بناءها بطابوق أصلي ويا طابوق جديد)، وقطع منها بمتاحف ثانية، وأساساتها بموقع بابل.",
    src: [
      ["Staatliche Museen zu Berlin — Ishtar Gate (outer gate)", "https://artsandculture.google.com/asset/ishtar-gate-reconstruction-of-the-outer-gate-unknown/DwG4vt3_ylapbQ"],
      ["ISAW (NYU) — A Wonder to Behold", "https://isaw.nyu.edu/publications/newsletters/025/ishtar"],
      ["Wikipedia — Ishtar Gate", "https://en.wikipedia.org/wiki/Ishtar_Gate"],
      ["صورة البوابة بالمشهد: © Raimond Spekking / CC BY-SA 4.0 (Wikimedia Commons)", "https://commons.wikimedia.org/wiki/File:Pergamonmuseum_Babylon_Ischtar-Tor.jpg"],
    ],
  },
  lion: {
    i: "🦁", t: "أسود شارع الموكب", s: "طابوق مزجّج بارز · عهد نبوخذنصّر الثاني",
    p: [
      "حوالي 120 أسد زيّنت جدران الشارع شمال بوابة عشتار.",
      "اللوح الواحد ≈ 1 م ارتفاع × 2.3 م عرض (لوح محفوظ بمتحف المتروبوليتان).",
      "كولدفاي (منقّب بابل) رجّح إنها انصبّت بقوالب مأخوذة من لوح طين أصلي، وبعدين انقسمت طابوق.",
      "الجدران كانت أبراج تتناوب ويا جدار، وطولها 180 م على الأقل.",
    ],
    now: "أغلبها ببرلين، وألواح منها بمتاحف عالمية مثل المتروبوليتان بنيويورك.",
    src: [
      ["The Met — Panel with striding lion (صور الأسود بالمنصة، CC0)", "https://www.metmuseum.org/art/collection/search/322585"],
      ["The Met — Panel with striding lion (اللوح الثاني)", "https://www.metmuseum.org/art/collection/search/322586"],
      ["Staatliche Museen zu Berlin — Processional Way", "https://artsandculture.google.com/asset/proceeding-lion-detail-from-the-processional-way-of-babylon-unknown/QAFcGuAYEoi2sA"],
      ["Wikipedia — Striding Lion", "https://en.wikipedia.org/wiki/Striding_Lion"],
    ],
  },
  plaque: {
    i: "📜", t: "نقش نبوخذنصّر", s: "60 سطر بالأكدي · طابوق مزجّج أبيض وأزرق",
    p: [
      "الملك يحكي بنفسه شلون بنى البوابة.",
      "يقول إنه نزّل أساسها لحد مستوى الماي الجوفي، وبناها بالحجر الأزرق (يقصد الطابوق المزجّج).",
      "ويذكر إن سقفها وأبوابها من خشب الأرز.",
      "مكانه الأصلي على البوابة بالضبط مو معروف، بس أكيد يحچي عن بناء بوابة عشتار.",
      "الكتابة على اللوح بالمشهد تمثّل شكل النص من بعيد بس؛ أول سطوره الحقيقية هنا تحت:",
    ],
    lines: [["dAG-ku-dúr-ri-ú-ṣu-úr", "نبوخذنصّر"], ["LUGAL KÁ.DINGIR.RA.KI", "ملك بابل"], ["ru-ba-a na-a-dam", "الأمير التقي"]],
    now: "متحف بيرغامون ببرلين.",
    src: [
      ["ORACC / RIBo — Nebuchadnezzar II Isht (CC BY-SA 3.0)", "https://oracc.museum.upenn.edu/ribo/babylon7/Q005521/html"],
      ["Staatliche Museen zu Berlin (museum-digital)", "https://smb.museum-digital.de/pdf/object/142092.pdf?lang=en"],
      ["World History Encyclopedia — Inscription plaque", "https://www.worldhistory.org/image/2990/nebuchadnezzars-inscription-plaque/"],
    ],
  },
  street: {
    i: "🛤️", t: "شارع الموكب", s: "أهم شارع ببابل",
    p: [
      "يبدي من قلب المدينة، يعبر بوابة عشتار، ويطلع لـ«بيت أكيتو» — بيت عيد رأس السنة.",
      "بعيد أكيتو بشهر نيسانو كان الموكب يمر من هنا.",
      "الشارع مرصوف بحجر جيري وحجر بريشيا.",
      "أثناء البناء، عمّال الملك رفعوا مستوى الأرض هنا قرابة 20 م.",
    ],
    now: "بموقع بابل (محافظة بابل، الحلّة)، ومقطع منه معاد بناؤه ببرلين.",
    src: [
      ["The Met — Panel with striding lion (Bit Akitu)", "https://www.metmuseum.org/art/collection/search/322586"],
      ["Uppsala University — Model of Babylon", "https://www.uu.se/en/department/archaeology-ancient-history-and-conservation/research/research-projects/model-of-babylon"],
      ["Live Science — Ishtar Gate", "https://www.livescience.com/43036-ishtar-gate.html"],
    ],
  },
  brick: {
    i: "🧱", t: "طابوق بابل", s: "طابوق مفخور مختوم باسم الملك",
    p: [
      "كثير من طابوق نبوخذنصّر مختوم بنقش مسماري باسمه وألقابه — مثل توقيع الملك على البناية.",
      "وبعض الطابوق عليه علامة عامل محفورة بحروف أبجدية، يعني العمّال تركوا أثرهم هم همّين.",
      "ومن بين بوابات بابل كلها، بوابة عشتار بس كانت مزيّنة بهالغنى بالطابوق المزجّج الملوّن والحيوانات البارزة.",
    ],
    now: "بمتاحف كثيرة بالعالم، وبموقع بابل نفسه.",
    src: [
      ["ISAW (NYU) — Inscribed brick of Nebuchadnezzar II", "https://isaw.nyu.edu/exhibitions/ishtar-gate/objects/brick-nebuchadnezzar-ii-2"],
      ["Wheaton College — Nebuchadnezzar II brick", "https://wheaton.edu/about-wheaton/museums-and-collections/archaeology-museum/nebuchadnezzar-ii-brick"],
      ["Staatliche Museen zu Berlin — Ishtar Gate", "https://artsandculture.google.com/asset/ishtar-gate-reconstruction-of-the-outer-gate/8gGl-w9E4xZ5HQ"],
    ],
  },
};

// سطور قصيرة تطلع أثناء المشي (كل وحدة من بطاقة فوك)

// 🏙️ بطاقات المدينة (تدوس على بناية بالمدينة 3D) — كل معلومة بمصدرها (م16). المواقع من Pleiades (CC BY 3.0).
const KOL = ["Koldewey, The Excavations at Babylon (1914) — Project Gutenberg", "https://gutenberg.org/cache/epub/71398/pg71398-images.html"];
export const CITY = {
  palace: {
    i: "👑", t: "القصر الجنوبي (قصر نبوخذنصّر)", s: "بيت الملك الرئيسي · جنوب بوابة عشتار، بين شارع الموكب والفرات",
    p: [
      "مجمّع ضخم أضلاعه تقريباً 200 و310 و120 و270 م، وبيه خمس ساحات ورا بعض من الشرق للغرب.",
      "الساحة الرئيسية 55 × 60 م، وجنوبها قاعة العرش: 17 م عرض × 52 م طول، وجدرانها الطويلة 6 م (كولدفاي).",
      "واجهة قاعة العرش طابوق مزجّج بأسود وزخارف نباتية، ومُعاد تركيبها ببرلين جنب بوابة عشتار.",
      "شكل القصر بالمدينة من بصمته الحقيقية (OpenStreetMap عبر Pleiades)، والارتفاعات تقدير.",
    ],
    now: "أساساته بموقع بابل (وأجزاء منه مُعاد بناؤها)، وواجهة قاعة العرش بمتحف بيرغامون ببرلين.",
    src: [KOL, ["Pleiades — Palace of Nebuchadnezzar II", "https://pleiades.stoa.org/places/541602250"], ["أضلاع القصر (بحث بالألماني، academia.edu)", "https://www.academia.edu/957929"], ["National Geographic — Ishtar Gate (واجهة قاعة العرش ببرلين)", "https://www.nationalgeographic.com/history/history-magazine/article/history-babylon-ishtar-gate-quest"]],
  },
  north: {
    i: "🏰", t: "القصر الشمالي (القصر الجديد)", s: "بناه نبوخذنصّر الثاني شمال القصر الجنوبي",
    p: [
      "قصر جديد بناه الملك لنفسه شمال القصر الجنوبي، وبالنصوص الأخمينية اسمه «القصر الجديد».",
      "نقّب بيه كولدفاي (1899–1900 و1913–14) وبعدين منقبين عراقيين.",
      "مكانه بالمدينة حقيقي، بس مقاسه وتقسيمه هنا تقريبي.",
    ],
    now: "بقاياه بموقع بابل شمال بوابة عشتار.",
    src: [["Pleiades — North Palace at Babylon", "https://pleiades.stoa.org/places/223617668"]],
  },
  emah: {
    i: "⛩️", t: "إي-ماخ — معبد الإلهة ننماخ", s: "«البيت السامي» · جنب بوابة عشتار",
    p: [
      "معبد الإلهة الأم ننماخ (بيليت-إيلي)، جنوب-شرق بوابة عشتار جنب شارع الموكب.",
      "جدّده الملك الآشوري آشوربانيبال، وبعدين نبوخذنصّر الثاني.",
      "كولدفاي يذكر إن مدخله صوب الشمال، مقابل جناح من بوابة عشتار. نقّبوه سنة 1900.",
      "مقاسه هنا تقريبي (حوالي 50 × 36 م).",
    ],
    now: "مُعاد بناؤه بموقع بابل جنب البوابة.",
    src: [["Pleiades — Emah", "https://pleiades.stoa.org/places/452038953"], KOL, ["World Monuments Fund — Ninmakh Temple", "https://wmf.org/node/17250"]],
  },
  nabu: {
    i: "📜", t: "معبد نابو شا خاري — بيت الألواح", s: "إي-نيگ-گيدرو-كالاما-سوما «البيت اللي يهب صولجان البلاد»",
    p: [
      "معبد نابو، إله الكتابة والكتبة، جنب شارع الموكب.",
      "جدّده نبوخذنصّر الثاني، ونقّبه المنقّبون العراقيون سنة 1979.",
      "لگوا بيه هوايه ألواح مدرسية — تمارين طلاب كتبة — نشرها كافينيو سنة 1981. لهذا صار هو «بيت الألواح» (المحاضرات) بالمنصة.",
      "مقاسه هنا تقريبي.",
    ],
    now: "بموقع بابل جنب شارع الموكب.",
    src: [["Iraq (Cambridge) — A new foundation cylinder from the Temple of Nabû ša ḫarê", "https://resolve.cambridge.org/core/journals/iraq/article/new-foundation-cylinder-from-the-temple-of-nabu-sa-hare/8133F358FC89705F3468393836612BFF"], ["Cavigneaux 1981 — Textes scolaires du Temple de Nabû ša ḫarê", "https://keibi.uni-tuebingen.de/Record/KEI00058472"], ["Pleiades — Eniggidrukalamasuma", "https://pleiades.stoa.org/places/568355929"]],
  },
  agade: {
    i: "⛩️", t: "إي-ماش-داري — معبد عشتار أكد", s: "«بيت القرابين» · حي مرگس",
    p: ["معبد الإلهة عشتار أكد بحي مرگس، شرق شارع الموكب.", "جدّده الملك نبونيد.", "نقّبوه 1910–1911 ويا بيوت مرگس. مقاسه هنا تقريبي."],
    now: "تحت الأرض بموقع بابل.",
    src: [["Pleiades — Emašdari", "https://pleiades.stoa.org/places/213534097"], KOL],
  },
  ninurta: {
    i: "⛩️", t: "إي-خورساگ-تيلا — معبد ننورتا", s: "حي شوانّا (إيشان الأسود)",
    p: ["معبد الإله ننورتا، نقّبوه سنة 1901.", "مكانه من مخطط Pedersén 2021 ومخططات كولدفاي. مقاسه هنا تقريبي."],
    now: "تحت الأرض بموقع بابل.",
    src: [["Pleiades — Ehursagtilla", "https://pleiades.stoa.org/places/386664298"]],
  },
  ishara: {
    i: "⛩️", t: "إي-شاسورا — معبد الإلهة إشخارا", s: "«بيت الرحم» · حي شوانّا",
    p: ["معبد مساحته حوالي 1710 م²، نقّبوه المنقبين الألمان 1901–1902.", "بقاياه هسه مغطّاية بالتراب."],
    now: "تحت الأرض بموقع بابل.",
    src: [["Pleiades — Ešasurra", "https://pleiades.stoa.org/places/358880029"]],
  },
  zig: {
    i: "🏔️", t: "إيتيمينانكي — برج بابل", s: "زقّورة مردوخ: «بيت أساس السما والأرض» · الزون بالمنصة",
    p: [
      "قاعدتها مربعة حوالي 91 م (كولدفاي قاسها 91.48 × 91.66 م)، ولوح إيساگيلا يقول 7 طوابق وارتفاعها الكلي حوالي 91 م — والارتفاع عليه نقاش.",
      "الطوابق هنا حسب لوح إيساگيلا (الطابق السادس ناقص باللوح ومستنتج)، وفوكها معبد.",
      "لگوا درج كبير بجهتها الجنوبية، وبوابة ثلاثية جنوب تربطها بإيساگيلا، وبوابة أكبر بالشرق صوب شارع الموكب.",
      "هاي هي اللي أغلب الباحثين يشوفونها الأصل ورا قصة «برج بابل» بالتوراة.",
      "رجّع بناها نبوبولاصّر وابنه نبوخذنصّر الثاني — يعني موجودة بالضبط بهالفترة (القرن السادس ق.م). وبمسلّة من زمن نبوخذنصّر صورتها جنب صورته، ومكتوب يمّها: «إيتيمينانكي، زقّورة بابل».",
      "الصورة المشهورة لبرج بابل (البرج المدوّر بالأقواس) هي لوحة بروغل الأكبر سنة 1563 — رسمها على شكل الكولوسيوم بروما. يعني خيال فنان أوروبي بعد 2000 سنة؛ البرج الحقيقي زقّورة مربّعة مدرّجة من اللبن، مثل اللي بالمدينة هنا.",
      "الإسكندر أمر جنوده يشيلون أنقاضها حتى يرجع يبنيها، بس مات قبل.",
      "مكانها من بصمتها الحقيقية (OpenStreetMap عبر Pleiades).",
    ],
    now: "باقي منها حفرة مربعة بموقع بابل. لوح إيساگيلا بمتحف اللوفر، و«مسلّة برج بابل» رجعت للمتحف العراقي ببغداد بعد 28 سنة بمجموعة خاصة بأوسلو.",
    src: [["Wikipedia — Etemenanki (وبرج بابل)", "https://en.wikipedia.org/wiki/Etemenanki"], ["Iraq (Cambridge, 2024) — The Tower of Babylon stele found in Babylon", "https://www.cambridge.org/core/product/A712F186B2FA1965854911081620467B/core-reader"], ["A. R. George — A Stele of Nebuchadnezzar II (2011)", "https://soas-repository.worktribe.com/OutputFile/451921"], ["Wikipedia — The Tower of Babel (Bruegel)", "https://en.wikipedia.org/wiki/The_Tower_of_Babel_(Bruegel)"], ["Kunsthistorisches Museum Wien — The Tower of Babel (1563)", "https://www.khm.at/en/objectdb/detail/323/"], ["Livius — Etemenanki", "https://www.livius.org/articles/place/babylon/etemenanki/"], ["Ministère de la Culture — The Esagil tablet", "https://archeologie.culture.gouv.fr/orient-cuneiforme/en/architecture-ziggurat"], ["ORACC — Esagil Tablet", "https://oracc.museum.upenn.edu/btto/Q007970"], ["Pleiades — Etemenanki", "https://pleiades.stoa.org/places/142907963"]],
  },
  temenos: {
    i: "🧱", t: "حرم إيتيمينانكي", s: "السور الكبير حول الزقّورة",
    p: [
      "الحرم مساحته حوالي 400 م × 400 م؛ كولدفاي قاس ضلعه الشرقي حوالي 409 م والشمالي تقريباً نفسه.",
      "شارع الموكب على حدّه الشرقي، والقصر الجنوبي شماله، وإيساگيلا جنوبه.",
      "سوره مزدوج بغرف متساوية بين جدران عرضية، وبيه بابين بالشمال وعشر بوابات بأبراج — أكبرها جنوب الضلع الشرقي.",
    ],
    now: "أساساته بموقع بابل.",
    src: [KOL, ["Ancient History Sites — Etemenanki", "https://www.ancient-history-sites.com/?p=133381"]],
  },
  esagila: {
    i: "🛕", t: "إيساگيلا — معبد مردوخ", s: "«البيت اللي راسه عالي» · جنوب الزقّورة",
    p: [
      "أهم معبد ببابل، لمردوخ إله بابل.",
      "حسب كولدفاي: تقريباً مربّع، واجهته الشمالية 79.3 م والغربية 85.8 م، وفناءه الداخلي 31.3 × 37.6 م، وجدرانه 6 م.",
      "وراه ملحق شرقي واجهته الشمالية 89.4 م والشرقية 116 م.",
      "هسه مدفون حوالي 21 م تحت تل عمران.",
    ],
    now: "تحت تل عمران بن علي بموقع بابل.",
    src: [KOL, ["Pleiades — Esagila", "https://pleiades.stoa.org/places/251337021"], ["Livius — Esagila", "https://livius.org/articles/place/babylon/esagila"]],
  },
  bridge: {
    i: "🌉", t: "جسر الفرات", s: "دعامات طابوق مفخور بالقير · من نبوبولاصر أو أول حكم نبوخذنصّر",
    p: [
      "طوله الكلي حوالي 123 م، ولگوا سبع دعامات بالنهر.",
      "كل دعامة حوالي 21 م طول و9 م عرض، وبينها 9 م؛ طابوقها 31 × 31 سم بدون ختم، ومرصوص بالقير.",
      "رأس الدعامة صوب أعلى النهر مدبّب مثل مقدّمة سفينة حتى يشق الماي.",
      "أسطوانة نبوخذنصّر (إي-أولا) تقول إن أبوه نبوبولاصر بنى «دعامات طابوق مفخور لعبور الفرات».",
      "هيرودوت وديودور كتبوا عن حجر، وكولدفاي يرجّح إن الدعامات كانت مسقّفة بالحجر — وسمّاه «أقدم جسر حجر معروف».",
    ],
    now: "بقايا الدعامات انكشفت بالتنقيب 1910 (مجرى الفرات تغيّر من ذاك الوقت).",
    src: [KOL],
  },
  walls: {
    i: "🧱", t: "سور بابل الداخلي المزدوج", s: "إمگور-إنليل ونيميتي-إنليل",
    p: [
      "سورين: الداخلي عرضه 6.5 م، والخارجي 3.72 م، وبيناتهم 7.2 م (يمكن كان طريق عسكري).",
      "أبراج الداخلي كل 18.1 م (كبير وصغير بالتناوب)، وأبراج الخارجي كل 20.5 م.",
      "ارتفاعه ما معروف بالضبط؛ تقديرات كولدفاي بين 12 و24 م. هنا 15 و11 م.",
      "بنى نبوبولاصر السورين، وابنه نبوخذنصّر كبّرهم. وبالشرق سور خارجي أطول — واجهته الشمالية الشرقية وحدها 4400 م.",
    ],
    now: "أجزاء منه منقّبة ومرمّمة بموقع بابل.",
    src: [KOL, ["CDLI — Babylon", "https://cdli.ox.ac.uk/wiki/doku.php?id=babylon"], ["Wikipedia — Walls of Babylon", "https://en.wikipedia.org/wiki/Walls_of_Babylon"]],
  },
  marduk: {
    i: "🚪", t: "بوابة مردوخ", s: "بالسور الشرقي للمدينة الداخلية",
    p: ["وحدة من ثماني بوابات للمدينة الداخلية (أربع بكل جهة من النهر)، ووحدة من الأربع اللي نقّبها كولدفاي.", "اسمها الاحتفالي بالأكدي «شوآشو-ريئي»، وهيرودوت يسمّيها «بوابة بيليدان» (3.155).", "تحدّ حي كُلّاب. مكانها من مخططات كولدفاي وصور الأقمار (بوابة مُعاد بناؤها بالموقع)."],
    now: "مُعاد بناؤها بموقع بابل.",
    src: [["Pleiades — Marduk Gate", "https://pleiades.stoa.org/places/632147764"], ["ORACC — Babylon", "https://oracc.museum.upenn.edu/btmao/babylon/"]],
  },
  urash: {
    i: "🚪", t: "بوابة أوراش", s: "بالسور الجنوبي",
    p: ["حي شوانّا كان يمتد من «بوابة السوق» لـ«بوابة أوراش» (نص تينتير = بابل).", "وحدة من ثماني بوابات للمدينة الداخلية، نقّبها كولدفاي.", "منها يبدي شارع موكب نابو «نابو-ديّان-نيشيشو» لإيساگيلا؛ وبعيد أكيتو تمثال نابو الجاي من بورسيبا ينطر بيها (Livius)."],
    now: "موقعها بجنوب موقع بابل.",
    src: [["Pleiades — Uraš Gate", "https://pleiades.stoa.org/places/438874660/imagery-location-of-the-urash-gate-at-babylon"], ["Pleiades — Šuanna", "https://pleiades.stoa.org/places/856859069"], ["ORACC — Babylon", "https://oracc.museum.upenn.edu/btmao/babylon/"], ["Livius — Akitu Festival", "https://www.livius.org/articles/religion/akitu/"]],
  },
  home: {
    i: "🏠", t: "بيتك — بيت بحي مرگس", s: "دراستي بالمنصة · مكان رمزي",
    p: [
      "حي مرگس هو الحي السكني اللي انكشف ببابل؛ رويتر وثّق 18 بيت من العصر البابلي الحديث (1907–1912).",
      "البيوت حول حوش بالنص يجيب الضوه والهوا؛ ببيت I الحوش حوالي 100 م² والمساحة الكلية حوالي 397 م².",
      "البيوت هناك تتراوح من حوالي 100 لأكثر من 1000 م²، والشوارع مايلة حوالي 16° غرب الشمال (كولدفاي).",
    ],
    now: "بيوت مرگس منقّبة بموقع بابل. هالبيت بالذات رمزي.",
    src: [["Ancient History Sites — Merkes houses", "https://www.ancient-history-sites.com/?p=137711"], ["Neo-Babylonian households (Łódź)", "https://czasopisma.uni.lodz.pl/archaeo/article/download/6723/6320/18182"], ["Bielefeld 2024 — Babylon-Merkes (Kaskal 21)", "https://edizionicafoscari.it/editorial-files/journals/000028/2024/000381/ef_art_002135_kaskal_21_2024_bielefeld_21211_2024-10-14_11-51-19.html"], KOL],
  },
  asu: {
    i: "🌿", t: "بيت الآسو — الطبيب", s: "Hx50 بالمنصة · مكان رمزي",
    p: [
      "«الآسو» كلمة أكدية تنترجم «طبيب»: يعالج الكسور والجروح ويسوي أدوية، وجنبه «الآشيبو» (المعزّم).",
      "«دليل التشخيص» (ساكيكو) جمعه الكاتب إيساگيل-كين-أبلي بعهد الملك أداد-أبلا-إدينا (1067–1046 ق.م): أعراض المريض ← اسم المرض وسببه ومآله — مثل أخذ الهستري.",
      "هالبيت رمزي بحي مرگس.",
    ],
    now: "نصوص الطب البابلي وصلتنا على ألواح طين مسمارية.",
    src: [["Würzburg — Experts: exorcists, physicians", "https://phil.uni-wuerzburg.de/cmawro/magic-witchcraft/experts"], ["CDLI — Medical texts", "https://cdli.ox.ac.uk/wiki/medical_texts"], ["Wikipedia — Esagil-kin-apli", "https://en.wikipedia.org/wiki/Esagil-kin-apli"]],
  },
  river: {
    i: "🌊", t: "الفرات (أرختو)", s: "الموسيقى والأصوات بالمنصة",
    p: [
      "فرع من الفرات (أرختو، يقابله شط الحلة هسه) يقسم بابل لنصّين: بابل الشرقية والغربية.",
      "عرضه بالفيضان 100–200 م (كولدفاي)، وعليه الجسر الحجري (123 م).",
      "أيام نبوخذنصّر كان يمر غرب القصر الجنوبي؛ وبالعصر الفارسي تحوّل وصار يلف شرق القصر.",
      "مجراه بالمدينة تقريبي: جنب القصر ينحرف غرب (التحصين الغربي انبنى بالنهر)، وجنوب إيساگيلا ينحرف شرق حتى البوابات والأحياء الغربية تطلع غربه (Pleiades).",
      "هيرودوت وصف قواربه: مدوّرة مثل الدرع، من جلود على هيكل صفصاف، ينزلون بيها من أرمينيا ويه حمار حي (التاريخ 1.194).",
    ],
    now: "المجرى تغيّر، وهسه أغلب بابل الغربية تحت مجرى النهر أو جنبه.",
    src: [["ORACC — Babylon", "https://oracc.museum.upenn.edu/btmao/babylon/"], KOL, ["CDLI — Babylon", "https://cdli.ox.ac.uk/wiki/doku.php?id=babylon"], ["Herodotus, Histories 1.194 (Perseus)", "https://cts.perseids.org/read/greekLit/tlg0016/tlg001/perseus-eng2/1.194.1-1.194.5"]],
  },
  /* --- 🚪 البوابات الثمانية (أربع بكل جهة من الفرات — ORACC) --- */
  zababa: {
    i: "🚪", t: "بوابة زبابا", s: "بالسور الشرقي · جنوب بوابة مردوخ",
    p: ["وحدة من أربع بوابات للمدينة الداخلية نقّبها كولدفاي بأول القرن العشرين.", "اسمها الاحتفالي بالأكدي «إزير-آرشو» = «تكره مهاجمها».", "هيرودوت يسمّيها «البوابة الكيسية» (3.155). وهي الحد الشرقي لحي TE.E (تِنتِر V).", "هنا على خط السور (موقعها الحقيقي يبعد حوالي 45 م)."],
    now: "مكانها بشرق موقع بابل.",
    src: [["Pleiades — Zababa Gate", "https://pleiades.stoa.org/places/794488651"], ["Isimu (UAM) — أسماء بوابات بابل", "https://revistas.uam.es/isimu/article/download/3682/3920/7209"], ["ORACC — Babylon", "https://oracc.museum.upenn.edu/btmao/babylon/"]],
  },
  king: {
    i: "🚪", t: "بوابة الملك (أبول-شرّي)", s: "بالسور الغربي للمدينة الغربية",
    p: ["اسمها الاحتفالي «ليبور-نادوشو» = «ليزدهر مؤسسها» (تِنتِر = بابل، اللوح الخامس).", "بناها نبوخذنصّر الثاني حوالي 575 ق.م — ووحدة من أربع بوابات غربية ما انحفرت.", "موقعها مقترح على تل بيه آثار السور الغربي (Pleiades، من مخطط Pedersén 2021)."],
    now: "الموقع المقترح تل بغرب بابل.",
    src: [["Pleiades — King's Gate", "https://pleiades.stoa.org/places/897449051"], ["ORACC — Babylon", "https://oracc.museum.upenn.edu/btmao/babylon/"]],
  },
  enlil: {
    i: "🚪", t: "بوابة إنليل", s: "بالسور الشمالي للمدينة الغربية",
    p: ["توصل لحي باب-لوگال-إرّا. اسمها الاحتفالي بالأكدي «إنليل-مونبّيرشو».", "ما انحفرت؛ موقعها مقترح وغير مؤكد (Pleiades، من مخطط Pedersén 2021)، وهنا منقولة لأقرب خط سور."],
    now: "غرب شط الحلة تقريباً.",
    src: [["Pleiades — Enlil Gate", "https://pleiades.stoa.org/places/704495840"], ["ORACC — Babylon", "https://oracc.museum.upenn.edu/btmao/babylon/"]],
  },
  adad: {
    i: "🚪", t: "بوابة أدد", s: "بالمدينة الغربية · جنب حي nu-?-ù",
    p: ["بناها نبوخذنصّر الثاني حوالي 575 ق.م، غرب حي nu-?-ù مباشرة (Pleiades).", "ما انحفرت؛ موقعها مقترح على تل بيه آثار السور (Pedersén 2021) — وهنا منقولة لأقرب خط سور."],
    now: "الموقع المقترح بجنوب غرب بابل.",
    src: [["Pleiades — Adad Gate", "https://pleiades.stoa.org/places/223954669"], ["ORACC — Babylon", "https://oracc.museum.upenn.edu/btmao/babylon/"]],
  },
  shamash: {
    i: "🚪", t: "بوابة شمش", s: "جنوب-غرب المدينة · جنوب حي توبا",
    p: ["بناها نبوخذنصّر الثاني حوالي 575 ق.م، وهي الحد الجنوبي لحي توبا (تِنتِر V).", "ما انحفرت؛ موقعها مقترح من مخطط Pedersén 2021 (Pleiades).", "لهذا رسمنا الفرات يمر شرقها، حتى تبقى بالمدينة الغربية."],
    now: "الموقع المقترح بجنوب بابل.",
    src: [["Pleiades — Šamaš Gate", "https://pleiades.stoa.org/places/386554382"], ["Pleiades — Tuba", "https://pleiades.stoa.org/places/89975947"], ["ORACC — Babylon", "https://oracc.museum.upenn.edu/btmao/babylon/"]],
  },
  /* --- 🏛️ معالم جديدة --- */
  vaulted: {
    i: "🏛️", t: "البناية المقبّبة — هاي هي الجنائن المعلّقة؟", s: "بالزاوية الشمالية الشرقية للقصر الجنوبي",
    p: [
      "14 غرفة متشابهة على جانبي ممر بالنص، سقوفها أقبية، ويحيطها سور قوي وممر ضيّق (كولدفاي).",
      "بغرفة منها بئر غريب بثلاث فتحات متلاصقة؛ كولدفاي ظنّه آلة ترفع الماي بسلسلة دلاء، مثل الدولاب.",
      "النصوص تذكر الحجر بمكانين بس ببابل: السور الشمالي للقصر و«الجنائن المعلّقة» — وهنا استعملوا حجر، فكولدفاي قال: هاي هي الجنائن (اللي وصفها بيروسوس وكتيسياس وسترابو).",
      "بس بنفس المكان لگوا حوالي 290 لوح إداري: زيت وحبوب وتمر وتوابل من سنة 10 لـ35 من حكم نبوخذنصّر، منها حصص زيت ملك يهوذا المنفي يهوياكين («ياؤ-كينو»). فالأرجح اليوم مخازن وإدارة (أندرو جورج).",
      "السقف هنا يبين الأقبية نفسها؛ شنو كان فوكها ما معروف.",
    ],
    now: "بموقع بابل. ولوح حصص يهوياكين (VAT 16378) ببرلين.",
    src: [KOL, ["Andrew George — Palace names and epithets, and the vaulted building", "https://core.ac.uk/download/2788228.pdf"], ["Wikipedia — Jehoiachin's Rations Tablets", "https://en.wikipedia.org/wiki/Jehoiachin%27s_Rations_Tablets"], ["Pedersén — Neo-Assyrian texts from Nebuchadnezzar's Babylon (journal.fi)", "https://journal.fi/store/article/view/52462/16272"]],
  },
  outwork: {
    i: "🛡️", t: "التحصين الغربي", s: "قلعة نبوخذنصّر بمجرى الفرات · غرب القصر",
    p: [
      "بناه نبوخذنصّر بمكان كان يجري بيه الفرات، غرب القصر الجنوبي، ونقرة ضيّقة تفصله عن سور خندق القصر (كولدفاي).",
      "جدرانه عرضها 20–25 م، من طابوق نبوخذنصّر مرصوص بالقير.",
      "كولدفاي ربطه بأسطوانة نبوخذنصّر من سپّار: تحصين عظيم «بالنهر» من القير والطابوق يحمي إيساگيلا وبابل.",
      "شكله وارتفاعه هنا تقدير.",
    ],
    now: "بقاياه بموقع بابل (فوكه شالوه سرّاق الطابوق).",
    src: [KOL],
  },
  rwall: {
    i: "🧱", t: "سور النهر — نبونيد وأرختو", s: "على ضفة الفرات الشرقية",
    p: [
      "سور نبونيد على الضفة: عرضه 7.67 م، وأبراج عريضة (7.3 م) وضيّقة (6.3 م) بالتناوب كل حوالي 19 م (كولدفاي).",
      "جنب القصر ينعطف غرب ويلتزق بالزاوية الجنوبية الغربية للتحصين الغربي.",
      "وراه أرصفة أقدم: «سور أرختو» مال نبوبولاصر، طابوق مفخور بالقير، ومختوم: سوّاه «لمردوخ».",
      "ارتفاعه هنا تقدير.",
    ],
    now: "انكشف بالتنقيب 1910–1911 من القصر لتل عمران.",
    src: [KOL],
  },
  summer: {
    i: "🏯", t: "القصر الصيفي — تل بابل", s: "أقصى شمال بابل · على رأس السور الخارجي",
    p: [
      "قصر لنبوخذنصّر الثاني على أقصى رأس شمالي للسور الخارجي (Pleiades).",
      "اسمه بالأكدي «نبيوم-كودوري-أصور-ليبلط-لولبّير-زانين-إيساگيلا» — ترجمة تقريبية: «ليعيش نبوخذنصّر، ويطول عمر راعي إيساگيلا».",
      "تلّه اليوم أعلى خرائب بابل، والرحّالة بييترو ديلا فالي حفر بيه سنة 1616.",
      "بعض الباحثين يشوفون إن الفرس استعملوه أو بنوه — مسألة بيها نقاش. شكله ومقاسه هنا تقريبي.",
    ],
    now: "تل بابل بشمال الموقع.",
    src: [["Pleiades — Tell Babil", "https://pleiades.stoa.org/places/894126"], ["Münster GoviB — Babylon", "https://uni-muenster.de/GoviB/babylon/index.html"], ["Babylon in the Persian period (academia.edu)", "https://www.academia.edu/45618239/"]],
  },
  lion: {
    i: "🦁", t: "أسد بابل", s: "بازلت أسود · أسد يدوس رجل",
    p: [
      "تمثال بازلت أسود طوله حوالي 2 م، على قاعدة علوها متر (ويكيبيديا).",
      "كولدفاي لگاه بالزاوية الشمالية الشرقية للقصر الرئيسي، ما مكمّل — «بعده منحوت تقريبي» — وقال صعب يكون أقدم من نبوخذنصّر.",
      "أصله مختلف عليه: يمكن نبوخذنصّر، وأغلب الخبراء اليوم يشوفونه حثّي. وبظهره آثار تدل إنه كان يشيل تمثال الإلهة عشتار قاعدة (WMF).",
      "أول من وثّقه كلوديوس ريتش سنة 1817.",
    ],
    now: "واقف بموقع بابل، ورمّموه سنة 2013 (صندوق الآثار العالمي).",
    src: [KOL, ["Wikipedia — Lion of Babylon (statue)", "https://en.wikipedia.org/wiki/Lion_of_Babylon_(statue)"], ["World Monuments Fund — The Lion of Babylon", "https://www.wmf.org/node/17278"]],
  },
  /* --- 🧺 الحياة اليومية (اللي تتحرك بالمدينة) --- */
  quffa: {
    i: "🛶", t: "القفّة — قوارب هيرودوت", s: "اللي تشوفها نازلة ويا الفرات",
    p: [
      "«قواربهم اللي تنزل لبابل كلها من جلود ومدوّرة مثل الدرع» — هيكلها صفصاف، والجلد يلفّها من برّه (هيرودوت، التاريخ 1.194).",
      "يملونها قصب ويحمّلونها، وأغلب حمولتها براميل من خشب النخل.",
      "يقودها رجلين واقفين، كل واحد بمجذاف: واحد يسحب والثاني يدفع. وبكل وحدة حمار حي، والكبيرة بيها أكثر.",
      "ببابل يبيعون الهيكل والقصب، ويحمّلون الجلود عالحمير ويرجعون لأرمينيا — لأن ما يكدرون يصعدون ضد التيار.",
    ],
    now: "هيرودوت (حوالي 484–425 ق.م) نقل وصفها — ويمكن ما شاف بابل بنفسه.",
    src: [["Herodotus, Histories 1.194 (Perseus)", "https://cts.perseids.org/read/greekLit/tlg0016/tlg001/perseus-eng2/1.194.1-1.194.5"], ["Herodotus 1.194 (Macaulay translation)", "https://lexundria.com/hdt/1.194/mcly"], ["World History Encyclopedia — Herodotus on Babylon", "https://www.worldhistory.org/article/84/herodotus-on-babylon/"]],
  },
  people: {
    i: "🧑", t: "أهل بابل — شلون يلبسون", s: "الناس اللي تمشي بشارع الموكب والأزقّة",
    p: [
      "ثوب كتان طويل للكعب، وفوكه ثوب صوف، ويتلفّون بعباية بيضة؛ ونعالهم مثل نعال بيوتيا (هيرودوت 1.195).",
      "شعرهم طويل ومغطّى بقبعات، ويتعطّرون.",
      "«كل رجّال عنده ختم وعصا»، وعلى راس كل عصا شكل: تفاحة، وردة، زنبقة، نسر… — ولهذا الرجال بالمدينة يمشون بعصي.",
      "والحمير دوابّ الحمل — بالشوارع وحتى بالقفف.",
    ],
    now: "الأختام الأسطوانية البابلية بمتاحف العالم.",
    src: [["Herodotus, Histories 1.195 (Perseus)", "https://cts.perseids.org/read/greekLit/tlg0016/tlg001/perseus-eng2/1.194.3-1.195.2"]],
  },
  hello: {
    i: "👑", t: "تحية رسائل بابل", s: "هيچ كانت تبدي الرسائل للملك",
    p: [
      "الرسائل البابلية للملك تبدي بتحية ثابتة: «العافية للملك سيّدي!» (lū šulmu ana šarri bēlīya).",
      "وبعدها: «نابو ومردوخ يباركون الملك سيّدي!» (Nabû u Marduk ana šarri bēlīya likrubū).",
      "نابو إله الكتابة والحكمة، ومردوخ إله بابل — وإنت هنا الملك.",
    ],
    now: "الرسائل محفوظة ومنشورة كاملة بمشروع ORACC (أرشيف الدولة الآشورية).",
    src: [["ORACC — SAA 19 134 (رسالة نابو-دامق، بالبابلية)", "https://oracc.museum.upenn.edu/saao/saa19/P393675"], ["ORACC — SAA 10 176", "https://oracc.museum.upenn.edu/saao/saa10/P334126/html"], ["Iraq (Cambridge) — A Letter From Šamaš-šumu-ukīn to Esarhaddon", "https://cambridge.org/core/journals/iraq/article/letter-from-samassumuukin-to-esarhaddon/EE7F5E973C488984E53199AE611C53E6"]],
  },
  seal: {
    i: "🔏", t: "ختمك الأسطواني — kunukku", s: "«كل رجّال عنده ختم» — هيرودوت 1.195",
    p: [
      "هيرودوت يگول كل بابلي عنده ختم وعصا. الختم الأسطواني (kunukku) يندحرج على الطين الطري فيطبع صورته — هيچ يوقّعون الألواح ويثبتون هويّتهم.",
      "أشهر نقش بأختام بابل الحديثة: متعبّد واقف أو راكع، رافع إيديه گدّام رموز الآلهة على منصّة — المسحاة رمز مردوخ، والقلم رمز نابو — وبالسما هلال ونجوم. وبعضها بيه كتابة.",
      "ختمك يتولّد من حسابك: نفس الرموز الحقيقية بترتيب خاص بيك، واسمك بلوحة الكتابة — محد عنده نفسه.",
    ],
    now: "ختم مثله من العقيق (chalcedony): طوله 2.8 سم وقطره 1.3 سم — بمجموعة مورگن بنيويورك.",
    src: [["Herodotus, Histories 1.195 (Perseus)", "https://cts.perseids.org/read/greekLit/tlg0016/tlg001/perseus-eng2/1.194.3-1.195.2"], ["ISAW — Cylinder seal: worshipper, spade and stylus, stars and crescent", "https://isaw.nyu.edu/exhibitions/ishtar-gate/objects/cylinder-seal-spade-stylus"], ["The Met — Stamp seal with cultic scene (86.11.35)", "https://www.metmuseum.org/art/collection/search/321655"], ["The Morgan — Porada: worshiper before symbols", "https://www.themorgan.org/print/160141"], ["World History Encyclopedia — Cylinder seal (kunukku)", "https://www.worldhistory.org/cylinder_seal/"]],
  },
  market: {
    i: "🧺", t: "السوق — sūqu", s: "طلباتك للممثلية: اسأل، واللي يعرف يجاوبك",
    p: [
      "«سوق» نفسها كلمة أكدية: sūqu = شارع — وصلت للعربي عن طريق الآرامية.",
      "هيرودوت (1.197) يحچي إن البابليين چانوا يجيبون اللي عنده علّة للساحة العامة، وكل واحد يعبر ويعرف علاجها — جرّبه بنفسه أو شافه — يوگف وينصحه؛ وما يصير أحد يعبر بدون ما يسأل شبيك.",
      "بس انتبه: الألواح تكذّب نص الكلام — ببابل چان اكو «آسو» (طبيب) و«آشيبو» (معالج)، فهيرودوت شاف عادة وعمّمها.",
      "ومكان السوق ببابل ما معروف بالضبط؛ حطّيناه بشارع الجسر.",
    ],
    now: "بالمنصة: هنا طلباتك وأسئلتك للممثلية — مثل الساحة: تسأل، واللي يعرف يجاوبك.",
    src: [["Herodotus 1.197 (Godley)", "https://fgh.perseids.org/read/greekLit/tlg0016/tlg001/perseus-eng2/1.196.3-1.199.1"], ["World History Encyclopedia — Medicine in Ancient Mesopotamia", "https://www.worldhistory.org/article/687/medicine-in-ancient-mesopotamia/"], ["Würzburg — The experts (āšipu and asû)", "https://phil.uni-wuerzburg.de/cmawro/magic-witchcraft/experts"], ["Wiktionary — سوق (من الأكدية sūqum)", "https://www.wiktionary.com/wiki/%D8%B3%D9%88%D9%82"]],
  },
  akitu: {
    i: "🎉", t: "أكيتو — رأس السنة البابلية", s: "أول 12 يوم من نيسانو، لمردوخ وابنه نابو",
    p: [
      "أكيتو ينحتفل بمكانين: إيساگيلا (معبد مردوخ)، و«بيت رأس السنة» برّه المدينة من جهة الشمال.",
      "اليوم 4: تنقرا ملحمة الخلق «إينوما إيليش» گدّام تمثال مردوخ.",
      "اليوم 8: الآلهة تتجمّع بمعبد مردوخ، وبعدين موكب تماثيل مردوخ والآلهة يطلع من بوابة عشتار لبيت أكيتو برّه السور. واليوم 11: يرجعون بموكب نصر.",
      "سجلّات بابل تگول عن نبوخذنصّر الثاني: «أخذ إيد بيل وابن بيل واحتفل بأكيتو» — بيل = مردوخ، وابنه = نابو.",
      "بالمنصة: بأيام أكيتو تطلعلك بطاقة بالرئيسية، وباليوم 8 و11 الموكب يمشي بشارع الموكب لحد 2 الظهر. شكل الموكب تقريبي: النصوص تذكر الملك والتماثيل والكهنة، بس شلون انشالت التماثيل بالضبط ما معروف.",
    ],
    now: "الآشوريين والسريان بعدهم يحتفلون برأس السنة «أكيتو» بنيسان. والتاريخ بالمنصة من التقويم البابلي المحسوب (ممكن يفرق يوم عن الهلال الحقيقي).",
    src: [["ASOR — ANE Today: A Babylonian Festival and Ritual Humiliation", "https://www.asor.org/anetoday/2022/09/babylonian-festival-and-ritual-humiliation"], ["Livius — Akitu Festival", "https://www.livius.org/articles/religion/akitu/"], ["Encyclopedia.com — Akitu (Babylonian chronicles)", "https://encyclopedia.com/environment/encyclopedias-almanacs-transcripts-and-maps/akitu"], ["Wikipedia — Akitu", "https://en.wikipedia.org/wiki/Akitu"]],
  },
  worldmap: {
    i: "🗺️", t: "خريطة العالم البابلية", s: "لوح سِپّار — BM 92687",
    p: [
      "لوح طين صغير (12.2 × 8.2 سم) من سِپّار، من العصر البابلي الحديث أو الأخميني المبكر — من أقدم خرايط العالم.",
      "العالم قرص يحوطه «النهر المرّ» (البحر المالح)، والفرات ينزل من الشمال للجنوب، وبابل مستطيل عليه، وتحت «المستنقع» و«المصب».",
      "الدواير الصغيرة مدن ومناطق (منها آشور ودير)، وبرّه النهر المرّ 8 «ناگو» — مناطق بعيدة على شكل مثلثات — وجنب وحدة منها: «مكان ما تنشاف بيه الشمس».",
      "بـ«الألواح»: المدينة هي المستطيل، أماكن المنصة دواير مثل المدن، والأدوات الثمانية بالمثلثات الثمانية.",
    ],
    now: "بالمتحف البريطاني بلندن (BM 92687).",
    src: [["British Museum — Map of the world (BM 92687)", "https://www.britishmuseum.org/collection/image/1020721001"], ["British Museum — the eight nagu", "https://www.britishmuseum.org/collection/image/419307001"], ["Wikipedia — Babylonian Map of the World", "https://en.wikipedia.org/wiki/Babylonian_Map_of_the_World"]],
  },
  tannur: {
    i: "🔥", t: "التنّور — دخان البيوت", s: "الدخان الخفيف اللي يطلع من أحواش البيوت",
    p: [
      "كلمة «تنّور» نفسها أصلها أكدي: tinūru — وصلتنا عن طريق الآرامية (tannūrā).",
      "فرن طين أسطواني فتحته من فوك؛ يلزگون العجين على جداره من جوّه ويطلّعوه بعد لحظات — وإله غطاء. شكله وطريقته مثل التنور العراقي (Limet 2002).",
      "مكان التنور بكل بيت ببابل ما موثّق؛ الدخان هنا تقريب من أحواش بعض بيوت الأحياء.",
      "والدخان يميل للجنوب الشرقي ويا «الشمال»: الريح الشمالية الغربية الغالبة بالعراق اليوم.",
    ],
    now: "خبز التنور بعده الخبز الأشهر بالعراق.",
    src: [
      ["Henri Limet, «Pains et fours dans le Proche-Orient ancien», Civilisations 49 (2002)", "https://core.ac.uk/download/224263541.pdf"],
      ["Wiktionary — tandoor (from Akkadian tinūru)", "https://en.wiktionary.org/wiki/tandoor"],
      ["Wikipedia — Khubz (tannur bread in Iraq)", "https://en.wikipedia.org/wiki/Khubz"],
      ["Wikipedia — Shamal (wind)", "https://en.wikipedia.org/wiki/Shamal_(wind)"],
    ],
  },
  palms: {
    i: "🌴", t: "النخيل", s: "على ضفاف الفرات وبالبساتين",
    p: [
      "هيرودوت يكتب إن النخل يغطي السهل، ومنه ياكلون ويسوون خمر وعسل.",
      "ويوصف التلقيح: يربطون ثمر «الذكر» بالنخلة اللي تثمر، حتى التمر ينضج وما يوكع (التاريخ 1.193).",
      "بالمنصة: نخل على ضفاف الفرات والقناة وبساتين برّه السور؛ والنخل بأحواش بعض البيوت تقدير مو منقول من نص.",
    ],
    now: "النخيل بعده حول بابل والحلة.",
    src: [["Herodotus, Histories 1.193 (Perseus)", "https://cts.perseids.org/read/greekLit/tlg0016/tlg001/perseus-eng2/1.193.5-1.194.3"]],
  },
  /* --- 🗺️ أحياء بابل العشرة (تِنتِر = بابل، اللوحين الرابع والخامس) --- */
  q_eridu: {
    i: "🗺️", t: "إريدو — القلب الديني", s: "حي بالمدينة الشرقية · إيساگيلا والزقّورة",
    p: ["حسب تِنتِر بيه 13 معبد، والزقّورة إيتيمينانكي، وإيساگيلا معبد مردوخ.", "حدوده: شوانّا جنوب، كا-دِنگِرّا شمال، كُلّاب شرق، ونهر أرختو غرب.", "اسمه نفس اسم المدينة السومرية القديمة إريدو."],
    now: "تل عمران وحفرة الزقّورة بموقع بابل.",
    src: [["Pleiades — Eridu (Babylon)", "https://pleiades.stoa.org/places/54136919"], ["ORACC — Babylon", "https://oracc.museum.upenn.edu/btmao/babylon/"]],
  },
  q_shuanna: {
    i: "🗺️", t: "شوانّا", s: "أقصى جنوب المدينة الشرقية",
    p: ["يمتد من «بوابة السوق» شمال لبوابة أوراش جنوب (تِنتِر V).", "بيه معبدين بس حسب تِنتِر IV: إي-شاسورا (إشخارا) وإي-خورساگ-تيلا (ننورتا).", "منه يمر شارع موكب نابو من بوابة أوراش لإيساگيلا. وبوثائق بيع الأراضي اسمه «شومان»."],
    now: "منطقة إيشان الأسود بموقع بابل.",
    src: [["Pleiades — Šuanna", "https://pleiades.stoa.org/places/856859069"], ["ORACC — Babylon", "https://oracc.museum.upenn.edu/btmao/babylon/"]],
  },
  q_kadingirra: {
    i: "🗺️", t: "كا-دِنگِرّا", s: "شمال المدينة الشرقية · بوابة عشتار والقصر",
    p: ["اسمه نفس الكتابة السومرية لاسم بابل (KÁ.DINGIR.RA، اللي فهموها «باب الآلهة»).", "حدوده من «البوابة الكبرى» جنوب لبوابة عشتار شمال (تِنتِر V).", "بيه أربع معابد: إي-ماخ (ننماخ)، عشتار أكد، نابو شا خاري، وإي-خيلي-كالاما (أشراتو) — وبيه القصر الملكي."],
    now: "تل القصر (الكصر) وتل الصحن.",
    src: [["Pleiades — Ka-dingirra", "https://pleiades.stoa.org/places/54136920"], ["Münster GoviB — Babylon", "https://uni-muenster.de/GoviB/babylon/index.html"], ["ORACC — Babylon", "https://oracc.museum.upenn.edu/btmao/babylon/"]],
  },
  q_newcity: {
    i: "🗺️", t: "المدينة الجديدة (آلو إشّو)", s: "شمال-شرق المدينة الشرقية",
    p: ["حي موثّق بالنصوص من أواخر العصر البابلي القديم.", "كا-دِنگِرّا غربه، والسور شماله، وكُلّاب شرقه وجنوبه.", "بيه (تِنتِر IV) معبد «عشتار النجمة» إي-أنداسايا، ومعبد إي-كيتوش-گيرزال، ومنصّة إي-أورونانام."],
    now: "شرق تل القصر.",
    src: [["Pleiades — New City/Newtown", "https://pleiades.stoa.org/places/54136921"], ["ORACC — Tintir IV", "https://oracc.museum.upenn.edu/btto/Q000305"]],
  },
  q_kullab: {
    i: "🗺️", t: "كُلّاب", s: "شرق المدينة · عند بوابة مردوخ",
    p: ["المدينة الجديدة شماله وغربه، وإريدو غربه، والسور شرقه، وTE.E جنوبه.", "بيه (تِنتِر IV) معبد إله القمر سين «إي-كيش-نو-گال»، ومعابد إي-ميكيليبورور وإي-أورگوبّا وإي-ساگ."],
    now: "شرق موقع بابل.",
    src: [["Pleiades — Kullab", "https://pleiades.stoa.org/places/5066375"], ["ORACC — Tintir IV", "https://oracc.museum.upenn.edu/btto/Q000305"]],
  },
  q_tee: {
    i: "🗺️", t: "TE.E (تي، لو كيسيري)", s: "أقصى جنوب-شرق المدينة",
    p: ["قراءة اسمه مو أكيدة: «تي» لو «كيسيري».", "حدّه الشرقي بوابة زبابا (تِنتِر V).", "بيه منصّة الآلهة الأنوناكي «إي-كاگولا» ومعابد مثل إي-دوركوگا وإي-ميأورور."],
    now: "جنوب شرق موقع بابل.",
    src: [["Pleiades — TE.E", "https://pleiades.stoa.org/places/5066376"], ["ORACC — Babylon", "https://oracc.museum.upenn.edu/btmao/babylon/"]],
  },
  q_bablug: {
    i: "🗺️", t: "باب-لوگال-إرّا", s: "شمال المدينة الغربية",
    p: ["النهر شرقه، وكومار جنوبه، والسور شماله ويطلع منه ببوابة إنليل.", "بيه 3 معابد حسب تِنتِر، منها «إي-گيشخور-أنكيا» معبد الإلهة بيليت-نينوا.", "اليوم أغلبه صار شرق شط الحلة لأن مجرى النهر تغيّر."],
    now: "حوالي شط الحلة.",
    src: [["Pleiades — Bāb-Lugalerra", "https://pleiades.stoa.org/places/633091640"], ["ORACC — Babylon", "https://oracc.museum.upenn.edu/btmao/babylon/"]],
  },
  q_kumar: {
    i: "🗺️", t: "كومار", s: "وسط المدينة الغربية",
    p: ["النهر شرقه، وباب-لوگال-إرّا شماله، وتوبا جنوبه.", "أول ذكر إله بالعصر البابلي القديم.", "بيه 7 معابد حسب تِنتِر IV، مثل إي-نام-تيلا."],
    now: "غرب شط الحلة.",
    src: [["Pleiades — Kumar", "https://pleiades.stoa.org/places/633091639"], ["ORACC — Babylon", "https://oracc.museum.upenn.edu/btmao/babylon/"]],
  },
  q_tuba: {
    i: "🗺️", t: "توبا", s: "جنوب المدينة الغربية",
    p: ["حدّه الجنوبي بوابة شمش، والشرقي نهر أرختو (تِنتِر V).", "بيه 3 معابد (تِنتِر IV): إي-كيتوش-گارزا، إي-ساباد، إي-شيدّو-كيشارا."],
    now: "جنوب غرب الموقع.",
    src: [["Pleiades — Tuba", "https://pleiades.stoa.org/places/89975947"], ["ORACC — Babylon", "https://oracc.museum.upenn.edu/btmao/babylon/"]],
  },
  q_nux: {
    i: "🗺️", t: "nu-?-ù — الحي اللي اسمه ممسوح", s: "أقصى غرب المدينة",
    p: ["اسمه تالف أو ما ينقرا بكل نسخ تِنتِر V اللي وصلتنا.", "ما بيه ولا معبد أو منصّة، فما ينذكر بتِنتِر IV.", "تحدّه الأسوار، ويطلع منه ببوابة أدد (ويمكن بوابة الملك)."],
    now: "أقصى غرب بابل.",
    src: [["Pleiades — nu-x-ù", "https://pleiades.stoa.org/places/633091638"], ["ORACC — Babylon", "https://oracc.museum.upenn.edu/btmao/babylon/"]],
  },
  stele: {
    i: "🗿", t: "المسلّة", s: "بنك الأسئلة بالمنصة · مكان رمزي",
    p: ["هالساحة والمسلّة رمزية — ماكو مسلّة معروفة بهالمكان.", "بنك الأسئلة بالمنصة يسكن هنا."],
    now: "—",
    src: [["Pleiades — Babylon", "https://pleiades.stoa.org/places/893951"]],
  },
};

/* ---------- 🏺 أسماء الأماكن بالأكدي والسومري (ألواح الطين بشريط كل مكان) ---------- */
const WT = (w, u) => ["Wiktionary — " + w, u];
Object.assign(CITY, {
  t_feed: {
    i: "📢", t: "nāgiru — المنادي", s: "اسم «المنادي» بالأكدي",
    p: ["nāgiru بالأكدي = المنادي (herald): اللي يعلن الأوامر والأخبار للناس بصوت عالي.", "وهنا بالمنصة هو مكان التبليغات — نفس الشغلة."],
    nowT: "هنا:", now: "المنادي = تبليغات الممثلية، ويمّها بوابة عشتار.",
    src: [["CAD — The Assyrian Dictionary, N/1 (nāgiru)", "https://isac.uchicago.edu/sites/default/files/uploads/shared/docs/cad_n1.pdf"]],
  },
  t_lectures: {
    i: "📚", t: "é-dub-ba-a — بيت الألواح", s: "المدرسة بالسومري",
    p: ["é-dub-ba-a (إدوبّا) = مدرسة الكتبة. حرفياً «البيت اللي تنوزّع بيه الألواح».", "بالأكدي إلها اسم ثاني: bīt ṭuppi — «بيت اللوح».", "المدير اسمه «أبو بيت الألواح»، والطلاب يتعلمون الكتابة على ألواح طين بالقلم القصب."],
    nowT: "هنا:", now: "بيت الألواح = محاضراتك، وبالمدينة هو معبد نابو إله الكتابة.",
    src: [["Wikipedia — Eduba", "https://en.wikipedia.org/wiki/Eduba"], ["World History Encyclopedia — Mesopotamian Education", "https://www.worldhistory.org/article/2203/mesopotamian-education/"], WT("bītum (bīt ṭuppim = school)", "https://en.wiktionary.com/wiki/b%C4%ABtum")],
  },
  t_qbank: {
    i: "🗿", t: "narû — المسلّة", s: "حجر منقوش ينكتب عليه",
    p: ["narû بالأكدي = مسلّة: حجر قايم ينكتب عليه.", "قوانين حمورابي نفسها تسمّي الحجر اللي انكتبت عليه narû، والملوك يكتبون عليها أعمالهم.", "وهنا المسلّة بنك الأسئلة: تنقش جوابك وتشوف وين وصلت."],
    nowT: "هنا:", now: "المسلّة = بنك الأسئلة.",
    src: [["Ministère de la Culture — Glossaire: Nâru", "https://archeologie.culture.gouv.fr/orient-cuneiforme/en/glossary/naru"], ["SEAL (Hebrew University) — narûm «stele», Hammurabi epilogue", "https://seal.huji.ac.il/indices?page=126"], ["World History Encyclopedia — Mesopotamian Naru Literature", "https://www.worldhistory.org/Mesopotamian_Naru_Literature"]],
  },
  t_info: {
    i: "🏠", t: "bītu — بيت", s: "«بيتك» بالأكدي",
    p: ["bītu بالأكدي = بيت — نفس كلمتنا، لأن الأكدية والعربية لغات سامية أخوات (من الأصل القديم *bayt).", "وbītu عدهم تعني هم «العائلة»، وbīt ilim «بيت الإله» = المعبد."],
    nowT: "هنا:", now: "بيتك = دراستي: تقدّمك وموادك.",
    src: [WT("bītum", "https://en.wiktionary.com/wiki/b%C4%ABtum")],
  },
  t_admin: {
    i: "🏛️", t: "ekallu — القصر", s: "من السومري é-gal «البيت الكبير»",
    p: ["é-gal بالسومري = «البيت الكبير» = القصر، وصارت بالأكدي ekallu.", "ومنها جت كلمة «هيكل» بالعربي (وheikhal بالعبري).", "بنصوص لگش السومرية، الـ é-gal مركز إدارة المدينة ومكان أرشيفها."],
    nowT: "هنا:", now: "القصر الجنوبي = إدارة المنصة.",
    src: [["Wikipedia — É (temple): É.GAL", "https://en.wikipedia.org/wiki/%C3%89_(temple)"], WT("هيكل", "https://www.wiktionary.com/wiki/%D9%87%D9%8A%D9%83%D9%84")],
  },
});

/* ---------- 🏺 طب بابل اليومي: كل يوم حالة وصفها الأطباء البابليين، وشنو اسمها اليوم (ويا زر يدوّر عليها بالمنصة) ---------- */
const S_BR = ["BSHM — ملخص Reynolds & Kinnier Wilson: Neurology and Psychiatry in Babylon (Brain 2014)", "https://bshm.org.uk/?p=1703"];
const S_CD = ["CDLI — A Tablet on Epilepsy (BM 47753)", "https://cdli.ox.ac.uk/wiki/tablet_on_epilepsy"];
const S_WJ = ["West J Med 2001 — Epilepsy in Ancient Babylon (من Kinnier Wilson & Reynolds 1990)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC1071497/table/tbl3"];
const S_AR = ["Archaeology — Cuneiform medicine: Sakikku", "https://archaeology.org/issues/may-june-2016/collection/cuneiform-medicine/the-worlds-oldest-writing/"];
const S_DS = ["Discover — Babylonian Neurology and Psychiatry", "https://www.discovermagazine.com/babylonian-neurology-and-psychiatry-9374"];
const S_WZ = ["Würzburg — The experts: āšipu and asû", "https://phil.uni-wuerzburg.de/cmawro/magic-witchcraft/experts"];
const MD = (k, t, en, kw, p, src) => ({ k, i: "🏺", t, s: "طب بابل اليوم — من ألواح التشخيص البابلية", p, nowT: "بلغة اليوم:", now: en, act: ["دوّر عليها بالمنصة: " + kw, "search:" + kw], src });
export const MED = [
  MD("miqtu", "miqtu — «المرض اللي يوگّع»", "Generalized tonic-clonic seizure (epilepsy)", "epilepsy", ["لوح التشخيص البابلي يگول: «إذا وقت النوبة يفقد وعيه ويطلع زبد من حلگه، هذا miqtu».", "miqtu يعني «الوگعة»، وعدهم كلمات ثانية للنوبة: ḫayyatu و ṣibtu.", "بس چانوا يحسبونها روح أو شيطان دخل بالجسم — ما ربطوها بالدماغ."], [S_WJ, S_CD, S_DS]),
  MD("absence", "مو كل نوبة وگعة", "Absence & focal motor seizures", "seizure", ["الألواح توصف أغلب أنواع النوبات اللي نعرفها اليوم، مو بس الوگعة.", "منها نوبة يغيب بيها المريض شوية بدون ما يوگع (absence)، ونوبة بحركة بجزء من الجسم (focal motor)."], [S_BR, S_CD]),
  MD("aura", "قبل النوبة وبعدها", "Aura & post-ictal state", "seizure", ["البابليين لاحظوا شي يحسّه المريض قبل النوبة — اليوم نسمّيه aura.", "ولاحظوا حالته بعد ما تخلص النوبة — اليوم post-ictal state."], [S_BR]),
  MD("trigger", "شنو يقدح النوبة؟", "Seizure triggers: sleep & emotion", "epilepsy", ["سجّلوا إن النوم والانفعال ممكن يجيبون النوبة.", "اليوم نعرف إن قلة النوم والضغط من أشهر محفّزات النوبات."], [S_BR]),
  MD("status", "نوبات هواية بيوم واحد", "Status epilepticus — emergency", "status epilepticus", ["الألواح تحذّر: إذا تجي النوبات هواية بنفس اليوم ممكن يموت المريض.", "وبمثال: «إذا لاحقه سبع مرات بيوم واحد… راح يموت»."], [S_BR, S_AR]),
  MD("psych", "ذهان الصرع", "Psychosis of epilepsy (schizophrenia-like)", "psychosis", ["وصفوا بشكل مفصّل ذهان يشبه الشيزوفرينيا يجي ويا الصرع.", "Reynolds يعتبره من أقدم الأوصاف المعروفة للحالة."], [S_BR]),
  MD("stroke", "نص الجسم يوگف", "Stroke (CVA)", "stroke", ["وصفوا مرض يصيب جهة وحدة: الإيد والرجل والوجه، والحچي، والوعي.", "اليوم هذا stroke — والبابليين يحوّلونه للآسو (الطبيب) مو للمعالج."], [S_BR]),
  MD("bell", "الوجه وحده مو الجلطة", "Bell's palsy (vs stroke)", "facial", ["فرّقوا بين شلل الوجه اللي ويا الجلطة، وشلل الوجه لوحده.", "الثاني اليوم اسمه Bell's palsy — تفريق دقيق لزمانهم."], [S_BR]),
  MD("depr", "الحزن اللي يمرّض", "Agitated depression", "depression", ["وصفوا حالة بيها أرق، وما يشتهي الأكل، وضعف، وما يگدر يركّز ولا يتذكّر.", "اليوم نسمّيها agitated depression."], [S_BR]),
  MD("anx", "الخوف والقلق", "Anxiety & phobias", "anxiety", ["القلق من الحالات اللي وصفوها الأطباء البابليين.", "ولاحظوا الخوف المرضي من أشياء معيّنة — phobias."], [S_BR]),
  MD("ocd", "الأفكار اللي ترجع", "Obsessive-compulsive disorder", "obsessive", ["وصفوا سلوك وسواسي بمواضيع نفسها اللي نعرفها اليوم: النظافة والتلوّث، الترتيب، العدوان، الجنس، والدين."], [S_BR]),
  MD("psychopath", "الشخصيات الخطرة", "Psychopathic (antisocial) behaviour", "personality", ["وصفوا أنماط سلوك: الكذّاب، الحرامي، المشاكس، والعنيف لحد القتل.", "اليوم تنحسب على antisocial personality."], [S_BR]),
  MD("healers", "الآسو والآشيبو", "Two healers: asû & āšipu", "medicine", ["چان اكو معالجين: الآسو (asû) = الطبيب، للأمراض الجسدية مثل الجلطة وشلل الوجه.", "والآشيبو (āšipu) للأمراض اللي يحسبوها من قوى غيبية — مثل الصرع والذهان والكآبة."], [S_BR, S_WZ]),
  MD("sakikku", "Sakikku — «كل الأمراض»", "The Babylonian Diagnostic Handbook", "diagnosis", ["دليل التشخيص البابلي اسمه Sakikku «كل الأمراض»: 40 لوح بست فصول.", "اللوح 26 أول لوح بفصل الصرع، ونسخته البابلية بالمتحف البريطاني (BM 47753)."], [S_CD, S_AR]),
];
/** حالة اليوم (تتبدّل كل يوم بتوقيت بغداد) */
export const medToday = (t = Date.now()) => { const d = Math.floor((t + 3 * 36e5) / 864e5) - 20801; return MED[((d % MED.length) + MED.length) % MED.length]; };   // 20801 = 14/12/2026 (يبدي من miqtu)

export const CAPTIONS = [
  { at: 1.6, to: 5.6, k: "street", tx: "شارع الموكب — أهم شارع ببابل" },
  { at: 4.2, to: 8.0, k: "lion", tx: "حوالي 120 أسد زيّنت جدران هذا الشارع" },
  { at: 8.1, to: 9.7, k: "gate", tx: "بوابة عشتار — المدخل الشمالي لبابل" },
  { at: 9.7, to: 11.6, k: "plaque", tx: "أبوابها وسقفها من خشب الأرز — حسب نقش الملك" },
];

/* ---------- 🖼️ رسمة بوابة عشتار (SVG صغير) للرئيسية وصفحة الدخول ---------- */
// صفوف ثيران (ذهبي) وتنانين (أبيض) تمشي صوب الممر، شرافات مدرّجة، ووردات — نفس عناصر البوابة الحقيقية مصغّرة
const BULL_M = "M0 3.2Q1 1.2 3 1.4H8.2L10 .2 10.8 1 9.8 1.8Q11.6 2.2 11.8 3.6L10.2 3.8 9.8 7H9L8.8 4.6H3.8L3.4 7H2.6L2.4 4.4Q.6 4.4 0 3.2Z";
const DRAG_M = "M0 5.2Q1 3.8 3 4.2H7.2L8.6 1.6 8.3 0 9.2.3 9.4 1.4 11.8 1.8 9.8 2.8 8.8 5 9 8H8.2L7.8 5.8H3.6L3.2 8H2.4L2.6 5.8Q.4 6.4 0 5.2Z";
export function gateArt(kind = "hero") {
  const W = kind === "landing" ? 300 : 160, H = kind === "landing" ? 180 : 128, ox = (W - 160) / 2, oy = H - 128;
  const merl = (x0, x1, y) => { let d = ""; for (let x = x0 + 1; x + 6 <= x1; x += 7.2) d += `M${x} ${y}v-2.4h1.2v-2h1.2v-2h1.2v2h1.2v2h1.2v2.4z`; return d; };
  const row = (y, m, col, xs) => xs.map(([x, f]) => `<path d="${m}" fill="${col}" transform="translate(${x} ${y})${f ? " scale(-1 1)" : ""}"/>`).join("");
  const ros = (y, x0, x1) => { let s = ""; for (let x = x0 + 3; x < x1 - 2; x += 6) s += `<circle cx="${x}" cy="${y}" r="1.7" fill="#EEE6D3"/><circle cx="${x}" cy="${y}" r=".7" fill="#E1A83A"/>`; return s; };
  const g = `<g transform="translate(${ox} ${oy})">
    <path d="M10 30h40v98H10zM110 30h40v98H110zM46 42h68v86H46z" fill="url(#bgL)"/><path d="M10 30h40v98H10zM110 30h40v98H110zM46 42h68v86H46z" fill="url(#bgB)"/>
    <path d="${merl(10, 50, 30)}${merl(110, 150, 30)}${merl(46, 114, 42)}" fill="#2147A0"/>
    <path d="M10 30h40v98M110 128V30h40M46 42h68" fill="none" stroke="#F1D79A" stroke-opacity=".55" stroke-width=".8"/>
    ${ros(36, 10, 50)}${ros(36, 110, 150)}${ros(47, 46, 114)}${ros(123, 10, 50)}${ros(123, 110, 150)}
    ${row(52, BULL_M, "#E1A83A", [[14, 0], [30, 0], [146, 1], [130, 1]])}${row(73, DRAG_M, "#EEE6D3", [[14, 0], [30, 0], [146, 1], [130, 1]])}
    ${row(94, BULL_M, "#E1A83A", [[14, 0], [30, 0], [146, 1], [130, 1]])}${row(110, DRAG_M, "#EEE6D3", [[14, 0], [30, 0], [146, 1], [130, 1]])}
    ${row(56, BULL_M, "#E1A83A", [[52, 0], [108, 1]])}${row(74, DRAG_M, "#EEE6D3", [[52, 0], [108, 1]])}
    <path d="M68 128V90a12 12 0 0 1 24 0v38z" fill="#5A2F1C" stroke="#F1D79A" stroke-opacity=".6" stroke-width=".9"/><path d="M80 80v48" stroke="#2B140B" stroke-width="1"/>
    <path d="M0 128h160" stroke="#F1D79A" stroke-opacity=".35"/></g>`;
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="بوابة عشتار"><defs>
    <linearGradient id="bgL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A55B4"/><stop offset="1" stop-color="#16326F"/></linearGradient>
    <pattern id="bgB" width="8" height="4.2" patternUnits="userSpaceOnUse"><path d="M0 .2H8M0 2.3H8M.2 0V2.1M4.2 2.1V4.2" stroke="#06123A" stroke-opacity=".38" stroke-width=".45" fill="none"/></pattern></defs>${g}</svg>`;
}
