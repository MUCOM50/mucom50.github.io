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
    i: "🏔️", t: "إيتيمينانكي — زقّورة مردوخ", s: "«بيت أساس السما والأرض» · الزون بالمنصة",
    p: [
      "قاعدتها مربعة حوالي 91 م (كولدفاي قاسها 91.48 × 91.66 م)، ولوح إيساگيلا يقول 7 طوابق وارتفاعها الكلي حوالي 91 م — والارتفاع عليه نقاش.",
      "الطوابق هنا حسب لوح إيساگيلا (الطابق السادس ناقص باللوح ومستنتج)، وفوكها معبد.",
      "لگوا درج كبير بجهتها الجنوبية، وبوابة ثلاثية جنوب تربطها بإيساگيلا، وبوابة أكبر بالشرق صوب شارع الموكب.",
      "الإسكندر أمر جنوده يشيلون أنقاضها حتى يرجع يبنيها، بس مات قبل.",
      "مكانها من بصمتها الحقيقية (OpenStreetMap عبر Pleiades).",
    ],
    now: "باقي منها حفرة مربعة بموقع بابل. لوح إيساگيلا محفوظ بمتحف اللوفر.",
    src: [["Livius — Etemenanki", "https://www.livius.org/articles/place/babylon/etemenanki/"], ["Ministère de la Culture — The Esagil tablet", "https://archeologie.culture.gouv.fr/orient-cuneiforme/en/architecture-ziggurat"], ["ORACC — Esagil Tablet", "https://oracc.museum.upenn.edu/btto/Q007970"], ["Pleiades — Etemenanki", "https://pleiades.stoa.org/places/142907963"]],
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
    i: "🌉", t: "جسر الفرات", s: "جسر حجر بناه نبوخذنصّر",
    p: [
      "طوله الكلي 123 م، ولگوا سبع دعامات بالنهر.",
      "كل دعامة حوالي 21 م طول و9 م عرض، وبينها 9 م.",
      "رأس الدعامة صوب أعلى النهر مدبّب مثل مقدّمة سفينة حتى يشق الماي.",
      "الجسر يربط المدينة الشرقية بالغربية (حسب كولدفاي، أقدم جسر حجر على الفرات).",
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
    p: ["وحدة من ثماني بوابات للمدينة الداخلية (أربع بكل جهة من النهر).", "مكانها من مخططات كولدفاي وصور الأقمار (بوابة مُعاد بناؤها بالموقع)."],
    now: "مُعاد بناؤها بموقع بابل.",
    src: [["Pleiades — Marduk Gate", "https://pleiades.stoa.org/places/632147764"], ["ORACC — Babylon", "https://oracc.museum.upenn.edu/btmao/babylon/"]],
  },
  urash: {
    i: "🚪", t: "بوابة أوراش", s: "بالسور الجنوبي",
    p: ["حي شوانّا كان يمتد من «بوابة السوق» لـ«بوابة أوراش» (نص تينتير = بابل).", "وحدة من ثماني بوابات للمدينة الداخلية."],
    now: "موقعها بجنوب موقع بابل.",
    src: [["Pleiades — Uraš Gate", "https://pleiades.stoa.org/places/438874660/imagery-location-of-the-urash-gate-at-babylon"], ["ORACC — Babylon", "https://oracc.museum.upenn.edu/btmao/babylon/"]],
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
      "مجراه بالمدينة تقريبي (مستقيم شمال-جنوب على حافة القصر).",
    ],
    now: "المجرى تغيّر، وهسه أغلب بابل الغربية تحت مجرى النهر أو جنبه.",
    src: [["ORACC — Babylon", "https://oracc.museum.upenn.edu/btmao/babylon/"], KOL, ["CDLI — Babylon", "https://cdli.ox.ac.uk/wiki/doku.php?id=babylon"]],
  },
  stele: {
    i: "🗿", t: "المسلّة", s: "بنك الأسئلة بالمنصة · مكان رمزي",
    p: ["هالساحة والمسلّة رمزية — ماكو مسلّة معروفة بهالمكان.", "بنك الأسئلة بالمنصة يسكن هنا."],
    now: "—",
    src: [["Pleiades — Babylon", "https://pleiades.stoa.org/places/893951"]],
  },
};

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
