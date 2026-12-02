// 🔬 خانة امتحان Parasitology الفصلي الثاني (عملي — 10 Stations)
// المصدر الرسمي: تبليغ الفرع (announcements/JylieEiVrg5603dJDYsK). المادة العلمية مرجع سريع — الأساس محاضرات العملي والنظري.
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
  P: {
    cs: {
      n: "Clonorchis sinensis", c: "Chinese (Oriental) liver fluke",
      f: {
        inf: "Metacercaria — encysted in the flesh of freshwater fish.",
        stg: "Egg → Miracidium → Sporocyst → Redia → Cercaria → Metacercaria → Adult",
        path: "Harmful stage: Adult.\nIrritation + toxins in bile ducts → epithelial hyperplasia, periductal fibrosis, cholangitis, biliary obstruction (jaundice), gallstones, cirrhosis; associated with cholangiocarcinoma.",
        hab: "Adult: bile ducts of man (DH; dogs & cats = reservoir).\nEgg: passed in stool → water.\nMiracidium → sporocyst → redia → cercaria: inside the snail (1st IH).\nMetacercaria: muscles / under scales of freshwater fish (2nd IH).",
        dx: "Diagnostic stage: Egg.\nMethods: stool examination (direct smear / concentration), duodenal aspirate; ultrasound & serology are supportive.",
        feat: "Adult: flat, elongated leaf-shaped, transparent (10–25 mm); two deeply branched testes one behind the other in the posterior third; unbranched intestinal caeca.\nEgg: small (~30 µm), yellowish-brown, operculated with prominent opercular shoulders, small knob at the abopercular end, embryonated — 'electric bulb' shape.",
        mot: "Eating raw / undercooked / pickled freshwater fish containing metacercariae.",
        dis: "Clonorchiasis (Oriental liver fluke disease).",
        vec: "1st IH (snail): Parafossarulus manchouricus (also Bithynia spp.).\n2nd IH: freshwater fish (family Cyprinidae — carp)."
      },
      sp: [
        { k: "adult", n: "Adult worm", d: "Transparent leaf-shaped fluke; two deeply BRANCHED testes in TANDEM in the posterior third." },
        { k: "egg", n: "Egg", d: "Tiny operculated egg with prominent opercular SHOULDERS and a small abopercular knob; contains a miracidium ('electric bulb')." }
      ],
      clues: ["Operculated egg with opercular shoulders + abopercular knob ('electric bulb')", "Adult lives in the BILE DUCTS; associated with cholangiocarcinoma", "Two deeply branched testes in tandem in the posterior third"]
    },
    fb: {
      n: "Fasciolopsis buski", c: "Giant intestinal fluke",
      f: {
        inf: "Metacercaria — encysted on aquatic (water) plants.",
        stg: "Egg → Miracidium → Sporocyst → Redia → Cercaria → Metacercaria → Adult",
        path: "Harmful stage: Adult.\nAttachment → inflammation, ulceration & bleeding of intestinal mucosa; heavy infection → diarrhoea, malabsorption, intestinal obstruction; toxic metabolites → oedema of face, abdominal wall & legs, ascites; eosinophilia.",
        hab: "Adult: small intestine (duodenum & jejunum) of man (pig = reservoir).\nEgg: stool → water.\nLarval stages: inside the snail.\nMetacercaria: on the surface of water plants.",
        dx: "Diagnostic stage: Egg (occasionally adult in stool / vomit).\nMethod: stool examination (direct / concentration).",
        feat: "Adult: LARGEST intestinal fluke (2–7.5 cm), thick & fleshy, NO cephalic cone, ventral sucker large & close to the oral sucker, unbranched caeca, two branched testes in tandem.\nEgg: large (~135 × 80 µm), ovoid, yellowish-brown, thin shell, small operculum, unembryonated — like Fasciola hepatica egg.",
        mot: "Ingestion of metacercariae on raw water plants (peeling water caltrop / water chestnut with the teeth).",
        dis: "Fasciolopsiasis.",
        vec: "IH (snails): Segmentina spp. & Hippeutis spp. (planorbid snails).\nPlants carrying metacercariae: Trapa natans (water caltrop), Eliocharis tuberosa (water chestnut)."
      },
      sp: [
        { k: "adult", n: "Adult worm", d: "Very large fleshy fluke WITHOUT a cephalic cone; unbranched intestinal caeca; branched testes in tandem." },
        { k: "egg", n: "Egg", d: "LARGE ovoid operculated egg, thin shell, unembryonated (looks like Fasciola egg)." }
      ],
      clues: ["Largest intestinal fluke; no cephalic cone", "Metacercariae encyst on water plants (water caltrop / chestnut)", "Toxic oedema of face & legs in heavy infection"]
    },
    hh: {
      n: "Heterophyes heterophyes", c: "Small intestinal fluke",
      f: {
        inf: "Metacercaria — in the muscles of fish (mullet, Tilapia).",
        stg: "Egg (embryonated) → Miracidium → Sporocyst → Redia → Cercaria → Metacercaria → Adult",
        path: "Harmful stage: Adult (+ eggs in ectopic sites).\nMild inflammation of intestinal mucosa → colicky abdominal pain, mucous diarrhoea; eggs may enter lymph / blood → myocarditis & heart failure, brain lesions.",
        hab: "Adult: small intestine (between the villi of jejunum).\nEgg: stool (ectopic: heart, brain).\nLarval stages: inside the snail.\nMetacercaria: muscles of fish.",
        dx: "Diagnostic stage: Egg.\nMethod: stool examination (direct / concentration).",
        feat: "Adult: tiny pear-shaped fluke (1–2 mm), spiny tegument, THREE suckers — oral, ventral and a GENITAL sucker (gonotyl) beside the ventral sucker; two oval testes side by side at the posterior end.\nEgg: small (~28 µm), light brown, operculated, embryonated, without prominent shoulders.",
        mot: "Eating raw / undercooked / insufficiently salted fish (e.g. fesikh) containing metacercariae.",
        dis: "Heterophyiasis.",
        vec: "1st IH (snail): Pirenella conica.\n2nd IH (fish): Mugil cephalus (mullet), Tilapia nilotica."
      },
      sp: [
        { k: "adult", n: "Adult worm", d: "Tiny pear-shaped fluke with THREE suckers (genital sucker beside the ventral sucker) and two oval testes side by side." },
        { k: "egg", n: "Egg", d: "Small operculated embryonated egg without prominent opercular shoulders." }
      ],
      clues: ["Three suckers: oral, ventral and genital sucker (gonotyl)", "Infection from salted / undercooked mullet (fesikh)", "Eggs may reach the heart → myocarditis"]
    },
    pw: {
      n: "Paragonimus westermani", c: "Lung fluke",
      f: {
        inf: "Metacercaria — in freshwater crabs & crayfish.",
        stg: "Egg (unembryonated) → Miracidium → Sporocyst → Redia → Cercaria → Metacercaria → Adult",
        path: "Harmful stage: Adult.\nAdults in the lungs → inflammatory reaction & fibrous cysts → chronic cough, chest pain, haemoptysis with rusty-brown sputum ('endemic haemoptysis') — mimics pulmonary TB; ectopic cerebral paragonimiasis → seizures.",
        hab: "Adult: lungs, inside fibrous cysts (usually in pairs) near bronchioles; ectopic: brain, liver, abdominal wall.\nEgg: coughed up in sputum or swallowed → stool.\nLarval stages: inside the snail.\nMetacercaria: gills / muscles of crabs & crayfish.",
        dx: "Diagnostic stage: Egg.\nMethods: sputum examination (also stool, pleural fluid); chest X-ray; serology.",
        feat: "Adult: thick, plump, ovoid 'coffee bean' fluke (7–12 mm), reddish-brown, spiny tegument, ventral sucker near the middle, lobed testes side by side, lobed ovary.\nEgg: golden-brown (~85 × 55 µm), thick shell thickened at the abopercular end, flattened operculum with shoulders, unembryonated.",
        mot: "Eating raw / undercooked / pickled (wine-soaked) crabs or crayfish containing metacercariae.",
        dis: "Paragonimiasis (pulmonary distomiasis, endemic haemoptysis).",
        vec: "1st IH (snails): Semisulcospira spp. (Melania), Thiara spp.\n2nd IH: freshwater crabs (Eriocheir, Potamon) & crayfish."
      },
      sp: [
        { k: "adult", n: "Adult worm", d: "Thick ovoid 'coffee-bean' fluke, reddish-brown, spiny; lobed testes side by side." },
        { k: "egg", n: "Egg", d: "Golden-brown operculated egg, flattened operculum, shell THICKENED at the abopercular end, unembryonated (found in SPUTUM)." }
      ],
      clues: ["Eggs found in SPUTUM", "'Coffee-bean' shaped adult in lung cysts", "Infection from raw crabs / crayfish", "Rusty sputum — mimics TB"]
    },
    sh: {
      n: "Schistosoma haematobium", c: "Blood fluke — urinary",
      f: {
        inf: "Cercaria (fork-tailed / furcocercous) — free in fresh water.",
        stg: "Egg → Miracidium → Mother sporocyst → Daughter sporocyst → Cercaria → Schistosomulum → Adult (no redia, no metacercaria)",
        path: "Harmful stage: Egg (trapped in tissues → granuloma).\nCercarial dermatitis at entry; Katayama fever (acute); chronic: terminal haematuria, dysuria, bladder granulomas & polyps, sandy patches, fibrosis & calcification of the bladder, ureteric obstruction → hydronephrosis & renal failure; squamous cell carcinoma of the bladder.",
        hab: "Adult: vesical & pelvic venous plexuses (around the urinary bladder).\nEgg: bladder wall → urine.\nMiracidium & sporocysts: inside the snail.\nCercaria: free in water.\nSchistosomulum: migrates in blood → lungs → liver (portal) → vesical plexus.",
        dx: "Diagnostic stage: Egg.\nMethods: urine examination (terminal urine, around midday) by sedimentation / filtration; bladder biopsy (cystoscopy); serology.",
        feat: "Male: ~10–15 mm, gynecophoral canal, 4–5 testes, fine tubercles on the tegument.\nFemale: longer & slender (~20 mm), ovary in the posterior third, long uterus with many eggs (20–30).\nEgg: large (~140 × 60 µm), oval, NON-operculated, TERMINAL spine, contains a miracidium.",
        mot: "Skin penetration by cercariae while wading / swimming / bathing in contaminated fresh water.",
        dis: "Urinary schistosomiasis (urinary bilharziasis) — endemic in Iraq.",
        vec: "IH (snail): Bulinus truncatus."
      },
      sp: [
        { k: "adult", n: "Adult male & female (in copula)", d: "Male with gynecophoral canal holding a slender female; male has 4–5 testes; female ovary in the posterior third." },
        { k: "egg", n: "Egg", d: "Large non-operculated egg with a TERMINAL spine, contains a miracidium (found in URINE)." },
        { k: "cercaria", n: "Cercaria", d: "Fork-tailed (furcocercous) cercaria — the infective stage that penetrates skin." }
      ],
      clues: ["Egg with TERMINAL spine, found in urine", "Adults in the vesical venous plexus", "Associated with squamous cell carcinoma of the bladder", "Snail host: Bulinus truncatus"]
    },
    sm: {
      n: "Schistosoma mansoni", c: "Blood fluke — intestinal",
      f: {
        inf: "Cercaria (fork-tailed / furcocercous) — free in fresh water.",
        stg: "Egg → Miracidium → Mother sporocyst → Daughter sporocyst → Cercaria → Schistosomulum → Adult (no redia, no metacercaria)",
        path: "Harmful stage: Egg.\nIntestinal: colitis, bloody diarrhoea (dysentery), polyps; eggs carried to the liver → granulomas → periportal 'pipe-stem' (Symmers) fibrosis → portal hypertension, splenomegaly, oesophageal varices (haematemesis), ascites.",
        hab: "Adult: inferior mesenteric veins (portal system draining the colon & rectum).\nEgg: wall of the colon → stool (some → liver).\nMiracidium & sporocysts: inside the snail.\nCercaria: free in water.\nSchistosomulum: blood → lungs → liver → mesenteric veins.",
        dx: "Diagnostic stage: Egg.\nMethods: stool examination (Kato-Katz / concentration); rectal snip biopsy; serology.",
        feat: "Male: 6–9 testes, COARSE tubercles on the tegument.\nFemale: ovary in the anterior half, short uterus with 1–2 eggs (usually one).\nEgg: ~140 × 60 µm, oval, non-operculated, LATERAL spine, contains a miracidium.",
        mot: "Skin penetration by cercariae in contaminated fresh water.",
        dis: "Intestinal schistosomiasis (intestinal / hepatosplenic bilharziasis).",
        vec: "IH (snail): Biomphalaria alexandrina (Biomphalaria spp.)."
      },
      sp: [
        { k: "adult", n: "Adult male & female (in copula)", d: "Male with coarse tubercles and 6–9 testes; female ovary in the anterior half, uterus with ONE egg." },
        { k: "egg", n: "Egg", d: "Large oval non-operculated egg with a prominent LATERAL spine (found in STOOL)." }
      ],
      clues: ["Egg with a prominent LATERAL spine", "Periportal 'pipe-stem' (Symmers) fibrosis", "Adults in the inferior mesenteric veins", "Snail host: Biomphalaria"]
    },
    sj: {
      n: "Schistosoma japonicum", c: "Oriental blood fluke",
      f: {
        inf: "Cercaria (fork-tailed / furcocercous) — free in fresh water.",
        stg: "Egg → Miracidium → Mother sporocyst → Daughter sporocyst → Cercaria → Schistosomulum → Adult (no redia, no metacercaria)",
        path: "Harmful stage: Egg.\nMost severe species (highest egg output): Katayama fever, intestinal lesions, severe hepatosplenic fibrosis & portal hypertension; ectopic eggs in the brain → cerebral schistosomiasis (epilepsy).",
        hab: "Adult: superior mesenteric veins (small intestine).\nEgg: intestinal wall → stool.\nMiracidium & sporocysts: inside the amphibious snail.\nCercaria: free in water.",
        dx: "Diagnostic stage: Egg.\nMethods: stool examination; rectal biopsy; serology.",
        feat: "Male: 6–8 (usually 7) testes, SMOOTH tegument (no tubercles).\nFemale: ovary in the middle, long uterus with many eggs (50–300).\nEgg: smaller (~85 × 60 µm), rounded, non-operculated, small LATERAL KNOB (rudimentary spine), contains a miracidium.",
        mot: "Skin penetration by cercariae in contaminated fresh water.",
        dis: "Oriental (Asiatic) schistosomiasis — Katayama disease.",
        vec: "IH (snail): Oncomelania hupensis (amphibious snail). Many reservoir animals (zoonosis)."
      },
      sp: [
        { k: "adult", n: "Adult male & female (in copula)", d: "Male with SMOOTH tegument (no tubercles) and ~7 testes; female ovary in the middle, many eggs in uterus." },
        { k: "egg", n: "Egg", d: "Rounded non-operculated egg with only a small lateral KNOB (rudimentary spine)." }
      ],
      clues: ["Egg rounded with a small lateral knob (rudimentary spine)", "Male with smooth tegument — no tubercles", "Snail host: Oncomelania (amphibious)", "Katayama disease; cerebral schistosomiasis"]
    },
    tsa: {
      n: "Taenia saginata", c: "Beef tapeworm (unarmed tapeworm)",
      f: {
        inf: "Cysticercus bovis — in the muscles of cattle (beef).",
        stg: "Egg (onchosphere / hexacanth embryo) → Cysticercus bovis → Adult",
        path: "Harmful stage: Adult (mild).\nUsually asymptomatic or vague abdominal discomfort, nausea, weight loss; gravid segments actively crawl out of the anus → perianal itching; rarely appendicitis / obstruction. Man does NOT get cysticercosis from T. saginata.",
        hab: "Adult: small intestine (upper jejunum) of man — the only DH.\nEgg / gravid segment: stool → soil & pasture.\nCysticercus bovis: skeletal & cardiac muscles of cattle (IH).",
        dx: "Diagnostic stage: Gravid proglottid (+ eggs).\nMethods: gravid segments in stool — count the uterine branches (15–30 each side); eggs in stool or perianal cellophane tape (eggs can't tell the species); scolex after treatment.",
        feat: "Adult 4–10 m.\nScolex: quadrate, 4 suckers, NO rostellum, NO hooks (unarmed).\nMature segment: BILOBED ovary (no accessory lobe).\nGravid segment: longer than broad, uterus with 15–30 lateral branches on each side.\nEgg (Taenia egg): spherical ~35 µm, thick radially striated embryophore, hexacanth embryo (6 hooks).",
        mot: "Eating raw / undercooked beef containing cysticercus bovis.",
        dis: "Taeniasis (saginata).",
        vec: "IH: cattle (Bos taurus) / buffalo."
      },
      sp: [
        { k: "scolex", n: "Scolex", d: "Quadrate scolex with 4 suckers, NO rostellum and NO hooks (unarmed)." },
        { k: "mature", n: "Mature segment", d: "Mature proglottid with a BILOBED ovary (no accessory lobe)." },
        { k: "gravid", n: "Gravid segment", d: "Gravid proglottid, uterus with 15–30 lateral branches on each side." },
        { k: "egg", n: "Taenia egg", d: "Spherical egg, thick radially striated embryophore, hexacanth embryo (same for both Taenia species)." }
      ],
      clues: ["Scolex with 4 suckers, no rostellum, no hooks", "Gravid segment: 15–30 uterine branches each side", "Bilobed ovary in the mature segment", "Infection from raw beef"]
    },
    tso: {
      n: "Taenia solium", c: "Pork tapeworm (armed tapeworm)",
      f: {
        inf: "Cysticercus cellulosae in pork → taeniasis.\nEGG (faeco-oral / autoinfection) → cysticercosis (man acts as IH).",
        stg: "Egg → Onchosphere → Cysticercus cellulosae → Adult",
        path: "Harmful stage: Cysticercus cellulosae (larva) → CYSTICERCOSIS: neurocysticercosis (epilepsy, raised ICP, hydrocephalus), ocular (visual loss), subcutaneous nodules, muscles; dead cysts calcify & provoke inflammation.\nAdult: mild intestinal symptoms.",
        hab: "Adult: small intestine of man (DH).\nEgg: stool.\nCysticercus cellulosae: muscles of pig; in man — subcutaneous tissue, muscles, brain, eye.",
        dx: "Taeniasis: gravid segments in stool (7–13 uterine branches), eggs.\nCysticercosis: CT / MRI (cyst with scolex), X-ray for calcified cysts, serology (ELISA / EITB), biopsy of subcutaneous nodule, fundoscopy.",
        feat: "Adult 2–3 m.\nScolex: globular, 4 suckers + rostellum ARMED with a DOUBLE row of hooks.\nMature segment: TRILOBED ovary (accessory lobe).\nGravid segment: 7–13 lateral uterine branches each side.\nCysticercus cellulosae: oval fluid-filled bladder with an invaginated scolex.",
        mot: "Taeniasis: eating raw / undercooked 'measly' pork with cysticerci.\nCysticercosis: ingestion of eggs (contaminated food, water, hands) or autoinfection (external hand-to-mouth, internal by reverse peristalsis).",
        dis: "Taeniasis (solium) & Cysticercosis (neurocysticercosis).",
        vec: "IH: pig (Sus scrofa domesticus); man = accidental IH (cysticercosis)."
      },
      sp: [
        { k: "scolex", n: "Scolex", d: "Globular scolex with 4 suckers and a rostellum ARMED with a double row of hooks." },
        { k: "mature", n: "Mature segment", d: "Mature proglottid with a TRILOBED ovary (accessory lobe)." },
        { k: "gravid", n: "Gravid segment", d: "Gravid proglottid with only 7–13 lateral uterine branches each side." },
        { k: "cyst", n: "Cysticercus cellulosae", d: "Oval fluid-filled bladder with an invaginated armed scolex." }
      ],
      clues: ["Rostellum armed with a double row of hooks", "Gravid segment: 7–13 uterine branches", "Trilobed ovary (accessory lobe)", "Eggs cause cysticercosis → epilepsy"]
    },
    hn: {
      n: "Hymenolepis nana", c: "Dwarf tapeworm",
      f: {
        inf: "Egg (direct life cycle — no IH needed); rarely cysticercoid in insects.",
        stg: "Egg → Onchosphere → Cysticercoid (inside intestinal villi) → Adult",
        path: "Harmful stage: Adult (heavy infection, especially children) + cysticercoids damaging the villi.\nAbdominal pain, diarrhoea, anorexia, weight loss, irritability & nervous symptoms; internal autoinfection → hyperinfection.",
        hab: "Adult: small intestine (ileum) of man & rodents.\nCysticercoid: within the villi of the same host.\nEgg: stool.",
        dx: "Diagnostic stage: Egg.\nMethod: stool examination (direct / concentration).",
        feat: "Adult: SMALLEST tapeworm of man (2–4 cm); scolex rhomboidal, 4 suckers, retractile rostellum with a SINGLE row of 20–30 hooks; segments broader than long; 3 testes per segment.\nEgg: oval ~45 µm, colourless, two membranes — inner membrane with two polar thickenings giving 4–8 POLAR FILAMENTS, hexacanth embryo.",
        mot: "Ingestion of eggs (faeco-oral, hand-to-mouth, contaminated food & water); autoinfection; rarely ingestion of infected insects.",
        dis: "Hymenolepiasis (nana) — dwarf tapeworm infection.",
        vec: "No IH needed (direct cycle). Optional IH: insects — Xenopsylla cheopis (rat flea), Tribolium spp. (flour beetles)."
      },
      sp: [
        { k: "adult", n: "Adult worm / scolex", d: "Tiny tapeworm; rhomboidal scolex with 4 suckers and a rostellum with a SINGLE row of hooks." },
        { k: "egg", n: "Egg", d: "Colourless oval egg, inner membrane with polar thickenings giving 4–8 POLAR FILAMENTS." }
      ],
      clues: ["Egg with polar filaments between the two membranes", "Smallest human tapeworm; direct life cycle (no IH)", "Cysticercoid develops inside the intestinal villi", "Autoinfection → hyperinfection in children"]
    },
    hd: {
      n: "Hymenolepis diminuta", c: "Rat tapeworm",
      f: {
        inf: "Cysticercoid — inside insects (flour beetles, fleas).",
        stg: "Egg → Onchosphere → Cysticercoid (in insect IH) → Adult",
        path: "Harmful stage: Adult — usually asymptomatic or mild GI symptoms (man is an accidental host).",
        hab: "Adult: small intestine of rats & mice (man accidental).\nEgg: stool.\nCysticercoid: body cavity of the insect IH.",
        dx: "Diagnostic stage: Egg.\nMethod: stool examination.",
        feat: "Adult 20–60 cm; scolex with 4 suckers + rudimentary rostellum WITHOUT hooks (unarmed); segments broader than long; 3 testes.\nEgg: larger (~70–85 µm), round, yellowish-brown, thick outer shell, inner membrane with polar thickenings but NO polar filaments.",
        mot: "Accidental ingestion of infected insects (in flour, cereals, dried foods).",
        dis: "Hymenolepiasis (diminuta).",
        vec: "IH: flour beetles (Tribolium confusum, Tenebrio molitor), rat flea (Xenopsylla cheopis)."
      },
      sp: [
        { k: "adult", n: "Adult worm / scolex", d: "Scolex with 4 suckers and an UNARMED (no hooks) rudimentary rostellum." },
        { k: "egg", n: "Egg", d: "Large round yellowish egg with polar thickenings but NO polar filaments." }
      ],
      clues: ["Egg WITHOUT polar filaments (vs H. nana)", "Unarmed rostellum", "Infection by eating flour beetles in cereals"]
    },
    dc: {
      n: "Dipylidium caninum", c: "Dog tapeworm (double-pored tapeworm)",
      f: {
        inf: "Cysticercoid — inside the flea (or dog louse).",
        stg: "Egg (in egg packets) → Onchosphere → Cysticercoid (in flea) → Adult",
        path: "Harmful stage: Adult — mild: abdominal discomfort, diarrhoea, anal pruritus from motile segments; mostly children.",
        hab: "Adult: small intestine of dogs & cats (man, especially children, accidental).\nEgg packets: in gravid segments passed with stool.\nCysticercoid: in the flea (larva → adult flea).",
        dx: "Diagnostic stage: Gravid segment / egg packets.\nMethod: gravid segments in stool (look like cucumber seeds / rice grains) — pressed to show EGG PACKETS (each with 8–15, up to 30 eggs).",
        feat: "Adult 15–70 cm; scolex rhomboid, 4 suckers, retractile rostellum with 3–4 rows of ROSE-THORN hooks.\nMature segment: TWO sets of genital organs, genital pores on BOTH sides (double-pored), segments longer than broad (cucumber-seed shape).\nEgg packet: capsule containing 8–15 eggs.",
        mot: "Accidental ingestion of infected fleas (children playing with dogs & cats).",
        dis: "Dipylidiasis.",
        vec: "IH: Ctenocephalides canis (dog flea), Ctenocephalides felis (cat flea), Trichodectes canis (dog louse).\nDH: dogs & cats."
      },
      sp: [
        { k: "scolex", n: "Scolex", d: "Rhomboid scolex, retractile rostellum with several rows of rose-thorn hooks." },
        { k: "mature", n: "Mature segment", d: "Cucumber-seed segment with TWO sets of genital organs and bilateral genital pores." },
        { k: "egg", n: "Egg packet", d: "Capsule (packet) containing 8–15 hexacanth eggs." }
      ],
      clues: ["Double-pored: two sets of genital organs per segment", "Egg packets (capsules) of 8–15 eggs", "IH = dog / cat flea (Ctenocephalides)", "Segments look like cucumber seeds"]
    },
    dl: {
      n: "Diphyllobothrium latum", c: "Fish (broad) tapeworm",
      f: {
        inf: "Plerocercoid (sparganum) larva — in freshwater fish.",
        stg: "Egg (operculated) → Coracidium (ciliated) → Procercoid (in copepod) → Plerocercoid (in fish) → Adult",
        path: "Harmful stage: Adult.\nCompetes for vitamin B12 → B12 deficiency → megaloblastic (pernicious-like) anaemia & neurological symptoms; mass of worms → intestinal obstruction; otherwise mild GI symptoms.",
        hab: "Adult: small intestine (ileum / jejunum) of man, dogs, cats & fish-eating mammals.\nEgg: stool → water.\nCoracidium: free in water.\nProcercoid: body cavity of the copepod (1st IH).\nPlerocercoid: muscles of freshwater fish (2nd IH).",
        dx: "Diagnostic stage: Egg (+ proglottids).\nMethod: stool examination (eggs in large numbers).",
        feat: "Adult 3–10 m — LARGEST tapeworm of man.\nScolex: spoon / almond-shaped with TWO slit-like grooves (BOTHRIA) — no suckers, no hooks.\nSegments broader than long; central coiled ROSETTE-shaped uterus with a uterine pore.\nEgg: ~65 × 45 µm, oval, yellowish-brown, OPERCULATED, small abopercular knob, unembryonated.",
        mot: "Eating raw / undercooked / smoked freshwater fish containing plerocercoids.",
        dis: "Diphyllobothriasis (fish tapeworm infection).",
        vec: "1st IH: copepods — Cyclops spp., Diaptomus spp.\n2nd IH: freshwater fish (e.g. pike Esox lucius, perch Perca fluviatilis)."
      },
      sp: [
        { k: "scolex", n: "Scolex", d: "Spoon / almond-shaped scolex with TWO slit-like bothria; no suckers, no hooks." },
        { k: "mature", n: "Mature / gravid segment", d: "Segment broader than long with a central ROSETTE-shaped coiled uterus." },
        { k: "egg", n: "Egg", d: "OPERCULATED tapeworm egg with a small abopercular knob, unembryonated." }
      ],
      clues: ["Scolex with two bothria (slit-like grooves)", "The only operculated egg among these cestodes", "Vitamin B12 deficiency → megaloblastic anaemia", "Rosette-shaped central uterus"]
    },
    eg: {
      n: "Echinococcus granulosus", c: "Hydatid worm (dog tapeworm)",
      f: {
        inf: "To man: EGG (from dog faeces).\nTo dog: protoscolices inside the hydatid cyst.",
        stg: "Egg → Onchosphere → Hydatid cyst (brood capsules & protoscolices) → Adult (in dog)",
        path: "Harmful stage: Hydatid cyst (larval stage) — a space-occupying lesion; pressure effects depend on the site: liver → hepatomegaly, obstructive jaundice; lung → cough, haemoptysis; brain → epilepsy; bone → erosion / fracture.\nRupture → anaphylactic shock & secondary echinococcosis.",
        hab: "Adult: small intestine of the dog (DH; also wolves, jackals).\nEgg: dog faeces.\nHydatid cyst: in IH (sheep, cattle, man) — liver (~60–70%), lungs (~20–25%), others (kidney, brain, bone, spleen).",
        dx: "Diagnostic stage (in man): Hydatid cyst.\nMethods: imaging — ultrasound, CT, MRI, X-ray; serology (ELISA, IHA); Casoni test (old); hydatid sand (protoscolices, hooklets) in surgically removed cyst fluid. Diagnostic aspiration is avoided (anaphylaxis / spread). NO eggs in human stool.",
        feat: "Adult: very small (3–6 mm); scolex with 4 suckers + rostellum with TWO rows of hooks; neck + only THREE segments (immature, mature, gravid — gravid is the longest).\nHydatid cyst wall: outer pericyst (host fibrous layer) + laminated layer (ectocyst) + inner germinal layer (endocyst) producing brood capsules & protoscolices; fluid with hydatid sand; daughter cysts.",
        mot: "Man: ingestion of eggs — close contact with dogs, contaminated hands, vegetables, water.\nDog: eating infected offal (viscera) of sheep / cattle containing hydatid cysts.",
        dis: "Hydatid disease (cystic echinococcosis, hydatidosis) — endemic in Iraq.",
        vec: "DH: dog (Canis familiaris).\nIH: sheep (Ovis aries), cattle, goats, camels; man = accidental IH (dead end)."
      },
      sp: [
        { k: "adult", n: "Adult worm", d: "Tiny tapeworm (3–6 mm) with an armed scolex and only THREE segments." },
        { k: "cyst", n: "Hydatid cyst (section)", d: "Cyst wall: laminated layer + germinal layer with brood capsules & protoscolices." },
        { k: "sand", n: "Protoscolices / hydatid sand", d: "Invaginated protoscolices with hooklets from cyst fluid." }
      ],
      clues: ["Adult has only three segments", "Man is infected by eggs from DOG faeces", "Cyst: laminated + germinal layers, brood capsules & protoscolices", "Liver is the commonest site of the cyst"]
    }
  }
};
