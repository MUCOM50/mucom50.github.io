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
  ends: "2026-12-09T14:00:00",      // الخانة تختفي بعد هذا الوقت — 2 الظهر من آخر يوم امتحان (م11 بالدستور)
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
  // المحتوى من ملازم العملي + النظري. سطر 📘 = مو موجود بأي ملزمة (من المراجع). سطر ⚠️ = اختلاف بين العملي والنظري.
  // gen: true = سلايد عام للجنس بالملزمة (مثل Schistosoma spp. / Taenia spp.)
  src: "ملازم العملي Helminthes (Labs 6–10) + محاضرات النظري (Trematoda 1–5، Cestodes 1–6) 2026–2027",
  P: {
    cs: {
      n: "Clonorchis sinensis", c: "Chinese liver fluke",
      f: {
        inf: "Metacercariae — in freshwater fish.",
        stg: "Egg (embryonated, with miracidium) → Miracidium → Sporocyst → Redia → Cercaria → Metacercaria → Adult\n(life cycle figure in the lab sheet)",
        path: "Harmful stage: Adult (in the biliary ducts).\nInflammation & intermittent obstruction of the biliary ducts.\nAcute phase: abdominal pain, nausea, diarrhoea, eosinophilia.\nLong-standing: cholangitis, cholelithiasis, pancreatitis, cholangiocarcinoma (may be fatal) — a classified carcinogen.\nMild infections: often no symptoms; severe: jaundice.",
        hab: "Adult: biliary tract (liver small bile ducts), sometimes the pancreatic duct; survives 15 years or more.\nEgg: fully embryonated, discharged in the bile ducts → stool → water.\nMiracidium → sporocyst → redia → cercaria: snail (1st IH).\nCercaria: free-swimming → penetrates flesh of freshwater fish.\nMetacercaria: freshwater fish (2nd IH) → excysts in the duodenum and ascends the biliary tract.",
        dx: "Diagnostic stage: Egg (fully embryonated) in stool.\nMethods: microscopic demonstration of eggs in the stool; ultrasound, CT or MRI.",
        feat: "A. Adult: flat, transparent, spatulate (lanceolate) body, pointed anteriorly & rounded posteriorly, 10–25 × 3–5 mm; oral sucker globose with a small acetabulum; short oesophagus, 2 unbranched intestinal ceca; 2 branched testes; many lateral vitelline glands; coiled uterus; single ovary.\nB. Egg: ovoid, thick light yellowish-brown shell, distinct convex operculum, small knob at the opposite end, contains a fully developed miracidium (embryonated when laid).",
        mot: "Eating raw, undercooked, salted, pickled or smoked freshwater fish containing metacercariae.",
        dis: "Clonorchiasis (Chinese / oriental liver fluke).",
        vec: "Definitive host: humans (principal); dogs & other fish-eating canines (and cats) = reservoir hosts.\n1st IH: freshwater snail.\n2nd IH: freshwater fish.\n📘 Snail: Parafossarulus manchouricus (Bithynia spp.); fish: family Cyprinidae."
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
        inf: "Metacercariae — encysted on aquatic plants (water chestnuts, lotus roots, bamboo shoots).",
        stg: "Egg (immature / unembryonated → embryonates in water) → Miracidium → Sporocyst → Redia → Cercaria → Metacercaria (on water plants) → Adult (matures in ~3 months, lives ~1 year)",
        path: "Harmful stage: Adult.\nMost infections light & asymptomatic.\nHeavier: diarrhoea, abdominal pain, fever, vomiting, ascites, anasarca / facial oedema, intestinal obstruction.\nInflammation & ulceration at the site of attachment; allergy to worm products; malabsorption & protein-losing enteropathy (systemic toxaemia).",
        hab: "Adult: mucosa of the duodenum & jejunum of man and pig.\nEgg: stool → water.\nLarval stages: snail (1st IH).\nMetacercaria: on aquatic plants (2nd IH) → excysts in the duodenum.",
        dx: "Diagnostic stage: Egg (unembryonated) in stool.\nMethod: microscopic identification of eggs — indistinguishable from Fasciola hepatica eggs.",
        feat: "A. Adult: large fleshy worm (giant / largest fluke), 20–75 × 8–20 mm; tegument spines; oral sucker SMALLER than the acetabulum; testes highly branched in the posterior 3/5; small branched ovary; short convoluted uterus; similar to but larger than F. hepatica.\nEgg: large, hen's-egg shape, thin transparent shell, operculum, unembryonated — similar to F. hepatica.",
        mot: "Eating raw, unwashed or poorly cooked contaminated water plants (e.g. chestnut) carrying metacercariae.",
        dis: "Fasciolopsiasis.",
        vec: "Definitive host: man or pig.\n1st IH: snail.\n2nd IH: aquatic plants (water chestnuts, lotus roots, bamboo shoots).\n📘 Snails: Segmentina spp. & Hippeutis spp.; plant: Trapa natans."
      },
      sp: [
        { k: "adult", n: "Adult", d: "LARGE fleshy fluke (20–75 mm); oral sucker smaller than ventral sucker; highly branched testes in the posterior 3/5; like F. hepatica but larger." }
      ],
      clues: ["The giant intestinal fluke (20–75 mm)", "Metacercariae on water chestnuts / lotus roots / bamboo shoots", "Oral sucker smaller than the ventral sucker; testes highly branched in posterior 3/5", "Severe cases: anasarca / facial oedema from protein loss"]
    },
    hh: {
      n: "Heterophyes heterophyes", c: "Minute intestinal fish fluke",
      f: {
        inf: "Metacercariae — in the flesh / tissues of fresh or brackish water fish.",
        stg: "Egg (embryonated) → Miracidium → Sporocyst → Redia → Cercaria → Metacercaria (fish) → Adult\n(life cycle figure in the lab sheet)",
        path: "Harmful stage: Adult (+ eggs in ectopic sites).\nSuperficial irritation of the intestinal mucosa with excess mucus secretion, diarrhoea, colicky abdominal pain, nausea, malabsorption.\nEggs may migrate (lymphatics / blood) to the heart → potentially fatal myocardial & valvular damage (heart failure); also to the brain → neurological deficits.",
        hab: "Adult: small intestine (jejunum & upper ileum) of man and fish-eating mammals (dogs, cats) and birds.\nEgg (embryonated): faeces.\nLarval stages: snail (1st IH).\nMetacercaria: fresh / brackish water fish (2nd IH).",
        dx: "Diagnostic stage: Egg (embryonated) in stool.\nMethod: microscopic identification of eggs in the stool.",
        feat: "A. Adult: minute pyriform worm rounded posteriorly (≈1.0–1.7 × 0.3–0.7 mm), covered by minute spines; intestinal ceca unbranched; 3 suckers — oral (very small), ventral (large) and GENITAL sucker adjacent to the ventral sucker; seminal vesicle lacks a cirrus sac; 2 rounded unbranched testes.\nEgg: small, conical operculum, contains a mature miracidium.",
        mot: "Eating raw, undercooked or poorly salted contaminated fish.",
        dis: "Heterophyiasis.",
        vec: "Definitive host: humans (and fish-eating mammals, birds).\n1st IH: snail (brackish or freshwater).\n2nd IH: brackish / fresh water fish.\n📘 Snail: Pirenella conica; fish: Mugil cephalus (mullet), Tilapia."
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
        path: "Harmful stage: Adult.\nAcute (invasion & migration): diarrhoea, abdominal pain, hepatosplenomegaly.\nLung (adult in a thick fibrous capsule): fever, haemoptysis — rusty / chocolate-coloured sputum, urticaria, eosinophilia, chest pain, difficulty breathing.\nChronic: cough, discoloured sputum, chest X-ray abnormalities.\nExtrapulmonary (liver, lymph node, myocardium, testes, pleura, brain, subcutaneous) → more severe.\nCerebral paragonimiasis: headache, fever, paralysis, visual disturbances, seizures.",
        hab: "Adult: cystic spaces in the lung (fibrous capsule); ectopic: brain, spinal cord, muscles, abdominal organs.\nEgg (unembryonated): sputum, or swallowed → stool; embryonates in water.\nLarval stages: freshwater (operculate) snail (1st IH).\nMetacercaria: crab / crayfish (2nd IH).\nMigration in man: duodenum → intestinal wall → peritoneal cavity → abdominal wall & diaphragm → lungs.",
        dx: "Diagnostic stage: Egg (unembryonated) in stool or sputum.\nMethods: microscopy (concentration techniques in light infections), biopsy, radiographs, multi-dot ELISA.",
        feat: "A. Adult: stout, rounded, reddish-brown; tegument with scale-like spines; wavy (2 unbranched) ceca; oral sucker & acetabulum subequal (almost equal); ventral sucker in the middle; testes slightly branched, parallel; single ovary anterior to the testes.\n⚠️ Size: lab sheet 7.5–12 × 4–6 × 3.5–5 mm; theory 7.5–17 × 4–6 mm.\nEgg: ovoid, thick-shelled, golden brown, flattened operculum, unembryonated when laid.",
        mot: "Eating raw, undercooked or pickled freshwater crab or crayfish containing metacercariae.",
        dis: "Paragonimiasis (pulmonary fluke).",
        vec: "Definitive host: man & domestic animals (pigs, dogs, felines).\n1st IH: freshwater (operculate) snail.\n2nd IH: freshwater crab or crayfish.\n📘 Snails: Semisulcospira spp.; crabs: Eriocheir, Potamon."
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
        stg: "Egg → Miracidium → Sporocysts (2 generations) → Cercaria (after 4–8 weeks) → Schistosomulum (cercaria sheds its forked tail) → Adult\nSchistosoma has NO redia and NO metacercaria; no 2nd IH.",
        path: "Harmful stage: Egg (deposited & trapped in tissues → granuloma, fibrosis).\n1. Prepatent: schistosome dermatitis (swimmer's itch) — prickling, erythema, urticaria, petechial haemorrhage, papular pruritic rash; eosinophilic foci in lung & liver.\n2. Acute (egg deposition): Katayama syndrome — malaise, afternoon fever, hepatic pain, eosinophilia; HAEMATURIA (painless, at the end of micturition) = first evidence; dysuria; pus & necrotic debris; frequency; polyps (malignant potential); calcification → sandy bladder; calculi.\n3. Chronic: fibrosis of bladder neck → obstruction (anuria), hydroureter, hydronephrosis ± bacteriuria; vulval hyperplasia; rectal → tenesmus & dysentery; SQUAMOUS CELL CARCINOMA of the bladder (IARC group 1 carcinogen).",
        hab: "Adult: vesical & pelvic venous plexuses (sometimes rectal venules); lifespan average <5 years (20–30 possible).\nEgg: small venules of the perivesical system → bladder lumen → urine.\nMiracidium & sporocysts: Bulinus snail.\nCercaria: free in fresh water.\nSchistosomulum: migrates through tissues to the veins.",
        dx: "Diagnostic stage: Egg (terminal spine) in URINE.\nMethods: urine microscopy — centrifuged deposits or filtration through nucleopore filters (eggs also in blood, pus, seminal fluid); histopathology — bladder mucosal biopsy & rectal biopsy.",
        feat: "Schistosoma spp.: separate sexes (dioecious) — other trematodes are hermaphrodites; eggs NON-operculated.\nMale: 15 × 0.9 mm, thick tuberculate tegument; oral sucker small, ventral sucker large & prominent; gynecophoric canal from behind the ventral sucker to the caudal end, holding the female.\nFemale: long & slender, 20 × 0.25 mm.\nOvum: elongated, brownish-yellow, ~150 × 50 µm, non-operculated, TERMINAL spine.\nCercaria: forked-tailed.",
        mot: "Penetration of the skin by cercariae (infective form) in contaminated fresh water.",
        dis: "Urinary schistosomiasis (urinary bilharziasis, red water fever).",
        vec: "Definitive host: humans.\nIH: freshwater snail of the genus Bulinus.\n📘 Species in Iraq: Bulinus truncatus."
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
        stg: "Egg → Miracidium → Sporocysts (2 generations) → Cercaria → Schistosomulum → Adult\nSchistosoma has NO redia and NO metacercaria; no 2nd IH.",
        path: "Harmful stage: Egg.\nPrepatent & early acute (Katayama fever): like vesical schistosomiasis.\nLate acute: peptic ulcer, malabsorption, GI bleeding — bloody diarrhoea (dysentery), rectal polyp, thrombophlebitis, hepatic fibrosis & portal hypertension (frank ascites less frequent); very heavy infection → severe toxic symptoms.\nChronic: lesions typically in the COLON; few eggs → intestinal & hepatic fibrosis develop slowly.",
        hab: "Adult: branches of the inferior mesenteric vein (lower colon); also intrahepatic portal vein, vesical venules, pulmonary arterioles; infection persists up to 32 years.\nEgg: intestinal wall → STOOL.\nMiracidium & sporocysts: Biomphalaria snail.\nCercaria: fresh water.",
        dx: "Diagnostic stage: Egg (lateral spine) in STOOL.\nMethods: like S. haematobium — microscopy, rectal biopsy (histopathology).",
        feat: "Schistosoma spp.: dioecious; gynecophoric canal; non-operculated eggs.\nMale 6.4–9.9 mm with warty spines (tubercles); testes 6–9 in a grape-like cluster.\nFemale 7.2–14 mm; short uterus with very few eggs (1–3).\nOvum: large, rounded at both ends, CONSPICUOUS LATERAL spine, developing miracidium.",
        mot: "Penetration of the skin by cercariae in contaminated fresh water.",
        dis: "Intestinal schistosomiasis (intestinal bilharziasis, schistosomal dysentery, Katayama syndrome).",
        vec: "Definitive host: humans.\nIH: Biomphalaria snail.\n📘 Species: Biomphalaria alexandrina."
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
        stg: "Egg → Miracidium → Sporocysts (2 generations) → Cercaria → Schistosomulum → Adult\nSchistosoma has NO redia and NO metacercaria; no 2nd IH.",
        path: "Harmful stage: Egg (highest output — up to 3,500 eggs/day → faster fibrosis).\nLate acute: dysentery (pus & blood), loss of appetite & weight, daily fever, epigastric pain, ascites, liver enlargement, granulomas, splenomegaly; ectopic lesions in lung & brain.\nChronic: increasing liver fibrosis → LIVER CIRRHOSIS (prominent); colonic fibro-obstructive lesions; ascites, emaciation, dyspnoea, dilated abdominal veins, myocarditis, cerebral schistosomiasis.\nHeavy: papillomas, small-intestine stenosis, hepatic & pulmonary fibrosis.",
        hab: "Adult: tributaries of the superior mesenteric vein (small intestine); later some migrate to the inferior mesenteric or hepatic portal vein; lifespan 4–5 years (longest 35).\nEgg: intestinal wall → stool.\nMiracidium & sporocysts: Oncomelania snail.\nCercaria: fresh water.",
        dx: "Diagnostic stage: Egg in stool.\nMethods: like S. haematobium — microscopy, rectal biopsy.",
        feat: "Schistosoma spp.: dioecious; gynecophoric canal; non-operculated eggs.\nMale 12–20 × 0.6 mm, SMOOTH tegument, suckers subequal, testes usually 7 (large).\nFemale 15–30 × 0.1 mm, held in continuous copulation.\nOvum: rounded, 70–100 µm, ciliated miracidium, minute blunt KNOB-LIKE lateral projection (spine).",
        mot: "Penetration of the skin by cercariae in contaminated fresh water.",
        dis: "Schistosomiasis japonicum — oriental blood fluke (intestinal bilharziasis, Katayama syndrome).",
        vec: "Definitive host: humans; reservoirs (zoonotic): dogs, cats, rodents, pigs, horses, goats.\nIH: Oncomelania snail.\n📘 Species: Oncomelania hupensis (amphibious)."
      },
      sp: [
        { k: "egg", n: "Ovum", d: "Rounded ovum with only a small KNOB-LIKE lateral spine." }
      ],
      clues: ["Ovum with a knob-like lateral spine", "Adults in the superior mesenteric veins"]
    },
    tsa: {
      n: "Taenia saginata", c: "Beef tapeworm",
      f: {
        inf: "Cysticercus bovis — in raw / undercooked beef.",
        stg: "Egg (hexacanth embryo / oncosphere) → Cysticercus bovis (striated muscles of cattle) → Adult (matures in 3–4 months, lives up to 25 years)",
        path: "Harmful stage: Adult.\nLight infections asymptomatic; heavier: abdominal discomfort, epigastric pain, vomiting, diarrhoea, loss of appetite, allergic reactions, weakness, weight loss, mild irritation at the attachment site; appendicitis; anal pruritus (motile proglottids); obstruction of the intestine, bile & pancreatic ducts, appendix.\nMan does NOT get cysticercosis from T. saginata.",
        hab: "Adult: middle third of the small intestine of man — the only definitive host.\nEgg / gravid proglottids: faeces, perianal area, grass & soil.\nCysticercus bovis: striated muscles of cattle (IH).",
        dx: "Diagnostic stage: Egg (indistinguishable from T. solium & Echinococcus) or gravid proglottid in stool or from the perianal area.\nMethods: stool microscopy (species can't be told from the egg), cellophane tape / perianal swab, PCR; count the gravid uterine branches.",
        feat: "Taenia spp. — A. Gross specimen: strobila = scolex (4 suckers & neck) + immature, mature & gravid segments.\nT. saginata (beef / hookless tapeworm): 4–10 m (up to 24–25 m), 1000–2000 proglottids; scolex LARGE, pear-shaped / quadrate, 4 suckers, single apical depression, NO rostellum & NO hooks (1–2 mm); proglottids actively motile.\nC. Mature segment (Taenia spp.): lateral genital atrium; central club-like uterus; ovary BI-LOBED; single vitelline gland; many lateral testes; vasa efferentia → single vas deferens; excretory ducts 2 lateral + 1 transverse.\nD. Gravid segment: longer than wide; other sex organs atrophied; uterus with MORE THAN 12 lateral branches filled with eggs.\n⚠️ Number of branches: lab sheet 13–30; theory 15–20.\nE. Ova (Taenia spp.): roundish, yellow-brown, 31 × 43 µm, thick brown radially striated shell (slender rods), hexacanth embryo with 3 pairs of hooklets.",
        mot: "Eating raw or undercooked beef containing cysticercus bovis.",
        dis: "Taeniasis saginata (beef tapeworm infection).",
        vec: "Definitive host: man only.\nIH: cattle (and other herbivores).\n📘 Bos taurus."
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
        inf: "Cysticercus cellulosae in poorly cooked pork → taeniasis.\nEGGS (water, vegetables, autoinfection, finger contamination) → cysticercosis — man acts as intermediate host.",
        stg: "Egg → Hexacanth embryo (oncosphere) → Cysticercus cellulosae (pig or man, 2–3 months) → Adult (in man, matures 3–4 months, lives up to 25 years)",
        path: "Harmful stage: Cysticercus cellulosae (larva) — adult worms cause little disturbance (like T. saginata).\nCYSTICERCOSIS: cysts anywhere — most commonly brain, CSF, skeletal muscle, subcutaneous tissue, eye.\nNeurocysticercosis = the most common parasitic disease of the CNS: seizures (most common), headache, dizziness, raised ICP / hydrocephalus, blurred vision; racemose type (grape-like clusters).\nLiving larva → little inflammation; death of the larva → inflammation & oedema → symptoms → calcified nodule.",
        hab: "Adult: small intestine of man (the only definitive host).\nEgg / gravid segments (passed in chains of 5–6): faeces.\nCysticercus cellulosae: skeletal muscle & myocardium of pig; in man — CNS, muscles, subcutaneous tissue, eye, lungs, heart, liver.",
        dx: "Diagnostic stage: Egg (indistinguishable from T. saginata & Echinococcus) or gravid proglottid (7–12 uterine arms).\nTaeniasis: stool microscopy, anal swab, PCR, coproantigen ELISA.\nCysticercosis: X-ray, biopsy of subcutaneous cyst, CT / MRI (brain), serology (IHA, CF, RIA); EITB = test of choice.",
        feat: "Pork / armed (hook) tapeworm, shorter than T. saginata: 2–4 m (<4 m, <1000 proglottids).\nA. Scolex: SMALL GLOBULAR (≈1 mm), 4 suckers + ROSTELLUM with a DOUBLE circle of alternating large & small HOOKS (solar appearance), neck.\nMature segment: closely resembles T. saginata. 📘 Textbooks: tri-lobed ovary.\nB. Gravid segment: smaller, uterus with LESS THAN 12 (7–12) lateral branches; 30,000–50,000 eggs.\nC. Cysticercus cellulosae: bladder-like, fluid-filled, 5 × 8–10 mm; scolex deeply invaginated (inverted) with 4 suckers, rostellum & hooks.",
        mot: "Taeniasis: eating raw / undercooked pork with cysticerci.\nCysticercosis: ingesting eggs in water or vegetables, autoinfection, finger contamination of close contacts.",
        dis: "Taeniasis solium (pork tapeworm infection) & Cysticercosis (neurocysticercosis).",
        vec: "Definitive host: man only.\nIH: pig (usual); man = accidental IH (cysticercosis).\n📘 Sus scrofa domesticus."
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
        inf: "Egg (immediately infective when passed); cysticercoid in insects (indirect route).",
        stg: "Egg → Oncosphere (hexacanth) → Cysticercoid (in the intestinal villus) → Adult\nDirect life cycle in one host; insects optional (indirect).",
        path: "Harmful stage: Adult (heavy infection; due to immunological response).\nOften no symptoms. Heavy (children): diarrhoea, anorexia, vomiting, insomnia, loss of appetite & weight, irritability, headache, dizziness, pruritus of nose & anus, abdominal pain, pallor; desquamation or necrosis of intestinal epithelium.\nInternal autoinfection → hyperinfection & persistence for years (adult lifespan only 4–6 weeks).",
        hab: "Adult: ileum (small intestine) of humans or rodents.\nCysticercoid: inside the intestinal villus (same host) — or in arthropods (beetles, fleas).\nEgg: stool (survives <10 days outside).",
        dx: "Diagnostic stage: Egg (proglottids not recovered — they disintegrate before passage).\nMethods: stool examination (repeated samples, concentration; eggs float in saturated salt).",
        feat: "Smallest tapeworm of man: 25–40 mm × 1 mm (lab: 15–40 mm), ~200 proglottids broader than long; long slender neck.\nA. Scolex: 4 suckers + protrusible rostellum with a crown of 20–30 minute hooklets.\n⚠️ Lab sheet: hooklets 'in several circles'; theory: 'rostellar crown' (one row).\nB. Mature segment: wider than long, 3 globose testes, mid-lateral genital pore; transverse sac-like uterus.\nEgg: spherical, 30–47 µm, two thin membranes; inner membrane with polar thickenings each giving 4–8 long POLAR FILAMENTS; hexacanth embryo.",
        mot: "Direct: ingesting eggs (contaminated food, water, hands — faeco-oral).\nAutoinfection: internal (eggs hatch in the intestine) and external (own eggs, faeco-oral).\nIndirect: accidental ingestion of infected arthropods (rice & flour beetles, fleas).",
        dis: "Hymenolepiasis (dwarf tapeworm infection).",
        vec: "No intermediate host required (the only human tapeworm completing its cycle in one host).\nOptional IH: beetles (rice & flour beetles) and fleas.\n📘 Tribolium spp., Xenopsylla cheopis."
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
        path: "Harmful stage: Adult.\nUsually no symptoms; sometimes abdominal pain, diarrhoea, nausea, loss of appetite, pruritus ani.",
        hab: "Adult: small intestine of rats & mice (accidentally humans, especially children); matures in ~20 days.\nCysticercoid: arthropod IH (fleas, grain / flour beetles, mealworm).\nEgg: faeces.",
        dx: "Diagnostic stage: Egg.\nMethod: stool examination.",
        feat: "Rat tapeworm: 20–60 cm × 3.5–4 mm, 1000+ proglottids; short stout neck.\nA. Scolex: small, 4 small suckers, RUDIMENTARY UNARMED rostellum (or absent) with rostellar pouch.\nB. Mature segment: wider than long, 3 globose testes, mid-lateral genital pore — just larger than H. nana.\nEgg: tanned outer membrane, space, inner membrane with a pair of polar thickenings but NO polar filaments.\nCysticercoid: no bladder, has a tail.",
        mot: "Accidental ingestion of infected insects in precooked cereals, flour, dried fruits (or from the environment by children). No direct human-to-human transmission.",
        dis: "Hymenolepiasis (rat tapeworm infection).",
        vec: "Definitive host: rats, mice; occasionally humans.\nIH: arthropods — fleas, grain / flour beetles, mealworm.\n📘 Tribolium confusum, Xenopsylla cheopis."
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
        path: "Harmful stage: Adult.\nUsually asymptomatic & self-limited; may cause diarrhoea, unrest / irritability, abdominal pain, crawling proglottids in stool.",
        hab: "Adult: small intestine of dogs & cats (rarely man — children, infants).\nGravid segments with egg capsules: migrate out of the anus or pass in faeces.\nCysticercoid: in the haemocoel of the flea / louse.",
        dx: "Diagnostic stage: Egg capsule (in gravid segments).\nMethod: stool examination.",
        feat: "Cucumber / double-pored tapeworm: 10–70 cm, several hundred proglottids.\nA. Scolex: rhomboidal, 4 suckers, introversible club-shaped rostellum (proboscis) with minute hooks in 6 ROWS.\nB. Mature segment: reproductive organs DOUBLE (paired ♂ & ♀), genital pore at EACH lateral margin.\nC. Gravid segment: like a cucumber seed, filled with egg capsules.\nD. Egg capsule: 1–20 fully embryonated eggs.",
        mot: "Accidental ingestion of an infected flea (children in close contact with pets).",
        dis: "Dipylidiasis (dog tapeworm infection).",
        vec: "Definitive host: dogs, cats; rarely man.\nIH: dog flea, dog louse or other arthropod (larvae ingest egg capsules).\n📘 Ctenocephalides canis, C. felis, Trichodectes canis."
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
        inf: "Plerocercoid larva (sparganum) — in freshwater fish.",
        stg: "Egg (operculated, immature) → Coracidium (ciliated oncosphere, in water) → Procercoid (in Cyclops) → Plerocercoid / sparganum (in fish) → Adult (in 3–5 weeks)",
        path: "Harmful stage: Adult.\nUsually asymptomatic; occasional diarrhoea, abdominal pain, fatigue, vomiting, dizziness, anorexia, nausea.\nBothriocephalus anaemia: vitamin B12 deficiency → anaemia & neurological problems (heavy infection).\nPeptic ulcer, appendicitis; proglottid migration → acute intestinal obstruction, cholecystitis.",
        hab: "Adult: small intestine of man (main), dogs, cats, bears & other fish-eating mammals.\nEgg: faeces → cool fresh water (embryonates).\nCoracidium: free in water.\nProcercoid: Cyclops (copepod, 1st IH).\nPlerocercoid: flesh of freshwater fish (2nd IH: minnows → predator fish e.g. trout, perch, pike).",
        dx: "Diagnostic stage: Egg (with operculum) in stool — up to 1,000,000 eggs/day.\nMethod: stool examination.",
        feat: "Order Pseudophyllidea; LARGEST human tapeworm: up to 10–15 m, 3000–4000 (–5000) proglottids each up to 2 cm wide.\nA. Scolex: almond / spatula-like, 2–3 mm, a pair of linear sucking grooves (BOTHRIA).\nB. Mature segment: wider than long; dark ROSETTE-shaped central uterus; central UTERINE pore + ventral GENITAL pore; eggs released via the uterine pore (segments don't break off full).\nEgg: ovoid, light golden-yellow, operculum at one end + small thickening at the other (≈30 × 50 µm per theory).",
        mot: "Eating raw or undercooked freshwater fish containing plerocercoids.",
        dis: "Diphyllobothriasis (fish tapeworm infection).",
        vec: "1st IH: Cyclops (copepod / water flea).\n2nd IH: freshwater (plankton-feeding) fish.\nDefinitive host: man; reservoirs: dogs, bears.\n📘 Also Diaptomus spp."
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
        inf: "To man: EGG (from dog faeces).\nTo dog: protoscolices in hydatid cysts of livestock organs.",
        stg: "Egg → Oncosphere (hexacanth embryo) → Hydatid cyst (germinal layer → brood capsules → protoscolices; daughter cysts) → Adult in dog (32–80 days)",
        path: "Harmful stage: Hydatid cyst (larval stage).\nUnilocular (most) or osseous hydatid; slow-growing like a tumour (5–20 years); symptoms depend on site:\nliver → obstructive jaundice; peribronchial → pulmonary abscess; brain → raised ICP & Jacksonian epilepsy; kidney → renal dysfunction; large abdominal cyst → discomfort.\nRupture (spontaneous / blow / surgery) → ANAPHYLAXIS & implantation of protoscolices (secondary echinococcosis).",
        hab: "Adult (3–6 mm): small intestine of dogs & canines (wolves, foxes, coyotes), scolex between the villi.\nEgg: dog faeces.\nHydatid cyst: liver (60–70%) > lungs (20–22%) > any organ incl. bone, brain, kidney — in sheep, goat, swine, cattle, horse, camel and man.",
        dx: "Diagnostic stage (in man): Hydatid cyst.\nMethods: serology — specific antigen in serum & CSF (double diffusion, CIEP), raised IgE, Casoni skin test (old); imaging — ultrasound (WHO-IWGE stages CL, CE1–CE5), CT, MRI. Eggs are NOT found in human stool.",
        feat: "A. Adult: smallest tapeworm (3–6 mm): pyriform scolex with 4 suckers + rostellum with a DOUBLE row of alternating hooks; neck; 1 immature, 1 mature and 1–2 gravid segments (3–4 proglottids); gravid uterus full of ova.\nB. Gross hydatid cyst (larval stage): 1–7 cm (up to 30 cm), clear colourless fluid.\nC. Section in hydatid: pericyst = host fibrous capsule; ectocyst = laminated, hyaline (white of boiled egg); endocyst = germinal layer → brood capsules → protoscolices; daughter & grand-daughter cysts; hydatid fluid & sand.\nD. Hydatid sand: cordate (heart-shaped) protoscolices with inverted scolex & hooks.",
        mot: "Humans: faeco-oral — swallowing eggs from food, water or soil contaminated with dog faeces, or hand-to-mouth after petting infected dogs. No human-to-human transmission.\nDog: eating infected livestock organs.",
        dis: "Cystic (unilocular) echinococcosis — hydatid disease, hydatidosis.",
        vec: "Definitive host: dogs & other canines (wolves, foxes, coyotes).\nIH: sheep, goats, swine, cattle, horses, camels (hydatid in cattle is sterile); man = accidental dead-end IH.\n📘 Canis familiaris; Ovis aries."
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
