// 🎞️ «NORVIXO» — بيانات: أسماء الأقسام بالأرشيف، و«اللحظة الأولى» (قصص الطب الحقيقية).
// م16 (الدقة): كل لحظة تفصل «الموثّق» (بمصدره — مصادر رسمية أو أصلية، تأكدنا منها 15/12/2026) عن «المتخيَّل» (سطر واحد، مكتوب عليه).
// القاعدة من NORVIXO نفسه: الفكرة الإنسانية ورا الاكتشاف أهم من الحدث، والخيال لازم يبين إنه خيال.

/** اسم كل قسم بالأرشيف: [عربي، لاتيني] — يطلع صغير تحت اسم المنصة، وعلى ملفات الأرشيف */
export const TERMS = {
  feed: ["السجل", "LOG"],
  lectures: ["الشذرات", "FRAGMENTS"],
  qbank: ["الاسترجاع", "RECOVER"],
  study: ["إعادة البناء", "RECONSTRUCT"],
  info: ["ملفّك", "REVEAL"],
  tickets: ["المراسلات", "CORRESPONDENCE"],
  me: ["بطاقتك", "IDENTITY"],
  admin: ["الخزانة", "VAULT"],
  hx: ["ملف الحالة", "CASE FILE"],
  music: ["صوت الغرفة", "ROOM TONE"],
  rec: ["المختوم", "RECOVERED"],      // درج «إنجازاتك» بقاعة الأرشيف: كل محاضرة خلصتها مختومة
};
// ترتيب «البكرات» (رقم REEL بشريط الفلم بين الأقسام)
export const REELS = ["feed", "lectures", "qbank", "study", "info", "tickets", "hx", "music", "me", "admin"];

/**
 * «اللحظة الأولى»: { id, y (السنة/الزمن), sub (المادة)، where، t (العنوان)، doc (الموثّق)، im (المتخيَّل)، rev (شنو تدرس منها هسّه)، src: [[عنوان، رابط]] }
 */
