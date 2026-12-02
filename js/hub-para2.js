// 🔬 خانة امتحان Parasitology الفصلي الثاني (عملي — 10 Stations)
// المصدر الرسمي: تبليغ الفرع (announcements/JylieEiVrg5603dJDYsK). المادة مطابقة لملازم العملي؛ أسطر 📘 من المراجع.
export const HUB = {
  id: "para2",
  title: "امتحان Parasitology الفصلي الثاني",
  en: "Parasitology — 2nd Practical Exam",
  annId: "JylieEiVrg5603dJDYsK",
  deferredAnnId: "XNxVfmUCxXvOqmtdeCl5",
  deferredList: "https://drive.google.com/file/d/1kPnjiF9nB3LNWX8b3hOiF2OKoo7j3m4J/view",
  starts: "2026-12-06",
  ends: "2026-12-09T23:59:59",      // الخانة تختفي بعد هذا الوقت
  lab: "طفيليات",                    // لحساب موعد كل كروب من الجدول الأسبوعي
  grade: 4,
  stations: 10,
  // مجاميع الخميس (10/12 عطلة رسمية). «مجموعة B» بالتبليغ = B4 حسب الجدول (هي الوحيدة من B عندها طفيليات الخميس)
  ovr: {
    A3: { date: "2026-12-08", s: 8, e: 9, note: "بدل الخميس — عطلة رسمية" },
    B4: { date: "2026-12-09", s: 9, e: 10, note: "بدل الخميس — عطلة رسمية" }
  },
  holiday: "الخميس 10/12/2026",
  branches: [
    ["inf", "Infective Stage"],
    ["stg", "Stages of Each Parasite"],
    ["path", "Pathological Effect & Harmful Stage"],
    ["hab", "Natural Habitat for Each Stage"],
    ["dx", "Diagnostic Stage & Methods"],
    ["feat", "Main Features for Each Slide"],
    ["mot", "Mode of Transmission"],
    ["dis", "Disease Name"],
    ["vec", "Name of the Vector / Intermediate Host (Scientific Name)"]
  ],
  labs: [
    { n: 6, t: "Trematodes", ids: ["cs", "fb", "hh", "pw"] },
    { n: 7, t: "Schistosoma", ids: ["sh", "sm", "sj"] },
    { n: 8, t: "Cestodes", ids: ["tsa", "tso"] },
    { n: 9, t: "Cestodes", ids: ["hn", "hd", "dc"] },
    { n: 10, t: "Cestodes", ids: ["dl", "eg"] }
  ],
  // المحتوى مطابق لملازم العملي (Helminthes 2026–2027, Labs 6–10).
  // أي سطر يبدي بـ 📘 مو مذكور بملزمة العملي — إضافة من المراجع، يتأكد منها الطالب من المحاضرات النظرية.
  // gen: true = سلايد عام للجنس بالملزمة (مثل Schistosoma spp. / Taenia spp.)
  src: "ملازم العملي Helminthes 2026–2027 (Labs 6–10)",
  P: {
    cs: {
      n: "Clonorchis sinensis", c: "Chinese liver fluke",
      f: {
        inf: "Metacercariae — in freshwater fish.",
        stg: "Egg (embryonated, with miracidium) → Miracidium → Sporocyst → Redia → Cercaria → Metacercaria → Adult\n(life cycle figure in the lab sheet)",
        path: "Harmful stage: Adult (in the bile ducts).\nMild infections: often no symptoms.\nSevere infections: jaundice (yellow skin or eyes).\nChronic: long-term infection → bile duct cancer (cholangiocarcinoma) — a classified carcinogen.",
        hab: "Adult: liver small bile ducts of the final host.\nEgg: passed in faeces → water.\nLarval stages (miracidium → sporocyst → redia → cercaria): freshwater snail (1st IH).\nMetacercaria: freshwater fish (2nd IH).",
        dx: "Diagnostic stage: Egg (contains a fully developed miracidium) in faeces.\n📘 Methods: stool examination (direct / concentration), duodenal aspirate.",
        feat: "A. Adult: long, lanceolate body; digestive tract simple — short oesophagus, 2 unbranched intestinal ceca; 2 branched testes; vitelline glands many, lateral; uterus coiled; ovary single.\nB. Egg: distinct operculum, small knob at the opposite end, contains a fully developed miracidium when discharged in the faeces.",
        mot: "Eating raw, undercooked, salted, pickled or smoked freshwater fish containing metacercariae.",
        dis: "Clonorchiasis.",
        vec: "1st IH: freshwater snails.\n2nd IH: freshwater fish.\nFinal host: mammals (humans, dogs, cats).\n📘 Snail: Parafossarulus manchouricus (Bithynia spp.); fish: family Cyprinidae."
      },
      sp: [
        { k: "adult", n: "Adult", d: "Long lanceolate fluke; 2 unbranched intestinal ceca; 2 BRANCHED testes posteriorly; lateral vitelline glands; coiled uterus; single ovary." },
        { k: "egg", n: "Egg", d: "Small egg with a distinct operculum and a small knob at the opposite end; contains a fully developed miracidium." }
      ],
      clues: ["Egg with distinct operculum + small knob at the opposite end, contains miracidium", "Adult in the liver small bile ducts; risk of cholangiocarcinoma", "Long lanceolate fluke with 2 branched testes", "Infection from raw / salted / smoked freshwater fish"]
    },
    fb: {
      n: "Fasciolopsis buski", c: "The giant intestinal fluke",
      f: {
        inf: "Metacercariae — on aquatic plants (water chestnuts, lotus roots, bamboo shoots).",
        stg: "Egg (unembryonated) → Miracidium → Sporocyst → Redia → Cercaria → Metacercaria (on water plants) → Adult\n(life cycle figure in the lab sheet)",
        path: "Harmful stage: Adult.\nMild to moderate: diarrhoea, abdominal pain, fever, vomiting, malabsorption.\nSevere: intestinal obstruction, ascites, anasarca / facial oedema (severe protein loss & systemic toxaemia).",
        hab: "Adult: human duodenum & jejunum (small intestine).\nEgg: faeces → water.\nLarval stages: snail.\nMetacercaria: on aquatic plants.",
        dx: "Diagnostic stage: Egg (unembryonated) in faeces.\n📘 Method: stool examination; egg large, operculated, similar to Fasciola hepatica egg.",
        feat: "A. Adult: large fleshy worm, 20–75 mm × 8–20 mm; oral sucker SMALLER than ventral sucker; testes highly branched in the posterior 3/5 of the body; small branched ovary; short convoluted uterus; similar to but larger than F. hepatica.",
        mot: "Humans and pigs ingest raw, unwashed or poorly cooked water plants carrying metacercariae.",
        dis: "Fasciolopsiasis.",
        vec: "IH: snail; metacercariae on aquatic plants (water chestnuts, lotus roots, bamboo shoots).\nReservoir: pigs.\n📘 Snails: Segmentina spp. & Hippeutis spp.; plant: Trapa natans (water caltrop)."
      },
      sp: [
        { k: "adult", n: "Adult", d: "LARGE fleshy fluke (20–75 mm); oral sucker smaller than ventral sucker; highly branched testes in the posterior 3/5; like F. hepatica but larger." }
      ],
      clues: ["The giant intestinal fluke (20–75 mm)", "Metacercariae on water chestnuts / lotus roots / bamboo shoots", "Oral sucker smaller than the ventral sucker; testes highly branched in posterior 3/5", "Severe cases: anasarca / facial oedema from protein loss"]
    },
    hh: {
      n: "Heterophyes heterophyes", c: "Minute intestinal fish fluke",
      f: {
        inf: "Metacercariae — in the flesh of fish.",
        stg: "Egg (embryonated) → Miracidium → Sporocyst → Redia → Cercaria → Metacercaria (fish) → Adult\n(life cycle figure in the lab sheet)",
        path: "Harmful stage: Adult (+ eggs in ectopic sites).\nDiarrhoea, colicky abdominal pain, nausea, malabsorption.\nSystemic (rare but serious): eggs enter lymphatics & bloodstream → ectopic embolization → granulomas, myocardial damage (heart failure) or neurological deficits (heart / brain).",
        hab: "Adult: small intestine.\nEgg: faeces (ectopic: heart, brain).\nLarval stages: brackish or freshwater snail (1st IH).\nMetacercaria: flesh of fish (2nd IH).",
        dx: "Diagnostic stage: Egg (embryonated) in faeces.\n📘 Method: stool examination; egg small, operculated, like Clonorchis egg.",
        feat: "A. Adult: very small (≈1.0–1.7 × 0.3–0.7 mm); intestinal ceca unbranched; 3 suckers — oral, ventral and GENITAL; genital sucker adjacent to the ventral sucker; 2 rounded unbranched testes.",
        mot: "Eating raw, undercooked or poorly salted contaminated fish.",
        dis: "Heterophyiasis.",
        vec: "1st IH: brackish or freshwater snails.\n2nd IH: fish (metacercariae in the flesh).\nDefinitive hosts: humans & fish-eating mammals (dogs, cats) or birds.\n📘 Snail: Pirenella conica; fish: Mugil cephalus (mullet), Tilapia."
      },
      sp: [
        { k: "adult", n: "Adult", d: "Very small fluke with THREE suckers (oral, ventral and a genital sucker adjacent to the ventral sucker) and 2 rounded unbranched testes." }
      ],
      clues: ["Three suckers: oral, ventral and genital", "Minute intestinal fish fluke — 2 rounded unbranched testes", "Eggs may embolize to heart / brain → heart failure, neurological deficits", "Infection from raw or poorly salted fish"]
    },
    pw: {
      n: "Paragonimus westermani", c: "Oriental lung fluke (pulmonary fluke)",
      f: {
        inf: "Metacercariae — encysted in crustaceans (crabs, crayfish).",
        stg: "Egg (unembryonated) → Miracidium → Sporocyst → Redia → Cercaria → Metacercaria (crab) → Adult\n(life cycle figure in the lab sheet)",
        path: "Harmful stage: Adult.\nPersistent cough, chest pain, difficulty breathing, characteristically rusty or chocolate-coloured haemoptysis (blood / pus).\nEctopic paragonimiasis: brain, spinal cord or abdominal organs.",
        hab: "Adult: lungs.\nEgg: sputum (or swallowed → faeces).\nLarval stages: freshwater snail (1st IH).\nMetacercaria: crabs / crayfish (2nd IH).",
        dx: "Diagnostic stage: Egg (unembryonated) in sputum or faeces.\n📘 Methods: sputum / stool examination, chest X-ray, serology.",
        feat: "A. Adult: rounded, 7.5–12 mm long × 4–6 mm wide × 3.5–5 mm deep; tegument covered in spines; wavy (2 unbranched) ceca; oral sucker & acetabulum almost EQUAL; ventral sucker in the middle; testes slightly branched, PARALLEL to each other; ovary single, anterior to testes.",
        mot: "Eating raw, undercooked or pickled freshwater crustaceans (crabs) containing encysted metacercariae.",
        dis: "Paragonimiasis.",
        vec: "1st IH: freshwater snails.\n2nd IH: crustaceans — crabs or crayfish.\nDefinitive host: humans & mammals.\n📘 Snails: Semisulcospira spp.; crabs: Eriocheir, Potamon."
      },
      sp: [
        { k: "adult", n: "Adult", d: "Rounded thick fluke (7.5–12 mm) with spiny tegument, wavy ceca, oral & ventral suckers almost equal, slightly branched testes side by side, ovary anterior to testes." }
      ],
      clues: ["Rusty / chocolate-coloured haemoptysis", "Rounded adult; oral sucker & acetabulum almost equal; parallel slightly-branched testes", "Infection from raw / pickled crabs", "Wavy ceca and spiny tegument"]
    },
    sh: {
      n: "Schistosoma haematobium", c: "Blood fluke — urinary",
      f: {
        inf: "Cercaria (forked-tailed) — free-swimming in fresh water, actively penetrates human skin.",
        stg: "Egg → Miracidium → Sporocyst (mother & daughter) → Cercaria → Schistosomulum → Adult\nSchistosoma has NO redia stage (and no metacercaria).",
        path: "Harmful stage: Egg (trapped in the bladder wall → granuloma).\n📘 Terminal haematuria, dysuria, bladder fibrosis & calcification, obstructive uropathy; squamous cell carcinoma of the bladder.",
        hab: "Adult: venous plexus of the urinary bladder.\nEgg: bladder wall → urine.\nLarval stages: snail.\nCercaria: fresh water.",
        dx: "Diagnostic stage: Egg in URINE.\n📘 Methods: urine sedimentation / filtration (midday terminal urine), bladder biopsy, serology.",
        feat: "Schistosoma spp. (all species): separate sexes (dioecious); male shorter & broader with a ventral longitudinal groove — gynecophoral canal — enclosing the long thin female (\"split body\"); oral & ventral suckers.\nOvum of S. haematobium: spine TERMINAL.\nCercaria: forked-tailed.",
        mot: "Skin penetration by cercariae in fresh water.",
        dis: "Schistosomiasis (bilharzia) — urinary.",
        vec: "IH: freshwater snail.\n📘 Bulinus truncatus."
      },
      sp: [
        { k: "adult", n: "Adult male & female in copula", gen: true, d: "Schistosoma spp.: short broad male with gynecophoral canal enclosing the long thin female." },
        { k: "male", n: "Adult male", gen: true, d: "Schistosoma spp. male: short, broad, oral & ventral suckers, gynecophoral canal." },
        { k: "female", n: "Adult female", gen: true, d: "Schistosoma spp. female: long, thin, slender worm." },
        { k: "egg", n: "Ovum", d: "Oval ovum with a TERMINAL spine (found in urine)." },
        { k: "cercaria", n: "Cercaria", gen: true, d: "Schistosoma spp. cercaria — forked-tailed." }
      ],
      clues: ["Ovum with spine terminal — in urine", "Adults in the venous plexus of the urinary bladder", "Schistosoma: no redia stage; infective stage = cercaria penetrating skin", "Male with gynecophoral canal enclosing the female"]
    },
    sm: {
      n: "Schistosoma mansoni", c: "Blood fluke — intestinal",
      f: {
        inf: "Cercaria (forked-tailed) — free-swimming in fresh water, actively penetrates human skin.",
        stg: "Egg → Miracidium → Sporocyst (mother & daughter) → Cercaria → Schistosomulum → Adult\nSchistosoma has NO redia stage (and no metacercaria).",
        path: "Harmful stage: Egg.\n📘 Intestinal: colitis, bloody diarrhoea, polyps; eggs to liver → periportal (pipe-stem) fibrosis → portal hypertension, splenomegaly, varices.",
        hab: "Adult: inferior mesenteric veins.\nEgg: intestinal wall → STOOL.\nLarval stages: snail.\nCercaria: fresh water.",
        dx: "Diagnostic stage: Egg in STOOL.\n📘 Methods: stool examination (Kato-Katz / concentration), rectal biopsy, serology.",
        feat: "Schistosoma spp.: dioecious; short broad male with gynecophoral canal enclosing the long thin female.\nOvum of S. mansoni: LARGE LATERAL spine; contains a developing miracidium.",
        mot: "Skin penetration by cercariae in fresh water.",
        dis: "Schistosomiasis (bilharzia) — intestinal.",
        vec: "IH: freshwater snail.\n📘 Biomphalaria alexandrina (Biomphalaria spp.)."
      },
      sp: [
        { k: "egg", n: "Ovum", d: "Oval ovum with a LARGE LATERAL spine, developing miracidium inside (found in stool)." }
      ],
      clues: ["Ovum with a large lateral spine — in stool", "Adults in the inferior mesenteric veins"]
    },
    sj: {
      n: "Schistosoma japonicum", c: "Blood fluke — oriental",
      f: {
        inf: "Cercaria (forked-tailed) — free-swimming in fresh water, actively penetrates human skin.",
        stg: "Egg → Miracidium → Sporocyst (mother & daughter) → Cercaria → Schistosomulum → Adult\nSchistosoma has NO redia stage (and no metacercaria).",
        path: "Harmful stage: Egg.\n📘 Most severe species: Katayama fever, hepatosplenic fibrosis, portal hypertension; ectopic eggs in the brain.",
        hab: "Adult: superior mesenteric veins.\nEgg: intestinal wall → stool.\nLarval stages: snail.\nCercaria: fresh water.",
        dx: "Diagnostic stage: Egg in stool.\n📘 Methods: stool examination, rectal biopsy, serology.",
        feat: "Schistosoma spp.: dioecious; short broad male with gynecophoral canal enclosing the long thin female.\nOvum of S. japonicum: rounded; spine KNOB-LIKE, LATERAL (small).",
        mot: "Skin penetration by cercariae in fresh water.",
        dis: "Schistosomiasis — oriental (📘 Katayama disease).",
        vec: "IH: freshwater snail.\n📘 Oncomelania hupensis (amphibious snail)."
      },
      sp: [
        { k: "egg", n: "Ovum", d: "Rounded ovum with only a small KNOB-LIKE lateral spine." }
      ],
      clues: ["Ovum with a knob-like lateral spine", "Adults in the superior mesenteric veins"]
    },
    tsa: {
      n: "Taenia saginata", c: "Beef tapeworm",
      f: {
        inf: "Cysticercus (📘 cysticercus bovis) — in beef.",
        stg: "Egg (hexacanth embryo) → Cysticercus in cattle → Adult in man\n(life cycle figure in the lab sheet)",
        path: "Harmful stage: Adult (in small intestine).\n📘 Mostly mild: abdominal discomfort, weight loss; proglottids actively motile → crawl out of the anus.",
        hab: "Adult: small intestine of man.\nEgg / gravid segments: faeces.\nCysticercus: muscles of cattle (IH).",
        dx: "Diagnostic stage: Gravid segments (+ eggs) in faeces — count the uterine branches (13–30).\n📘 Eggs of Taenia spp. are identical — can't tell the species.",
        feat: "Taenia spp. — A. Gross specimen: entire strobila = scolex (4 suckers & neck) + immature, mature and gravid segments.\nT. saginata: adult 5–10 m (another slide: 4–10 m); scolex LARGE, QUADRATE, 4 suckers, NO rostellum and NO hooks (unarmed) (1–2 mm); proglottids actively motile.\nC. Mature segment (Taenia spp.): lateral genital atrium; central club-like uterus; ovary BI-LOBED; single vitelline gland; many testes scattered laterally; vasa efferentia → single vas deferens; excretory ducts 2 lateral + 1 transverse.\nD. Gravid segment: longer than wide (≈2 × 0.5 cm); sex organs other than uterus atrophied; uterus with MORE THAN 12 (13–30) lateral branches filled with eggs.\nE. Ova (Taenia spp.): spherical, medium-sized, thick radially striated shell, hexacanth embryo (6 hooks).",
        mot: "📘 Eating raw / undercooked beef containing cysticerci.",
        dis: "📘 Taeniasis (saginata).",
        vec: "IH: cattle.\n📘 Bos taurus."
      },
      sp: [
        { k: "gross", n: "Gross specimen (entire strobila)", gen: true, d: "Taenia spp.: ribbon-like strobila — scolex with 4 suckers & neck, immature, mature and gravid segments." },
        { k: "scolex", n: "Scolex", d: "LARGE QUADRATE scolex with 4 suckers, NO rostellum and NO hooks." },
        { k: "mature", n: "Mature segment", gen: true, d: "Taenia spp.: lateral genital atrium, central club-like uterus, BI-LOBED ovary, testes scattered laterally." },
        { k: "gravid", n: "Gravid segment", d: "Longer than wide; uterus with MORE THAN 12 (13–30) lateral branches." },
        { k: "egg", n: "Ovum", gen: true, d: "Taenia spp.: spherical, radially striated shell, hexacanth embryo (6 hooks)." }
      ],
      clues: ["Scolex quadrate with 4 suckers, NO rostellum & NO hooks", "Gravid segment: more than 12 (13–30) uterine branches", "Intermediate host is cattle", "Proglottids actively motile"]
    },
    tso: {
      n: "Taenia solium", c: "Pork tapeworm",
      f: {
        inf: "Cysticercus cellulosae in pork → intestinal taeniasis.\nEGGS swallowed by man → cysticercosis (man as accidental IH).",
        stg: "Egg → Cysticercus cellulosae (pig / man) → Adult\n(life cycle figure in the lab sheet)",
        path: "Harmful stage: Cysticercus cellulosae (larva) → CYSTICERCOSIS, including dangerous NEUROCYSTICERCOSIS, when humans ingest eggs.\nAdult: 📘 mild intestinal symptoms.",
        hab: "Adult: small intestine of man.\nEgg: faeces.\nCysticercus cellulosae: tissues of pig (IH) and of man (brain, muscles…).",
        dx: "Diagnostic stage: Gravid segments (fewer than 12 branches) / eggs in faeces.\n📘 Cysticercosis: CT / MRI, serology, biopsy of a nodule.",
        feat: "Adult 2–4 m.\nA. Scolex: SMALL GLOBULAR (≈1 mm) with ROSTELLUM, HOOKS, 4 suckers and neck (armed).\nB. Gravid segment: uterus with LESS THAN 12 branches.\nC. Cysticercus cellulosae: bladder-like structure; scolex inverted with 4 suckers and hooks.\n📘 Mature segment: textbooks describe a tri-lobed ovary.",
        mot: "📘 Taeniasis: eating raw / undercooked pork with cysticerci. Cysticercosis: ingesting eggs (food, water, hands) or autoinfection.",
        dis: "📘 Taeniasis (solium) & Cysticercosis / neurocysticercosis.",
        vec: "IH: pigs; humans can act as accidental hosts.\n📘 Sus scrofa domesticus."
      },
      sp: [
        { k: "scolex", n: "Scolex", d: "SMALL GLOBULAR scolex with rostellum, HOOKS and 4 suckers." },
        { k: "gravid", n: "Gravid segment", d: "Gravid segment with LESS THAN 12 lateral uterine branches." },
        { k: "cyst", n: "Cysticercus cellulosae", d: "Bladder-like structure with an inverted scolex bearing 4 suckers and hooks." }
      ],
      clues: ["Scolex small globular with rostellum and hooks", "Gravid segment: less than 12 uterine branches", "Eggs cause cysticercosis / neurocysticercosis", "Cysticercus cellulosae: bladder with inverted scolex"]
    },
    hn: {
      n: "Hymenolepis nana", c: "Dwarf tapeworm",
      f: {
        inf: "Egg.",
        stg: "Egg → Oncosphere → Cysticercoid → Adult worm\n(direct life cycle in one host; insects optional)",
        path: "Harmful stage: Adult.\nMany infections no symptoms; heavy infection (children): abdominal pain, diarrhoea, anorexia, nausea, nose & anal itching (pruritus ani), irritability.\nInternal autoinfection → heavy worm load (hyperinfection), persistence for years.",
        hab: "Adult: small intestine of humans or rodents.\nCysticercoid: in the intestinal villi (same host); optional in insects (fleas, flour beetles).\nEgg: faeces.",
        dx: "Diagnostic stage: Egg with POLAR FILAMENTS in stool (stool microscopy; repeated samples; concentration techniques).",
        feat: "The smallest & most common human tapeworm: 15–40 mm (1.5–4 cm) long, <1 mm thick.\nA. Scolex: protrusible rostellum with hooklets (lab sheet: 'in several circles'; textbooks: a single row), 4 suckers and neck.\nB. Mature segment: WIDER than long; 3 globose testes; med-lateral genital pore.\nEgg: oval; inner & outer membranes; POLAR FILAMENTS (key exam point); inner oncosphere (hexacanth) with 6 hooklets.",
        mot: "Faeco-oral: food or water contaminated with eggs, unwashed hands, or accidental ingestion of infected insects (fleas, flour beetles); internal autoinfection.",
        dis: "Hymenolepiasis.",
        vec: "No intermediate host required (the only cestode with a direct life cycle); insects optional — fleas or flour beetles.\n📘 Xenopsylla cheopis, Tribolium spp."
      },
      sp: [
        { k: "adult", n: "Adult worm", d: "Tiny tapeworm (1.5–4 cm)." },
        { k: "scolex", n: "Scolex", d: "Protrusible rostellum with hooklets, 4 suckers and neck." },
        { k: "mature", n: "Mature segment", d: "Wider than long, 3 globose testes, med-lateral genital pore." },
        { k: "egg", n: "Egg", d: "Oval egg with inner & outer membranes, POLAR FILAMENTS and a hexacanth embryo." }
      ],
      clues: ["Egg with polar filaments (key exam point)", "Only cestode with a direct life cycle — no IH needed", "Smallest & most common human tapeworm (1.5–4 cm)", "Internal autoinfection → hyperinfection"]
    },
    hd: {
      n: "Hymenolepis diminuta", c: "Rat tapeworm",
      f: {
        inf: "Cysticercoid — in infected insects (grain / flour beetles, fleas).",
        stg: "Egg → Oncosphere → Cysticercoid (in insect) → Adult\n(life cycle figure in the lab sheet)",
        path: "Harmful stage: Adult.\nUsually asymptomatic; abdominal pain or discomfort, diarrhoea, nausea or loss of appetite, pruritus ani.",
        hab: "Adult: small intestine of rats, mice (occasionally humans).\nCysticercoid: insect IH.\nEgg: faeces.",
        dx: "Diagnostic stage: Egg in stool (no polar filaments — only polar thickening).",
        feat: "Size 20–60 cm (much larger than H. nana).\nA. Scolex: small; rostellum RUDIMENTARY or ABSENT, with rostellar pouch; 4 suckers (no hooks).\nB. Mature segment: just larger than H. nana.\nEgg: larger, round; polar thickening but NO polar filaments.",
        mot: "Eating food or grain contaminated with infected insects (beetles, fleas). No direct human-to-human transmission.",
        dis: "Hymenolepiasis.",
        vec: "Definitive hosts: rats, mice, occasionally humans.\nIH: insects — grain beetles, flour beetles, fleas.\n📘 Tribolium confusum, Xenopsylla cheopis."
      },
      sp: [
        { k: "scolex", n: "Scolex", d: "Small scolex, rudimentary / absent rostellum (no hooks) with rostellar pouch, 4 suckers." },
        { k: "mature", n: "Mature segment", d: "Like H. nana but just larger." },
        { k: "egg", n: "Egg", d: "Larger round egg, polar thickening but NO polar filaments." }
      ],
      clues: ["Egg WITHOUT polar filaments", "Rostellum rudimentary or absent", "No direct human-to-human transmission", "IH = grain / flour beetles, fleas"]
    },
    dc: {
      n: "Dipylidium caninum", c: "Dog & cat tapeworm / double-pored / cucumber-seed tapeworm",
      f: {
        inf: "Cysticercoid — in an infected flea (or dog louse).",
        stg: "Egg (in egg capsules) → Oncosphere → Cysticercoid (in flea) → Adult\n(life cycle figure in the lab sheet)",
        path: "Harmful stage: Adult.\nMostly mild or asymptomatic; abdominal pain, diarrhoea, irritability, visible crawling proglottids in stool.",
        hab: "Adult: small intestine of dogs & cats (occasionally humans, mostly children).\nCysticercoid: flea.\nEgg capsules: in gravid segments → faeces.",
        dx: "Diagnostic stage: Gravid segments (cucumber-seed shape) / egg capsules in stool.",
        feat: "Adult up to 70 cm (15–70 cm); proglottids look like cucumber seeds.\nA. Scolex: rostellum INTROVERSIBLE; hooks small in 6 ROWS; 4 suckers.\nB. Mature segment: reproductive organs DOUBLE in each segment; genital opening DOUBLE.\nC. Gravid segment: egg masses in egg capsules (1–20 eggs).\nD. Egg capsules: 1–20 eggs each.",
        mot: "Accidentally swallowing an infected flea containing cysticercoids (close contact with pets).",
        dis: "Dipylidiasis.",
        vec: "IH: flea (almost always) or occasionally dog louse.\n📘 Ctenocephalides canis, Ctenocephalides felis, Trichodectes canis."
      },
      sp: [
        { k: "adult", n: "Adult worm (whole mount)", d: "15–70 cm worm with cucumber-seed proglottids." },
        { k: "scolex", n: "Scolex", d: "Introversible rostellum with small hooks in 6 rows, 4 suckers." },
        { k: "mature", n: "Mature segment", d: "Reproductive organs and genital openings DOUBLE in each segment." },
        { k: "gravid", n: "Gravid segment", d: "Segment filled with egg capsules." },
        { k: "egg", n: "Egg capsule", d: "Egg capsule (packet) containing 1–20 eggs." }
      ],
      clues: ["Double-pored: reproductive organs & genital opening double", "Egg capsules with 1–20 eggs", "Hooks small in 6 rows on an introversible rostellum", "Infection by swallowing an infected flea"]
    },
    dl: {
      n: "Diphyllobothrium latum", c: "Broad fish tapeworm",
      f: {
        inf: "Plerocercoid — in freshwater fish muscle / tissue.",
        stg: "Egg (unembryonated) → Coracidium → Procercoid (copepod) → Plerocercoid (fish) → Adult",
        path: "Harmful stage: Adult.\nMostly asymptomatic; mild GI: abdominal discomfort, diarrhoea, nausea, weakness, weight loss.\nVitamin B12 deficiency (worm absorbs massive amounts of dietary B12).\nRare: migration of proglottids → acute intestinal obstruction, cholecystitis.",
        hab: "Adult: small intestine of humans, dogs, cats, bears, foxes & other fish-eating mammals.\nEgg: faeces → water.\nCoracidium: free-swimming in water.\nProcercoid: copepods (1st host).\nPlerocercoid: fish muscle (2nd host).",
        dx: "Diagnostic stage: Egg (unembryonated) in faeces (released continuously through the uterine pore).",
        feat: "Pseudophyllidean cestode; the LARGEST human tapeworm: >10 m (up to 15 m), 3000–5000 proglottids (whole mount 3–10 m).\nA. Scolex: ALMOND-shaped, 2–3 mm, with TWO sucking grooves (BOTHRIA).\nB. Mature segment: WIDER than long (up to 2 cm); dark ROSETTE-shaped (flower-like) central uterus; central UTERINE pore + ventral GENITAL pore; segments do not break off intact — eggs discharged through the uterine pore.",
        mot: "Eating raw or undercooked freshwater fish.",
        dis: "Diphyllobothriasis.",
        vec: "1st host: freshwater crustaceans (copepods).\n2nd host: fish.\n📘 Copepods: Cyclops spp., Diaptomus spp."
      },
      sp: [
        { k: "adult", n: "Whole mount (adult worm)", d: "Very long broad tapeworm (3–10 m), segments wider than long." },
        { k: "scolex", n: "Scolex", d: "ALMOND-shaped scolex with two sucking grooves (BOTHRIA)." },
        { k: "mature", n: "Mature segment", d: "Wider than long; dark ROSETTE-shaped central uterus; uterine pore + ventral genital pore." }
      ],
      clues: ["Scolex almond-shaped with two bothria", "Rosette-shaped central uterus with a uterine pore", "Vitamin B12 deficiency", "Largest human tapeworm (up to 15 m)"]
    },
    eg: {
      n: "Echinococcus granulosus", c: "Hydatid worm",
      f: {
        inf: "To man: EGGS (from dog faeces).\nTo dog: hydatid cyst (protoscolices) in livestock organs.",
        stg: "Egg → Larva (oncosphere) → Hydatid cyst (brood capsules, protoscolices) → Adult (in dog)",
        path: "Harmful stage: Hydatid cyst (larval stage).\nSlow-growing, asymptomatic for years / decades; symptoms when the cyst presses on surrounding tissues.\nMajor risk: rupture (trauma / surgery) → leaks fluid with thousands of protoscolices → anaphylactic shock & spread of infection.",
        hab: "Adult (3–6 mm): small intestine of dogs, wolves, coyotes.\nEgg: canine faeces → environment.\nHydatid cyst: internal organs of IH — in man liver (60–70%), lungs (20–22%), occasionally brain, bones, kidneys.",
        dx: "Diagnostic stage (in man): Hydatid cyst.\n📘 Methods: ultrasound / CT, serology; hydatid sand in removed cyst fluid. No eggs in human stool.",
        feat: "A. Adult: scolex (rostellum with hooks, 4 suckers), 1–2 immature segments, 1–2 mature segments and a gravid segment (uterus full of ova).\nB. Gross specimen of hydatid cyst (larval stage).\nC. Section in hydatid: cyst bladder-like with fibrous capsule produced by the host; outer laminated membrane of the parasite; germinal layer branching into brood capsules from which protoscolices bud off; space occupied by hydatid fluid & hydatid sand (daughter vesicles).\nD. Hydatid sand: protoscolices, cordate (heart) in shape, with inverted scolex and hooks.",
        mot: "Humans: faeco-oral — swallowing eggs from food, water or soil contaminated with dog faeces, or hand-to-mouth after petting infected dogs. No human-to-human transmission.\nDog: eating infected livestock organs.",
        dis: "Cystic echinococcosis (hydatid disease).",
        vec: "Definitive hosts: dogs, wolves, coyotes (canines).\nIntermediate hosts: sheep, goats, cattle; humans = accidental dead-end hosts.\n📘 Canis familiaris; Ovis aries."
      },
      sp: [
        { k: "adult", n: "Adult", d: "Tiny worm: scolex + 1–2 immature, 1–2 mature and one gravid segment." },
        { k: "gross", n: "Gross specimen of hydatid cyst", d: "Fluid-filled cysts in an organ (e.g. liver)." },
        { k: "cyst", n: "Section in hydatid cyst", d: "Host fibrous capsule, laminated membrane, germinal layer with brood capsules & protoscolices." },
        { k: "sand", n: "Hydatid sand", d: "Cordate protoscolices with inverted scolex and hooks." }
      ],
      clues: ["Adult has 1–2 immature, 1–2 mature and a gravid segment (3–6 mm)", "Hydatid sand: cordate protoscolices with inverted scolex", "Cyst wall: host fibrous capsule + laminated membrane + germinal layer", "Liver 60–70%, lungs 20–22%"]
    }
  }
};
