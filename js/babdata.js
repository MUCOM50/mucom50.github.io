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