export const MOMENTS = [
  { id: "foxglove", y: "1775", sub: "PHARMACOLOGY", where: "إنگلترا",
    t: "خلطة من عشرين عشبة أو أكثر… وطبيب يشك بوحدة بس.",
    doc: "الطبيب William Withering انسأل عن رأيه بوصفة عائلية لعلاج الـ dropsy (الاستسقاء)، چانت سر عند امرأة كبيرة. الوصفة بيها عشرين عشبة أو أكثر، وهو كتب إن العشبة الفعّالة ما ممكن تكون غير الـ foxglove. نشر تجاربه بكتاب سنة 1785.",
    im: "اللحظة اللي بطّل بيها يشوف «خلطة»، وصار يشوف «سؤال»: إذا وحدة بس تشتغل، شلون أعرفها؟",
    rev: "من هالسؤال بدا طريق الـ Digitalis، ومنه الـ Digoxin: يثبّط الـ Na⁺/K⁺-ATPase فيزيد الـ Ca²⁺ جوّا الخلية ويقوّي الانقباض، ويبطّئ التوصيل بالـ AV node — وسمّيته تزيد ويا الـ hypokalemia.",
    src: [["William Withering, An Account of the Foxglove (1785) — Project Gutenberg", "https://gutenberg.org/files/24886/24886-h/24886-h.htm"]] },
  { id: "penicillin", y: "1928", sub: "MICROBIOLOGY", where: "لندن",
    t: "طبق نسيه قبل العطلة… والبكتريا ما تقرب على العفن.",
    doc: "Alexander Fleming رجع لمختبره بمستشفى St Mary's بلندن من عطلة، بأيلول 1928. لگى طبق Staphylococcus تلوّث بعفن، وحوالين العفن البكتريا ما نمت، والبعيدة عنه نمت عادي. سمّى المادة اللي يفرزها العفن penicillin.",
    im: "لو چان مستعجل ورمى الأطباق الوسخة بدون ما يباوع… چانت ضاعت اللحظة.",
    rev: "الـ Penicillin هو أول β-lactam: يرتبط بالـ PBPs ويوقّف ربط الـ peptidoglycan (transpeptidation)، فجدار البكتريا يضعف وتموت (bactericidal).",
    src: [["Discovery of Penicillin — World History Encyclopedia", "https://www.worldhistory.org/article/2490/discovery-of-penicillin/"], ["Alexander Fleming — Frontiers for Young Minds", "https://kids.frontiersin.org/articles/10.3389/frym.2019.00159"]] },
  { id: "pump", y: "1854", sub: "COMMUNITY MEDICINE", where: "لندن",
    t: "حي كامل يمرض… والجواب بيد مضخة ماي.",
    doc: "بآخر آب 1854 ضربت الكوليرا حي Soho بلندن. John Snow شك بمضخة الماي بشارع Broad Street، وجمع أدلته عن منو شرب منها ومنو لا. قدّمها لمسؤولي المنطقة، وانشالت يد المضخة يوم 8 أيلول 1854.",
    im: "الصباح اللي بعده: ناس جايين بسطولهم يملون ماي، والمضخة ما تشتغل، وما يعرفون إن هالشي ينقذهم.",
    rev: "هاي أساس الـ epidemiology اللي تدرسها: تحديد المصدر من توزيع الحالات (spot map)، وبعدين التدخل. والكوليرا: Vibrio cholerae تنتقل fecal-oral بالماي، وسمّها يرفع الـ cAMP فيسبب rice-water diarrhea.",
    src: [["150th Anniversary of John Snow and the Pump Handle — CDC MMWR", "https://www.cdc.gov/mmwr/preview/mmwrhtml/mm5334a1.htm"]] },
  { id: "handwash", y: "1847", sub: "MICROBIOLOGY", where: "فيينا",
    t: "صديقه مات من جرح بالتشريح… ونفس المرض يقتل الأمهات.",
    doc: "بآذار 1847 مات الأستاذ Jakob Kolletschka بعد جرح بمشرط وقت التشريح، ومرضه شبه حمّى النفاس اللي چانت تقتل الأمهات بالردهة اللي يشتغل بيها الأطباء والطلاب. بأيار 1847 فرض Ignaz Semmelweis غسل الإيدين بمحلول الكلور قبل فحص المريضات، ونزلت الوفيات بوضوح.",
    im: "الريحة اللي تبقى على الإيدين بعد التشريح… هو چان يشمها كل يوم، لحد ما صارت دليل.",
    rev: "اليوم نعرف إن حمّى النفاس سببها غالباً Streptococcus pyogenes (Group A)، وغسل الإيدين صار أول قاعدة بالـ infection control.",
    src: [["Semmelweis' studies of death in childbirth — J R Soc Med (PMC)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC3807776"], ["Semmelweis and the aetiology of puerperal sepsis (PMC)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC2870773"]] },
  { id: "cowpox", y: "1796", sub: "MICROBIOLOGY", where: "إنگلترا",
    t: "قروح بإيد حلّابة… وطفل عمره ثمان سنين.",
    doc: "يوم 14 أيار 1796 أخذ Edward Jenner مادة من قرحة cowpox بإيد الحلّابة Sarah Nelmes، وحطها بجرح صغير بذراع الطفل James Phipps. الطفل تعب شوية وطاب. وبتموز 1796 عرّضه لمادة جدري حقيقي (variolation)، وما مرض.",
    im: "الشهرين بين التجربتين… أطول شهرين بحياة طبيب قرية.",
    rev: "هذا أساس الـ vaccination (من vacca = بقرة): مناعة مكتسبة فعّالة (active acquired immunity) من فيروس قريب وأخف — والجدري انمحى من العالم بعدين.",
    src: [["Edward Jenner — History of Vaccines (College of Physicians of Philadelphia)", "https://historyofvaccines.org/history/edward-jenner-frs-frcpe/timeline/"], ["Smallpox: vaccination — U.S. National Library of Medicine", "https://www.nlm.nih.gov/exhibition/smallpox/sp_vaccination.html"]] },
  { id: "stethoscope", y: "1816", sub: "INTERNAL MEDICINE", where: "باريس",
    t: "ورق ملفوف… وأول مرة يسمع القلب بوضوح.",
    doc: "سنة 1816 بمستشفى Necker بباريس، René Laennec فحص امرأة شابة عندها أعراض قلب، والنقر والإيد ما فادت. لف رزمة ورق على شكل أسطوانة، حط طرف على منطقة القلب وطرف على إذنه، وسمع ضربات القلب أوضح من الإذن المباشرة. بعدين صنعها من خشب وسمّاها stethoscope.",
    im: "ثانية تردد قبل ما يقرّب إذنه… وبالتردد ولدت الفكرة.",
    rev: "من هنا بدا الـ auscultation: الخطوة الرابعة بفحص الصدر بعد inspection وpalpation وpercussion — نفس الترتيب اللي تسويه بالـ case sheet.",
    src: [["Laënnec and the invention of the stethoscope (PMC)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC1570491"], ["René Laennec — Science Museum Group", "https://collection.sciencemuseumgroup.org.uk/people/cp37490/rene-theophile-hyacinthe-laennec"]] },
  { id: "mosquito", y: "1897", sub: "PARASITOLOGY", where: "سكندر آباد، الهند",
    t: "بعوضة مشرّحة… وخلايا بيها حبيبات سودة.",
    doc: "يوم 20 آب 1897 بسكندر آباد، Ronald Ross شرّح معدة بعوضة anopheline تغذّت قبل أربع أيام على مريض ملاريا، ولگى طفيلي الملاريا بجدار معدتها. منها أثبت دور الـ Anopheles بنقل الملاريا للإنسان.",
    im: "سنين من البعوض المشرّح بلا نتيجة… وبعدين، بيوم حار وغايم، بقعة سودة صغيرة.",
    rev: "هذا الـ sporogony اللي تدرسه: بالبعوضة الـ gametocytes تصير oocysts بجدار الـ midgut، وبعدين sporozoites بالغدد اللعابية — وبالإنسان الـ schizogony.",
    src: [["Ross and the Discovery that Mosquitoes Transmit Malaria Parasites — CDC", "https://www.cdc.gov/malaria/about/history/ross.html"]] },
  { id: "ether", y: "1846", sub: "SURGERY", where: "بوسطن",
    t: "الجرّاح يبدي يقص… والقاعة تنتظر الصرخة.",
    doc: "يوم 16 تشرين الأول 1846 بمستشفى Massachusetts General، Morton خلّى المريض Gilbert Abbott يستنشق ether، والجرّاح John Collins Warren شال ورم من رقبته. المريض گال بعدين إنه حس بس بخدش خفيف، وWarren گال للحاضرين: «هذا مو خدعة».",
    im: "الثواني اللي بعد أول جرح… ولا صوت. صمت ما متعودين عليه.",
    rev: "من هنا بدا الـ general anesthesia اللي تدرسه بالفارما: الـ inhaled anesthetics، ومراحل التخدير (Guedel's stages) انوصفت أول شي على الـ ether.",
    src: [["Surgical anesthesia — Harvard Gazette", "https://news.harvard.edu/gazette/story/2011/10/surgical-anesthesia"], ["Ether Day — CMAJ", "https://www.cmaj.ca/content/161/8/934.1"]] },
  { id: "carbolic", y: "1865", sub: "SURGERY", where: "گلاسگو",
    t: "كسر مفتوح بساق طفل… وضمادة بريحة الفينول.",
    doc: "يوم 12 آب 1865 بگلاسگو، Joseph Lister عالج James Greenlees (11 سنة) من كسر مفتوح بالساق: غسل الجرح وحط عليه ضمادة carbolic acid (phenol). الجرح طاب بلا التهاب، وطلع الطفل بعد ست أسابيع. نشر طريقته سنة 1867.",
    im: "كل يوم يفتح الضمادة ويشم… ينتظر ريحة التعفن اللي ما إجت.",
    rev: "هذا الفرق بين الـ antisepsis (نقتل الجراثيم بالجرح) والـ asepsis (ما نخليها توصل أصلاً) — وأساسه نظرية الجراثيم لـ Pasteur.",
    src: [["Lister Pioneers Antiseptic Surgery in Glasgow — History Today", "https://www.historytoday.com/archive/lister-pioneers-antiseptic-surgery-glasgow"], ["Lister: On the Antiseptic Principle (1867) — Clin Orthop (PMC)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC2895849"]] },
  { id: "tb", y: "1882", sub: "MICROBIOLOGY", where: "برلين",
    t: "غرفة صغيرة… وأكثر من مئتين شريحة تحت المجهر.",
    doc: "يوم 24 آذار 1882 أعلن Robert Koch بالجمعية الفسيولوجية ببرلين إنه لگى سبب السل. ونشر بحثه «سبب السل» يوم 10 نيسان. وبعدين، سنة 1884، شرح شروطه المعروفة اليوم بـ Koch's postulates.",
    im: "القاعة ساكتة لحد ما خلص… وما أحد صفّق، الكل گام يباوع بالمجاهر.",
    rev: "اليوم تشوف الـ Mycobacterium tuberculosis بصبغة Ziehl–Neelsen كـ acid-fast bacilli — ويوم 24 آذار صار يوم السل العالمي.",
    src: [["Koch's Discovery of the Tubercle Bacillus — CDC MMWR", "https://www.cdc.gov/mmwr/preview/mmwrhtml/00000222.htm"], ["Robert Koch, the 'bacteria hunter' — National Geographic", "https://www.nationalgeographic.com/history/history-magazine/article/robert-koch-bacteria-tuberculosis-anthrax-cholera"]] },
  { id: "razi", y: "~900", sub: "INTERNAL MEDICINE", where: "بغداد",
    t: "مرضين يبيّنون نفس الشي… وطبيب ببغداد يفرّق بينهم.",
    doc: "أبو بكر الرازي (حوالي 865–925م) أسّس وأدار بيمارستانات بالري وبغداد. وبملاحظته الدقيقة فرّق بين الجدري والحصبة لأول مرة بتاريخ الطب، بكتابه عنهم.",
    im: "مريضين جنب بعض بالبيمارستان… نفس الحرارة، نفس الطفح، وهو يدوّر على الفرق الصغير.",
    rev: "هذا الـ differential diagnosis اللي تسويه بالـ history: شنو يميّز حالة عن حالة تشبهها، قبل ما تقرر.",
    src: [["Rhazes and the Comprehensive Book on Medicine — NLM in Focus", "https://infocus.nlm.nih.gov/2010/06/22/nestled_among_the_national_lib/"], ["Islamic Medical Manuscripts: al-Razi — U.S. National Library of Medicine", "https://www.nlm.nih.gov/exhibition/islamic_medical/islamic_06.html"]] },
  { id: "leukemia", y: "1845", sub: "PATHOLOGY", where: "إدنبرة وبرلين",
    t: "دم أبيض… بتشريح مريضة.",
    doc: "سنة 1845 وصف John Hughes Bennett بإدنبرة حالة بيها تضخم بالطحال والكبد، وبعدها بأسابيع وصف Rudolf Virchow ببرلين حالة ثانية بتقرير عنوانه «الدم الأبيض» (Weisses Blut). Virchow هو اللي سمّاها leukemia.",
    im: "يفتح الوعاء ويلگى الدم مو أحمر مثل ما لازم… ويكتب بالضبط اللي شافه، حتى لو ما يفهمه بعد.",
    rev: "بالباثولوجي: الـ leukemia تكاثر خبيث لخلايا الدم البيضاء، وحالاتهم الأولى أغلب الظن چانت CML (splenomegaly + WBC هواي) — اللي نعرف اليوم سببها الـ BCR-ABL.",
    src: [["Virchow, Weisses Blut (1845) — Garrison–Morton (HistoryofMedicine.com)", "https://www.historyofmedicine.com/author/d/rudolf-ludwig-karl-virchow"], ["Bennett 1845 — Wellcome Collection", "https://wellcomecollection.org/works/gr687r67"]] },
  { id: "nafis", y: "القرن 13", sub: "PHYSIOLOGY", where: "دمشق والقاهرة",
    t: "ما بالجدار بين البطينين فتحات… فوين يروح الدم؟",
    doc: "ابن النفيس (1213–1288) كتب بشرحه لتشريح «القانون» لابن سينا إن الدم ما يعبر من البطين الأيمن للأيسر من فتحات بالحاجز مثل ما گال جالينوس، بل يروح للرئتين ويختلط بالهوا ويرجع للبطين الأيسر — أقدم وصف معروف للدورة الرئوية.",
    im: "يقرا كلام أستاذ الكل لقرون… ويكتب جنبه «لا».",
    rev: "هاي الـ pulmonary circulation: RV ← pulmonary artery ← الرئتين ← pulmonary veins ← LA ← LV — وأساس فهم الـ shunts بالقلب.",
    src: [["Ibn al-Nafis, the pulmonary circulation, and the Islamic Golden Age — J Appl Physiol (PMC)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC2612469"], ["Ibn al-Nafīs and Pulmonary Transit — Qatar Digital Library", "https://qdl.qa/en/ibn-al-nafīs-and-pulmonary-transit"]] },
];

const dayN = (t = Date.now()) => Math.floor((t + 3 * 3600e3) / 864e5);   // يوم بغداد
/** لحظة اليوم (تتبدّل كل يوم بتوقيت بغداد) */
export const momentToday = (t = Date.now()) => MOMENTS[dayN(t) % MOMENTS.length];
export const momentById = (id) => MOMENTS.find((m) => m.id === id) || null;
