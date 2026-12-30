// 🌐 «ترجملي» — تعليمات الترجمة + الفحص (حسن 23/12: «زر للترجمة مع الحفاظ على المصطلحات الانجليزية»)
// ملف بلا ولا import: نفسه يشتغل بالتلفون (trl.js) وبالتجهيز الليلي (aiprep.py ← trtool.mjs) — القاعدة بمكان واحد.
//  • segs: النص (بطاقة، قسم، سؤال، جدول) ← أسطر مرقّمة. السطر اللي كله مصطلحات ما يترجم (يبقى مثل ما هو).
//  • المصطلح الأكيد ينحاط بـ *…* بالطلب حتى ينّسخ مثل ما هو (م16).
//  • check: كل سطر لحاله — ولا كلمة إنگليزية مو بالسطر، ولا مصطلح أكيد ضايع أو متبدّل، ولا رقم زايد أو ناقص،
//    ولا نفي أو تقييد (usually، only، except…) أو اتجاه (↑/↓، inhibit/stimulate) ضايع. اللي ما يعبر يطلع بنصه الإنگليزي، مو بترجمته.
export const TV = 5;   // نسخة القواعد (تغيير بالتعليمات أو التقطيع = رقم أعلى) · 5 = الفصحى البسيطة (حسن 30/12 — مهارة DECODE: المصطلح إنگليزي ويمه معناه العربي أول مرة، وبلا لهجة) · 4 = «عربي نظيف» (حسن 27/12 اختار: المصطلح الطبي بس إنگليزي والكلام العادي كله عربي، والعنوان عربي وجنبه الإنگليزي بين قوسين) · 3 = المصطلحات إنگليزية بس الكلام العادي بقى نصه إنگليزي

export const TSYS = `You are «🌐 ترجملي» inside MUCOM 50, the study platform of 3rd-year medical students at Mustansiriyah College of Medicine, Baghdad.
The students' handouts and exams are in English. A student opens the translation to understand the English sentence itself. Translate each numbered line into simple, clear Modern Standard Arabic (فصحى بسيطة): real medical and scientific terms stay in English, and every ordinary word becomes Arabic. Translate by the medical context, not word for word. This is a translation, not an explanation: same meaning, same amount of information, nothing added, nothing left out.

RULES
1. TERM FIDELITY. Text between *stars* is a term: copy it exactly in English (without the stars), never translate it, never shorten it, never swap it for a synonym or a «similar» word. Never turn a term into an Arabic word (no Arabization): drug names and classes, diseases, symptoms and signs, organisms, cells, enzymes, receptors, mediators, hormones, ions and elements, tests, stains, pharmacology concepts (absorption, clearance, half-life, potency…), abbreviations, units and symbols stay exactly as written. Never write an English word that is not in that line or in its card title.
2. CLEAN ARABIC. Every word that is NOT such a term must be Arabic — verbs, connectors, adjectives and everyday nouns, including plain body and daily words: blood flow = جريان الدم · intestine = الأمعاء · stomach = المعدة · surface area = المساحة · contact time = وقت التماس · food = الأكل · severe = شديد · much more = أكثر بكثير · greater = أكبر · medium = الوسط. Do not leave ordinary English words inside the Arabic sentence, and do not write الـ before an English term.
   A heading at the start of a line («Blood flow:», «Contact time:») is written in Arabic with the English heading in parentheses: جريان الدم (Blood flow): … — but if the heading is itself a term (a drug, a disease, an abbreviation), keep it in English only: Aspirin: …
3. Qualifiers keep their exact strength: usually = عادةً · often = غالباً · most = أغلب · some = بعض · sometimes = أحياناً · may/can = قد / يمكن · rarely = نادراً · always = دائماً · only = فقط · except = إلا / باستثناء · mainly = بشكل رئيسي · not/no = لا / ليس / لم / غير · never = لا … أبداً · without = بدون · at least = على الأقل · more than = أكثر من · less than = أقل من · before = قبل · after = بعد · first = أول.
4. The direction never flips: increase = يزيد · decrease/reduce = يقلل · inhibit = يثبّط · block = يحجب · prevent = يمنع · stimulate = يحفّز · activate = ينشّط. Arrows (→ ↑ ↓) stay as they are.
5. Every number, dose, range and percentage stays exactly the same, in digits 0-9.
6. ARABIC MEANING OF A TERM. The first time a term appears in an item, if it has a standard Arabic medical name and you are certain of its exact meaning in this sentence, write the Arabic name with the English term in parentheses right after it: طنين الأذن (Tinnitus) · الصفائح الدموية (platelets) · الامتصاص (absorption). Later in the same item the English term alone is enough. Never for drug names, organisms, abbreviations or units — those stay in English only. Never the Arabic name alone, and never an invented Arabization. Fixed Arabic names (always the same): Leukocytes = خلايا الدم البيضاء · Injury = إصابة · Permeability = نفاذية · Inflammation = التهاب · Potency = القوة الدوائية · Efficacy = الفعالية القصوى · Half-life = عمر النصف · Steady state = الحالة المستقرة · Agonist = ناهض · Antagonist = مضاد · Competitive = تنافسي · Bioavailability = التوافر الحيوي.
7. Simple, clear Modern Standard Arabic — short sentences, correct grammar, not literary, no jokes, no examples, no advice, and no dialect word at all (never: يصير، شلون، اللي، لمن، هسة، ويا، اكو، ماكو، مو، بس، هواية، عنده/عدها). «by» = بواسطة / عن طريق. reversible = عكوس, irreversible = غير عكوس (never انعكاسي). Re-read each line: one wrong letter can change a verb (ينقل ≠ ينقلب).

INPUT: each item starts with «### ITEM <id>», then its context and title, then numbered lines. Words in [brackets] at the start of a line are its heading, for context only: do not write them.
OUTPUT: JSON only: {"<id>": {"<line number>": "<translation of that line>", ...}, ...} with every item and every numbered line, nothing else.

EXAMPLE
### ITEM a
Context: Pharmacology · NSAIDs
Title: Aspirin
1. [MoA] *Irreversibly* inhibits *COX-1* in *platelets*
2. [MoA] The effect usually lasts for the lifetime of the *platelet* (7–10 days)
3. [Side effects] *Tinnitus*; may cause *bronchospasm* in patients with *asthma*
4. [Notes] Not given to children with viral infections, except in special cases
5. [Factors] 2. Blood flow: the intestines receive much more blood flow than the stomach → *absorption* from the intestine is greater
{"a": {"1": "يثبّط COX-1 في الصفائح الدموية (platelets) تثبيطاً غير عكوس (irreversibly)", "2": "يستمر التأثير عادةً طوال عمر الصفيحة الدموية (platelet) (7–10 أيام)", "3": "طنين الأذن (Tinnitus)؛ وقد يسبب تشنّج القصبات (bronchospasm) لدى مرضى الربو (asthma)", "4": "لا يُعطى للأطفال المصابين بعدوى فيروسية، إلا في حالات خاصة", "5": "2. جريان الدم (Blood flow): تتلقى الأمعاء دماً أكثر بكثير من المعدة → لذلك يكون الامتصاص (absorption) من الأمعاء أكبر"}}`;

// المراجعة (بالليل): المسودة + ملاحظات الفحص ← النسخة النهائية
export const RSYS = `${TSYS}

REVIEW MODE: each item now has its numbered source lines, and under each line the DRAFT translation; some lines also have a «CHECK» note from an automatic program (a missing number, a word that is not in the line, a lost term or qualifier). For every line:
(1) fix what the CHECK note says;
(2) compare the draft with the source yourself: same facts, same direction (increase/decrease, inhibit/stimulate, before/after), same negation, same qualifiers, the right thing acts on the right thing; nothing added, nothing dropped;
(3) terms in English exactly as written (the first time with their Arabic name before them where rule 6 allows), everything else in simple clear Modern Standard Arabic with no dialect words.
Return the final translation of EVERY numbered line (unchanged if it is already right), in the same JSON shape.`;

// التدقيق الأخير (aiprep.py): النموذج الأقوى يقرا الأصل والترجمة ويرجّع الأسطر الغلط بس — طلب واحد لعشرات البطاقات
export const ASYS = `${TSYS}

AUDIT MODE: each item has its numbered source lines, and under each line the TRANSLATION that students will read before their exam. Most lines are right. Find only the lines that would mislead a student: changed or reversed meaning, a wrong verb or a typo that makes another word (ينقلب instead of ينقل), wrong direction, negation, qualifier or number, the wrong thing acting on the wrong thing, a wrong Arabic meaning for a term, something added or missing, or Arabic that cannot be understood. Do not report style or taste.
OUTPUT for this mode: JSON only, with the wrong lines only: {"<id>": {"<line number>": "<corrected translation, following all RULES>"}}. If everything is right return {}.`;

/* ---------- الكلمات العادية (تنترجم) — الباقي يعتبر مصطلح ---------- */
const WEAK = new Set("of the and or in with a an to by on for as at from".split(" "));   // حروف: «Carcinoma of the breast» اسم، ما ينترجم
const ORD = new Set(`the a an and or but nor so if then than that this these those there here it its they them their he she his her we our you your who whom whose which what when where why how as at by for from in into of off on onto over out per to toward towards up down upon via with within without during after before between among amongst against about above below under beneath until till while since because due although though however therefore thus hence also too very more most less least much many few several some any all each every both either neither other another same such only just even still yet already again once twice not no never none cannot can could may might must shall should will would do does did done be is are was were been being am have has had besides instead rather else whether despite unless throughout near far away around behind beside along across through
act action cause lead led result produce increase decrease reduce raise lower inhibit block stimulate activate induce prevent relieve treat treatment use used useful give gave given take took taken administer administration need require avoid occur develop development form make made remain become became show shown see saw seen appear contain include consist bind bound binding enter cross pass reach keep kept hold held stop start begin began begun end follow depend determine affect effect effective effectively ineffective work help allow enhance promote suppress replace remove maintain continue last lasting change compare consider associate association relate relation relationship know known unknown call name find found locate situate surround arrange fill attach separate divide combine combination add addition mix measure calculate estimate indicate indication suggest mean meaning define describe explain understand learn study read write ask answer choose choice select prefer like want try test check confirm detect identify recognize recognise recognition notice observe examine examination look feel hear touch move movement run walk stand sit lie lay fall fell fallen rise rose risen drop grow grown growth live die dead death kill save lose lost loss gain get got go went gone come came bring brought put set let leave left turn return open close shut push pull carry send receive offer provide supply demand store storage release releasing secrete spread extend expand shrink break broke broken cut damage injure harm protect protection destroy destruction repair heal improve improvement worsen aggravate exacerbate precipitate trigger initiate terminate delay prolong shorten accelerate slow speed counteract oppose antagonise mimic resemble differ difference distinguish represent account accumulate accumulation deposit undergo underwent convert conversion transform transport transfer absorb eliminate elimination break inactivate reverse restore return relax contract contraction relaxation dilate constrict narrow widen block obstruct obstruction interfere interact interaction compete displace saturate monitor adjust adjustment titrate withdraw withdrew withdrawn discontinue interrupt repeat follow expose exposure involve involvement predispose contribute participate play cover line coat wrap join connect connection link tend seem belong range vary variation exceed equal match reflect result arise arose originate derive obtain manufacture prepare preparation dissolve inject injection swallow inhale apply application control manage management handle care caution careful attention warn warning advise recommend
high higher highest low lowest large big great good better best bad worse worst new old young early earlier late later first second third fourth fifth next previous recent rapid quick fast strong weak severe mild moderate heavy light important common uncommon usual often frequent sometimes rare always main major minor most chief especial particular general typical initial final eventual direct indirect complete incomplete partial part full empty poor well wide easy difficult hard slight marked significant approximate near almost alone together different similar single double triple half multiple various certain specific nonspecific special normal abnormal possible impossible probable likely unlikely able unable available present absent presence absence free deep upper lower inner outer middle left right safe safety unsafe dangerous danger serious long short dry wet soft firm rough smooth red blue yellow brown white black pale dark gray grey green pink purple round oval flat thick thin irregular regular sharp dull hot cold warm cool clean dirty clear cloudy whole entire total average additional extra excess excessive excessively sufficient insufficient adequate inadequate appropriate proper suitable necessary essential desirable undesirable undesired unwanted harmful harmless beneficial favourable favorable adverse simple complex mixed similar identical relative relatively respective responsible sensitive insensitive resistant active inactive intact exact constant variable continuous intermittent temporary permanent daily weekly monthly nightly immediate sudden gradual old elderly female male pregnant
patient person people man men woman women child children adult infant newborn baby babies mother father family age aged year month week day hour minute second time night morning evening bedtime number amount quantity level rate degree part portion piece type kind group class classes category member example case way method manner step stage period duration onset interval site place position location area region side line layer size shape colour color appearance body head face eye ear mouth nose neck throat skin hair nail hand foot feet arm leg back chest abdomen heart blood water air food meal drink milk salt sugar fat sleep pain weight height life living dose dosage drug medicine medication tablet capsule solution cream route oral orally mouth choice reason risk problem role function structure surface wall centre center tissue cell organ muscle nerve bone vessel liver kidney lung brain stomach intestine bowel bladder system disease disorder condition state status symptom sign attack episode pressure flow output concentration content source origin test result finding picture feature property properties characteristic note question table figure page lecture handout term word definition mechanism process pathway cycle product production formation response reaction activity ability capacity power force energy strength factor agent substance compound material molecule element unit pair series list order set course history exam examination diagnosis therapy hospital doctor physician surgeon surgery surgical operation emergency care use usage advantage disadvantage benefit limitation problem complication outcome prognosis sex gender race smoker smoking user population country world home school work rest exercise stress activity environment summer winter opposite contrary addition contrast comparison basis base top bottom edge border margin end beginning rest remainder majority minority proportion percent percentage ratio total sum
therapeutic clinical clinically medical medically chemical chemically physical physically natural naturally human animal foreign local locally daily viral bacterial infection infected inflamed inflammatory
mask hide hidden except exception shift maximum maximal minimum minimal optimum optimal alter alternative modify modification regulate regulation adapt adaptation respond overcome escape exit trap leak pool reserve supplement correct correction error failure fail success succeed successful attempt trial mechanical access accompany according achieve acquire adjacent advance agree aim apparent approach approve aspect assess assessment assist assume attract balance behave behavior behaviour believe bulk capable century chance characterize characterise circumstance claim classify classification coarse collect collection column commence complicate comprise concept concern conclude conclusion conduct confine conflict consequence consequent conserve constitute consume consumption contact context convenient cooperate core correlate correlation correspond create crucial current data date deal decide decision decline defect deficient deficiency deliver delivery dense density depth design desire detail diameter diet dietary dilute dilution diminish discover discovery discuss display dispose distant distinct distribute disturb disturbance dominant dominate doubt draw drawn drive driven dynamic ease effort electric electrical embed emerge emotion emotional emphasis encounter encourage enlarge enlargement ensure equation equivalent establish evaluate evaluation event evidence evident evolve exclude exclusive exert exist existence expect experience experiment experimental explore express expression extensive extent external extract extreme facilitate fact favour favor feed fed filter finger fit fix float fluid focus forget former forward fraction fragment frequency fresh fuse fusion future gap gather grade grape graph gross guide guideline habit happen hazard heat highlight hollow ideal idea illustrate image imitate impact impair impairment imply impose inability incidence inclusion incorporate independent individual industrial inert influence inform information inherit input insert insertion inside outside insoluble inspect instance instant instruct integrate integrity intense intensity intend intent interest internal interpret intervene intervention introduce introduction invade investigate investigation isolate issue item judge key lack latter law lean length limit liquid list listen little load logic loose lot mark marker mass mature meet met merge mixture mode model moist moment motion multiply nature neglect neutral nervous network notable nutrient nutrition object objective occasion occasional occupy occupation odd omit operate operation opportunity option optional ordinary outline outweigh overall overlap overload owing pack parallel parameter partner passage passive past path pattern peak peculiar penetrate penetration perform performance permit persist persistent phenomenon physiological pick plan plenty plug point pole popular pose postpone practice practical precede precise predict predominant preference premature prescribe prescription preserve preservation presume prevail prevalence price principal principle prior procedure proceed profile progress progression progressive prominent promise prone proof prove proven provoke public pure purpose quality radius random react readily ready real realize recall record recover recovery recur recurrence recurrent refer reference refill refuse regard regardless reinforce rely remember remind render renew replacement report requirement research reside resist resolve resolution resort resource respect restrict restriction retain reveal review rich ring roll room root rotate routine row rub rule rupture sample satisfy scale scar scatter schedule science scientific scope score search section secure select selection self sense sensation separation sequence serve service session settle severity share shell shorten sight signal significance silent simultaneous sink situation skill slide slip smell social solid soluble solve sound space span spare speak speech split spontaneous spot stable stability standard starve starvation stay steady stick sticky stiff stimulus stimuli straight strain strategy stream stretch strict strike string strip subdivide subject subjective subsequent substitute substitution subtle subtype suffer suit superior inferior support supportive suppose survive survival susceptible suspect suspend sustain sustained switch swell technique temperature tendency terminal textbook theory thread threat tight tip tiny tired title tolerate tool topic trace track train trait transient transition transmit transmission travel trouble true trunk tube turnover twin ultimate underlie underlying uniform union unique unite universal unpleasant unstable urge urgent utilize utilise utilization valid valuable value vast vehicle verify version vertical horizontal vigorous visible vision visual vital voice volume voluntary involuntary vulnerable wait wake wash waste watch wave weakness wear whereas wise withstand wound yield zone predisposing causative pathological histological microscopic macroscopic gross grossly well-known so-called follow-up long-term short-term abrupt unchanged magnitude proportional remainder thereby whereby initially overcame engulf approximately nonspecific ideally strictly per unit elapse reuse adolescence adulthood abnormality hereditary charged uncharged engineer engineered derivative thought nightmare mood excitement diverse potential abuse lethal cup coffee tea irritability restlessness wakefulness appetite itch itching insect sting sneeze sneezing imbalance reward dental numb numbness compliance alcohol alcoholic obesity obese intake goal taper conscious consciousness command responsive pupil pinpoint bird mammal patch gum lozenge hay suicidal vivid anxious breast synthetic visual auditory space spaced apart injury injured shock cessation stop quit arousal alert alertness concentrate monitoring dependent independent sedate nearby neighboring neighbouring resistant persistent restrict restricted available unavailable replace supplement substitute equal unequal half quarter ion body-weight lifestyle family stressful ethnicity poor excessive`.split(/\s+/));
const LY = /ly$/;
const base = (w) => {   // increases/increased/increasing ← increase
  const L = [w];
  if (/ies$|ied$/.test(w)) L.push(w.slice(0, -3) + "y");
  if (/s$/.test(w)) L.push(w.slice(0, -1)); if (/es$/.test(w)) L.push(w.slice(0, -2));
  if (/ed$/.test(w)) { L.push(w.slice(0, -1), w.slice(0, -2)); if (/(.)\1ed$/.test(w)) L.push(w.slice(0, -3)); }
  if (/ing$/.test(w)) { L.push(w.slice(0, -3), w.slice(0, -3) + "e"); if (/(.)\1ing$/.test(w)) L.push(w.slice(0, -4)); }
  if (/er$|est$/.test(w)) { const b = w.replace(/(?:er|est)$/, ""); L.push(b, b + "e", b.replace(/i$/, "y"), b.replace(/(.)\1$/, "$1")); }
  return L;
};
const isOrd = (w) => LY.test(w) || base(w).some((x) => ORD.has(x));   // المصطلح ينفحص قبله (irreversibly)

/* ---------- المصطلح الأكيد (لازم يبقى إنگليزي) ---------- */
const KEEP = new Set(`alpha beta gamma delta kappa respiratory kinetics acute chronic subacute receptor agonist antagonist enzyme platelet potency efficacy affinity clearance bioavailability tolerance dependence withdrawal tachyphylaxis absorption distribution metabolism metabolite excretion prodrug substrate inducer inhibitor blocker selective selectivity nonselective reversible irreversible competitive noncompetitive depression sedation sedative hypnotic analgesia analgesic anesthesia anaesthesia anesthetic anaesthetic seizure convulsion angina arrhythmia edema oedema stroke gout ulcer asthma nausea vomiting diarrhea diarrhoea constipation headache dizziness drowsiness flushing rash tremor palpitation insomnia sweating cough fever urticaria pruritus tinnitus ataxia nystagmus syncope fatigue jaundice cyanosis hematuria proteinuria toxicity toxin poisoning overdose antidote teratogenic teratogen carcinogenic allergy allergic hypersensitivity anaphylaxis prophylaxis prophylactic diuretic diuresis laxative antacid antiemetic antibiotic antiviral antifungal antiseptic bactericidal bacteriostatic resistance spectrum vaccine steroid opioid opiate narcotic cannabis nicotine caffeine lithium iron calcium sodium potassium magnesium zinc digoxin insulin glucose glucagon thyroid cortisol aldosterone estrogen oestrogen progesterone testosterone vitamin protein albumin globulin plasma serum lipid peptide histamine serotonin dopamine acetylcholine adrenaline noradrenaline epinephrine norepinephrine catecholamine cholinergic adrenergic sympathetic parasympathetic muscarinic nicotinic ganglion synapse synaptic presynaptic postsynaptic neuron neurone axon
bacteria bacterium virus fungus fungi parasite spore gram antibody antigen complement cytokine chemokine mediator macrophage neutrophil lymphocyte monocyte eosinophil basophil fibroblast endothelium endothelial epithelium epithelial mesothelial stroma stromal parenchyma nucleus nuclei nucleolus nucleoli cytoplasm chromatin mitosis mitotic membrane organelle mitochondria mitochondrion lysosome ribosome necrosis necrotic apoptosis apoptotic inflammation granuloma granulomatous fibrosis fibrous calcification hyaline amyloid keratin mucin gland glandular duct lumen capsule villi villus crypt papilla papillary cyst cystic polyp nodule nodular abscess pus thrombus thrombi embolus emboli infarct ischemia ischemic ischaemia hemorrhage haemorrhage congestion hyperemia atrophy hypertrophy hyperplasia metaplasia dysplasia anaplasia neoplasm neoplastic tumor tumour malignant malignancy benign metastasis metastases metastatic carcinoma sarcoma lymphoma leukemia leukaemia melanoma adenoma teratoma anemia anaemia hemolysis haemolysis hemolytic megaloblastic aplastic sickle spherocyte reticulocyte erythrocyte leukocyte thrombocyte megakaryocyte blast bilirubin ferritin hemoglobin haemoglobin hematocrit coagulation anticoagulant fibrin fibrinogen thrombin prothrombin aggregation thrombolytic fibrinolytic
hypertension hypotension tachycardia bradycardia cardiac renal hepatic pulmonary cerebral gastric intestinal vascular systemic topical intravenous intramuscular subcutaneous sublingual rectal transdermal inhalation parenteral enteral osmotic loop thiazide nitrate digitalis pacemaker conduction contractility preload afterload vasodilation vasodilatation vasoconstriction vasodilator vasoconstrictor bronchodilator bronchodilation bronchoconstriction bronchospasm mydriasis miosis cycloplegia glaucoma cataract accommodation peristalsis motility sphincter reflux emesis reflex rebound tolerance addiction euphoria psychosis mania manic anxiety panic depression epilepsy epileptic parkinsonism dementia migraine myasthenia extrapyramidal dyskinesia akathisia dystonia orthostatic postural agranulocytosis neutropenia thrombocytopenia aplasia lupus myopathy neuropathy nephrotoxicity hepatotoxicity ototoxicity cardiotoxicity neurotoxicity cardiotoxic nephrotoxic hepatotoxic ototoxic pharmacokinetics pharmacodynamics pharmacokinetic pharmacodynamic ionized unionized ionised lipophilic hydrophilic volatile barrier diffusion filtration reabsorption secretion conjugation glucuronidation acetylation oxidation reduction hydrolysis synthesis degradation uptake reuptake vesicle channel pump transporter messenger kinase cyclic adenylyl phospholipase prostaglandin thromboxane prostacyclin leukotriene bradykinin angiotensin renin cyclooxygenase lipoxygenase`.split(/\s+/));
const SUF = /(?:itis|emia|aemia|osis|oses|pathy|pathies|ectomy|ostomy|otomy|olol|alol|pril|sartan|statin|azole|cillin|mycin|micin|cycline|floxacin|dipine|zosin|triptan|prazole|tidine|caine|zepam|azolam|barbital|oxetine|triptyline|azine|apine|idone|phylline|terol|tropium|stigmine|curium|curonium|parin|xaban|gatran|grel|setron|mab|tinib|vir|vudine|amide|amine|amines|idine|osine|orphine|ase|ases|lase|gen|gens|genic|ergic|(?:^[nsx]|^|[^nsx]|[^e]x|[^i]n|[^o]s)tensive|cardia|cardial|rrhea|rrhoea|uria|algia|plegia|paresis|opia|trophy|trophic|plasia|plastic|oma|omas|omata|lysis|lytic|stasis|philia|philic|phobia|phobic|phage|phages|pnea|pnoea|kinesia|tonia|tonic|thermia|cyte|cytes|cytic|cytosis|blast|blasts|plasm|coccus|cocci|bacter|bacillus|bacilli|toxin|toxins|toxic|receptor|receptors|steroid|steroids|glycoside|glycosides|thyroid|glycemia|natremia|kalemia|calcemia|volemia|oxia|oxic|pressor|motor|colinergic|neural|neuronal|cerebral|vascular|cutaneous|thecal|dermal|ocular|cortical|spinal|cranial|tropine|butamol|pamil|semide|lactone|nitol|farin|farins|spirin|spirins|zenil|toin|proate|ximide|dopa|loxone|trexone|purinol|thane|flurane|oxime|taxime|profen|fenac|xicam|coxib|coxibs|fibrate|fibrates|formin|gliptin|glitazone|nisone|solone|metasone|sterone|sterol|terone|mustine|platin|rubicin|taxel|quine|dronate|lukast|cromil|phrine|drine|dafil|xidil|racil|vir|virs|trexate|ulfate|ulphate|osphate|osphates|citrate|nitrates?|arbonate|gluconate|acetate|tartrate|lactate|folate|barbiturates?|.{4}ine|.{4}ines|.{5}ol|.{5}in|.{5}ins|.{5}ide|.{5}ides)$/i;
const NOSUF = new Set("base bases case cases phase phases increase increases decrease decreases release releases disease diseases purchase please lease erase chase vase ease phrase aroma coma diploma motor machine discipline baseline underline engine genuine marine magazine imagine uterine protocol symbol patrol captain curtain mountain fountain bargain restrain constrain complain pertain ascertain terrain bulletin alongside override worldwide coincide subside nationwide landline crystalline alkaline discipline headline deadline pipeline examine determine combine define telephone everyone someone".split(" "));
const STOPCAP = new Set("NOT ONLY ALL THE AND OR BUT IF VERY MOST ALWAYS NEVER EXCEPT WITH WITHOUT FIRST BEFORE AFTER BOTH MORE LESS HIGH LOW DRUG DRUGS OF CHOICE IN IS ARE CAN MAY DO DOES USE USED USES FOR TO BY ON AT FROM AS IT ITS THIS THAT NO SOME ANY EACH SAME OTHER MAIN IMPORTANT NOTE NB".split(" "));
const PHR = /\b(?:heart failure|heart block|heart rate|blood pressure|half[- ]li(?:fe|ves)|first[- ]pass|first[- ]order|zero[- ]order|steady[- ]state|loading dose|maintenance dose|therapeutic (?:index|window|range)|volume of distribution|smooth muscle|skeletal muscle|cardiac muscle|cell wall|cell membrane|cell cycle|action potential|cardiac output|stroke volume|peripheral resistance|active transport|passive diffusion|(?:partial|full|inverse) agonists?|blood[- ]brain barrier|placental barrier|basement membranes?|dry mouth|blurred vision|urinary retention|second messenger|spare receptors?|side chain|giant cells?|foam cells?|plasma cells?|mast cells?|stem cells?|spindle cells?|signet ring|cell death)\b/gi;

const L1 = "A-Za-z\\u00B5\\u0370-\\u03FF";
const ATOM = new RegExp(`[${L1}0-9]+`, "g"), HY = "'’\\u2010-\\u2013-", WORD = new RegExp(`(?:[0-9]+[${HY}])*[${L1}0-9]*[${L1}][${L1}0-9]*(?:[${HY}][${L1}0-9]+)*`, "g"), PARTS = new RegExp(`[${HY}]`);
const AR = /[\u0600-\u06FF]/, LETTERS = /[A-Za-z\u00B5\u0370-\u03FF\u0600-\u06FF]/g;
const nf = (s) => String(s == null ? "" : s).normalize("NFKC").replace(/[\u064B-\u0652\u0640\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, "").replace(/[\u0660-\u0669]/g, (d) => d.charCodeAt(0) - 0x660).replace(/[\u06F0-\u06F9]/g, (d) => d.charCodeAt(0) - 0x6F0);
const sing = (w) => (w.length > 4 && /ies$/.test(w) ? w.slice(0, -3) + "y" : w.length > 4 && /(?:sses|shes|ches|xes)$/.test(w) ? w.slice(0, -2) : w.length > 3 && /[^su]s$/.test(w) && !/(?:is|os)$/.test(w) ? w.slice(0, -1) : w);
const caps = (w) => (/[A-Z].*[A-Z]/.test(w) || (/\d/.test(w) && /[A-Za-z\u0370-\u03FF]/.test(w))) && !STOPCAP.has(w) && !/^\d+(?:st|nd|rd|th)$/i.test(w) && !/^\d+(?:[.,]\d+)?[-–]?fold$/i.test(w);   // 1000-fold = «1000 مرة» (الرقم ينفحص لحاله)
const adj = (x) => (/ly$/.test(x) ? [x.replace(/ibly$/, "ible").replace(/ably$/, "able").replace(/ically$/, "ic").replace(/ly$/, ""), x.replace(/ally$/, "al")] : []);   // irreversibly ← irreversible
function isTerm(w) {   // كلمة وحدة (ممكن بيها شخطة): beta-blocker، COX-1، hypertension
  if (caps(w)) return true;
  return w.toLowerCase().split(PARTS).some((x) => { if (x.length < 3) return false; const s = sing(x); return KEEP.has(x) || KEEP.has(s) || adj(x).some((y) => KEEP.has(y)) || (x.length > 4 && (SUF.test(x) || SUF.test(s)) && !NOSUF.has(x) && !NOSUF.has(s) && !isOrd(x)); });
}
// المصطلحات الأكيدة بالسطر بمواقعها (الملتصقة تندمج: angiotensin-converting enzyme inhibitors)
function spans(v) {
  const S = [];
  for (const m of v.matchAll(WORD)) if (isTerm(m[0])) S.push([m.index, m.index + m[0].length]);
  for (const m of v.matchAll(PHR)) S.push([m.index, m.index + m[0].length]);
  for (const m of v.matchAll(/\b[A-Z]\. ?[a-z]{4,}\b|\b(?:Na|K|Ca|Cl|Mg|H|Li|Fe|Zn|HCO3|NH4)(?:[²³2-3]?[+⁺⁻]|-(?=[\s,;)/.]|$))/g)) S.push([m.index, m.index + m[0].length]);   // E. coli · Na+
  S.sort((a, b) => a[0] - b[0]);
  const O = [];
  for (const [a, b] of S) { const p = O[O.length - 1]; if (p && (a <= p[1] || /^[\s/-]+$/.test(v.slice(p[1], a)))) p[1] = Math.max(p[1], b); else O.push([a, b]); }
  O.forEach((x) => { const m = v.slice(x[1]).match(/^(?:[²³]?[+⁺⁻]+|-(?=[\s,;)/.]|$))(?![A-Za-z0-9])/); if (m) x[1] += m[0].length; });   // Ca2+
  return O;
}
// المطلوب بالترجمة: من كل مصطلح الكلمات المو عادية (agonist-binding ← agonist)، والعبارات المعروفة كاملة (first-pass، half-life…)
function musts(v) {
  const O = [];
  for (const m of v.matchAll(PHR)) O.push({ t: m[0], q: seq(m[0]).map((x) => x.a), all: true });
  for (const m of v.matchAll(WORD)) if (isTerm(m[0])) { const q = seq(m[0]).map((x) => x.a), k = q.filter((x) => !(isOrd(x) && !isTerm(x))); O.push({ t: m[0], q: k.length ? k : q }); }
  return O;
}
export function mark(v) { let o = "", i = 0; for (const [a, b] of spans(v)) { o += v.slice(i, a) + "*" + v.slice(a, b) + "*"; i = b; } return o + v.slice(i); }

/* ---------- التقطيع ---------- */
const clip = (s) => String(s == null ? "" : s).replace(/[ \t\u00A0]+/g, " ").trim();
const VERB = /\b(?:is|are|was|were|be|has|have|had|can|may|include[sd]?|including|cause[sd]?|lead[s]?|which|that|following)\b/i;
const EN = (v) => (v.match(/[A-Za-z]/g) || []).length, share = (v) => { const L = v.match(LETTERS) || []; return L.length ? L.filter((c) => AR.test(c)).length / L.length : 0; };
const words = (v) => (v.toLowerCase().match(WORD) || []).filter((w) => /[a-z]/.test(w));
const inT = (v) => new Set(spans(v).flatMap(([a, b]) => words(v.slice(a, b))));   // كلمات داخل المصطلحات
const hard = (v) => { const S = inT(v); return words(v).filter((w) => isOrd(w) && !WEAK.has(w) && !S.has(w)); };   // كلمات عادية تنترجم
const needs = (v) => EN(v) >= 3 && share(v) <= 0.25 && (hard(v).length > 0 || words(v).length > 8);
function split(v) {   // «; » و • برّا الأقواس
  const O = []; let d = 0, a = 0;
  for (let i = 0; i < v.length; i++) {
    const c = v[i]; if ("([{".includes(c)) d++; else if (")]}".includes(c)) d = Math.max(0, d - 1);
    else if (!d && ((c === ";" && /\s/.test(v[i + 1] || " ")) || c === "•" || (c === "…" && /\s/.test(v[i - 1] || "") && /\s/.test(v[i + 1] || "")))) { O.push(v.slice(a, i)); a = i + 1; }
  }
  O.push(v.slice(a)); return O.map(clip).filter(Boolean);
}
const ABB = /(?:\b(?:e\.g|i\.e|etc|vs|dr|fig|no|approx|ca|cf|al|spp?|sp|st)|(?:^|[\s(])[A-Z])\.$/i;
function sents(v) {
  if (v.length <= 150) return [v];
  const O = []; let a = 0;
  for (const m of v.matchAll(/[.!?](?=\s+["“(]?[A-Z0-9])/g)) { const e = m.index + 1; if (ABB.test(v.slice(Math.max(0, e - 8), e)) || e - a < 25) continue; O.push(v.slice(a, e)); a = e; }
  O.push(v.slice(a)); return O.map(clip).filter(Boolean);
}
function lab(ln) {
  let m = ln.match(/^([A-Ha-h1-9]\))\s*(.+)$/s); if (m) return [m[1], m[2]];
  m = ln.match(/^([^:]{1,46}?):\s+(.+)$/s); if (m && !/[.!?;]\s/.test(m[1]) && ((w) => w === 1 || (w <= 6 && !VERB.test(m[1])))(m[1].split(/\s+/).length)) return [m[1], m[2]];
  m = ln.match(/^([^:—]{1,30}?)\s—\s(.+)$/s); if (m && m[1].split(/\s+/).length <= 3 && !VERB.test(m[1])) return [m[1], m[2]];
  return ["", ln];
}
// النص ← [{ l العنوان, h عنوان العمود (جدول), b رقم النقطة, v الكلام, need: ينترجم, t: اسم البطاقة }]
export function segs(text) {
  const L = String(text == null ? "" : text).split(/\n+/).map(clip).filter(Boolean), O = [];
  const add = (l, b, v, x = {}) => sents(v).forEach((s) => O.push({ l, b, v: s, need: needs(s), ...x }));
  if (L.length > 2 && L.slice(1).every((x) => x.includes(" | "))) {   // جدول: العنوان، الأعمدة، الصفوف
    const H = L[1].split(" | ").map(clip); add("", 0, L[0], { t: 1 });
    L.slice(2).forEach((r) => { const c = r.split(" | ").map(clip); c.slice(1).forEach((v, j) => { if (v && !/^[—–-]$/.test(v)) add(c[0], j, v, { h: H[j + 1] || "" }); }); });
    return O;
  }
  L.forEach((ln, i) => {
    let [l, v] = lab(ln);
    if (/^correct answer$/i.test(l)) return;   // مكرر (الخيار نفسه)
    if (/^explanation$/i.test(l)) { const m = v.match(/^Handout:\s*"?(.*?)"?$/s); if (m) v = m[1]; }
    if (!i && !l && L.length > 1 && v.length <= 110) return add("", 0, v, { t: 1 });
    split(v).forEach((x, b) => add(l, b, x));
  });
  return O;
}
// نص الطلب لعنصر واحد (الأسطر اللي تحتاج ترجمة بس، بأرقامها)
export function ask({ id = "x", ctx = "", text = "", draft = null, notes = null, only = null, audit = false }) {
  const S = segs(text), ti = S.find((s) => s.t), O = [`### ITEM ${id}`]; if (ctx) O.push(`Context: ${clip(ctx)}`); if (ti) O.push(`Title: ${ti.v}`);
  S.forEach((s, i) => {
    const n = i + 1; if (!s.need || (only && !only.includes(n))) return;
    const hd = [s.l, s.h].filter(Boolean).join(" · ");
    O.push(`${n}. ${hd ? `[${hd}] ` : ""}${mark(s.v)}`);
    if (draft) O.push(`   ${audit ? "TRANSLATION" : "DRAFT"}: ${pick(draft, n) || "(missing)"}`);
    if (notes && notes[n]) O.push(`   CHECK: ${notes[n].join(" · ")}`);
  });
  return O.join("\n");
}
const pick = (o, n) => { const v = Array.isArray(o) ? o[n - 1] : o && typeof o === "object" ? (o[n] != null ? o[n] : o[String(n)]) : ""; return typeof v === "string" ? v : v && typeof v === "object" ? String(v.text || v.t || "") : ""; };

/* ---------- الفحص ---------- */
// آيفونات iOS 16.3 وأقدم ما تعرف lookbehind: هناك الفحص يرفض كل سطر (يبقى إنگليزي) بدل ما يعبّر شي ما انفحص صح
const LB = (() => { try { return new RegExp("(?<!a)b").test("b"); } catch (e) { return false; } })();
const NOAR = LB ? "(?<![\\u0600-\\u06FF])" : "";
const R = (s) => new RegExp(s, "i");
const Q = [   // [بالأصل، لازم يطلع بالترجمة (أو يبقى إنگليزي)، شنو نگول للنموذج]
  [/\b(?:[Nn]ot|NOT|[Nn]ever|NEVER|[Cc]annot|[Cc]an't|[Dd]on't|[Dd]oesn't|[Dd]idn't|[Ii]sn't|[Aa]ren't|[Ww]on't|[Ss]houldn't|[Nn]either|[Nn]or)\b|(?:^|[\s(])[Nn]o(?=\s[a-z])/, R(`${NOAR}[وف]?(?:ما|م(?=[يتن])|مو|لا|ولا|بلا|بدون|غير|ليس|محد|ماكو|أبد|ابد|ممنوع|عدم|يمنع|ممنوعة)|\\b(?:not|no|never)\\b`), "the line is negative (not/no/never): keep the negation (ما / مو / ماكو)"],
  [/\bwithout\b/i, R(`${NOAR}[وف]?(?:بدون|بلا|من غير|من دون|دون|ما|مو)|without`), "keep «without» (بدون)"],
  [/\busually\b/i, /عاد|غالب|usually/i, "keep «usually» (عادةً)"], [/\b(?:often|frequently)\b/i, /غالب|هواي|كثير|متكرر|أكثر|اكثر|مرات|often|frequent/i, "keep «often» (غالباً)"],
  [/\balways\b/i, /دائم|دوم|كل مر|كل وقت|always/i, "keep «always» (دائماً)"], [/\bonly\b/i, /بس|فقط|لوحد|وحد|وحيد|only/i, "keep «only» (بس)"],
  [/\bexcept\b/i, /عدا|إلا|الا|باستثناء|except/i, "keep «except» (ما عدا)"], [/\b(?:may|might|could)\b/i, /ممكن|يمكن|احتمال|يگدر|تگدر|يقدر|تقدر|يكدر|تكدر|قد|يجوز|\bmay\b/i, "keep «may» (ممكن)"],
  [/\b(?:rare|rarely)\b/i, /نادر|rare/i, "keep «rarely» (نادراً)"], [/\b(?:most|mostly)\b/i, /أغلب|اغلب|معظم|أكثر|اكثر|غالب|أهم|اهم|\bmost/i, "keep «most» (أغلب / أكثر)"],
  [/\bsome\b/i, /بعض|شوي|كم |قسم|\bsome\b/i, "keep «some» (بعض)"], [/\bsometimes\b/i, /أحيان|احيان|مرات|sometimes/i, "keep «sometimes» (أحياناً)"],
  [/\b(?:mainly|primarily|chiefly|predominantly)\b/i, /رئيس|أساس|اساس|أغلب|اغلب|غالب|بالدرجة|mainly/i, "keep «mainly» (بشكل رئيسي)"],
  [/\b(?:before|prior to)\b/i, /قبل|before/i, "keep «before» (قبل)"], [/\bafter\b/i, /بعد|after|ورا/i, "keep «after» (بعد)"], [/\binitially\b/i, /بداي|أول|اول|بالأول|initial/i, "keep «initially» (بالبداية)"],
  [/\bat least\b/i, /الأقل|الاقل|أقل شي|اقل شي|at least/i, "keep «at least» (على الأقل)"], [/\b(?:more than|greater than)\b/i, /أكثر|اكثر|أكبر|اكبر|أعلى|اعلى|فوگ|فوق|يزيد عن|more than|>/i, "keep «more than» (أكثر من)"], [/\b(?:less than|fewer than)\b/i, /أقل|اقل|أصغر|اصغر|جوه|تحت|less than|</i, "keep «less than» (أقل من)"],
  [/\b(?:increas\w*|elevat\w*|rais(?:e|es|ed|ing)|rise|rises)\b|↑/i, /زي[ادة]|زاد|يزد|تزد|زود|ازد|رفع|رتف|أعلى|اعلى|يعل|تعل|عالي|صعد|كثر|↑|increas|elevat/i, "the direction is INCREASE (يزيد / يرتفع / ↑)"],
  [/\b(?:decreas\w*|reduc(?:e|es|ed|ing|tion))\b|↓/i, /قل|نقص|خفض|نخفض|انخف|نخفاض|ينزل|تنزل|نزول|هبوط|يضعف|↓|decreas|reduc/i, "the direction is DECREASE (يقلل / ينخفض / ↓)"],
  [/\binhibit(?!or)\w*\b/i, /ثبيط|يثبط|تثبط|مثبط|نثبط|ثبط|يمنع|تمنع|منع|يوگف|توگف|يوقف|توقف|inhibit/i, "keep «inhibit» (يثبّط)"], [/\bblock(?:s|ed|ing|ade)?\b/i, /حجب|يسد|تسد|سد|انسداد|غلق|يمنع|تمنع|منع|ثبط|يقطع|يگطع|block/i, "keep «block» (يحجب)"],
  [/\bprevent\w*\b/i, /يمنع|تمنع|منع|وقاي|يحمي|تحمي|حتى ما|prevent/i, "keep «prevent» (يمنع)"], [/\bstimulat\w*\b/i, /حفز|حفيز|نشط|نشيط|يحث|تحث|stimulat/i, "keep «stimulate» (يحفّز)"], [/\bactivat\w*\b/i, /نشط|نشيط|فعيل|يفعل|تفعل|تتفعل|يتفعل|شغل|activat/i, "keep «activate» (ينشّط)"],
  [/\bcontraindicat\w*\b/i, /ممنوع|ما ينط|ما تنط|ما يستعمل|ما تستعمل|ما يصير|contraindicat/i, "keep «contraindicated» (ممنوع)"], [/\bavoid\w*\b/i, /تجنب|يبتعد|نبتعد|ما ينط|ما تنط|ممنوع|ما يستعمل|لا |avoid/i, "keep «avoid» (نتجنب)"]
];
const LOWX = /\blower(?:ed|ing|s)?\b(?!\s+(?:limb|extremit|o?esophag|respiratory|tract|motor|gi\b|back|abd|jaw|lip|eyelid|lobe|pole|segment|part|end|third|half))/i;
const NUMW = { one: 1, once: 1, single: 1, first: 1, two: 2, twice: 2, double: 2, both: 2, second: 2, three: 3, third: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const nums = (s) => new Set((s.match(/\d+(?:[.,]\d+)*/g) || []).map((x) => x.replace(/,(?=\d{3}(?:\D|$))/g, "").replace(/^0+(?=\d)/, "")));
const atoms = (s) => (s.match(ATOM) || []);
function seq(s) { const O = []; let last = 0; for (const m of s.matchAll(ATOM)) { O.push({ a: sing(m[0].toLowerCase()), gap: s.slice(last, m.index) }); last = m.index + m[0].length; } return O; }
const GAPOK = /[,/&;|]/, ART = new Set(["the", "a", "an"]), COO = new Set(["and", "or"]);
function inSeq(run, src) {   // العبارة الإنگليزية بنفس ترتيبها بالأصل (يجوز «acute gout» من «acute and chronic gout»، ما يجوز «basic stain» من «basic fuchsin stain»)
  for (let i = 0; i < src.length; i++) {
    if (src[i].a !== run[0]) continue;
    let at = i, k = 1;
    for (; k < run.length; k++) {
      let j = at + 1, g = false, art = true;
      for (; j < src.length && j <= at + 7; j++) { if (GAPOK.test(src[j].gap)) g = true; if (src[j].a === run[k] && (j === at + 1 || g || art)) break; if (COO.has(src[j].a)) g = true; if (!ART.has(src[j].a)) art = false; }
      if (j >= src.length || j > at + 7) break; at = j;
    }
    if (k === run.length) return true;
  }
  return false;
}
const RUN = new RegExp(`[${L1}0-9]+(?:(?:[ \\-\\u2010-\\u2015/'’+&]|\\.(?=\\S))+[${L1}0-9]+)*`, "g");
const RX = (t) => String(t).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), W1 = LB ? "(?<![\\u0600-\\u06FF])" : "", W2 = "(?![\\u0600-\\u06FF])";
const IQ = [[`${W1}([وف]?)([يتن])[\u064B-\u0652]?ستخد[\u064B-\u0652]?م${W2}`, "$1$2ستعمل"], [`${W1}([وفبل]?)(ال)?استخدام`, "$1$2استعمال"], [`${W1}([وف]?)(?:الذي|التي|الذين|اللذان|اللتان|اللاتي|اللواتي)${W2}`, "$1اللي"], [`${W1}([وف]?)(?:عندما|حينما)${W2}`, "$1لمن"],
  [`${W1}([وف]?)هذه${W2}`, "$1هاي"], [`${W1}لكي${W2}`, "حتى"], [`${W1}إذاكو${W2}`, "إذا اكو"], [`${W1}([وف]?)(ي|ت)متلك${W2}`, (_, w, p) => w + (p === "ي" ? "عنده" : "عدها")]].map(([a, b]) => [new RegExp(a, "g"), b]);
const HEAD = /^(?:(?:ال)?[أا]عراض (?:ال)?جانبية|الاستخدامات|الاستعمالات|النقاط (?:الرئيسية|المهمة|الأساسية)|[آا]لية العمل|التعريف|موانع (?:الاستعمال|الاستخدام)|التداخلات(?: الدوائية)?|الفخ|الصنف|المثال|مثال|ملاحظة)\s*:\s*/;
const ODDL = /[\u0400-\u052F\u0590-\u05FF\u0900-\u0DFF\u0E00-\u0E7F\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/;   // حروف لغة ثالثة (غلطة نموذج)
// 🔤 زلات حرف انشافت بالترجمة الحقيقية (23/12: «مبطات» بدل «مثبطات»، «ضعفنا» بدل «ضاعفنا»، «رقابة تنافسية»…): السطر اللي بيه وحدة منها ما يعبر ← يبقى إنگليزي وينعاد بالليل
const SLIP = /(?:^|[^\u0621-\u064A])[وف]?(?:ال|بال|لل|[بلك])?(ارترخاء|استررخاء|أرجان|بقاة|ذابة|طففرة|كبيد|تصصبغ|تققل|رقابة|ديخضعون|مبط|مبطات|ميثبت|منموصي|يصيردها|يقبر|ضضعف|مطال|لاج|تبتيضها|تمتصت|يحبط|ودلس|ماستارين|ضعفنا|معملات|هناكو|دنية|حالاتية|همزين|هبوط ضعيف|عصارة الشوكية)(?![\u0621-\u064A])/;
const slip = (t) => (String(t).replace(/[\u064B-\u0652\u0670]/g, "").match(SLIP) || [])[1] || "";
// سطر واحد: { v: النص بعد الترتيب، why: [ملاحظات للنموذج]، code: [رموز للإحصاء] }
const tidy = (o) => clip(String(o == null ? "" : o).replace(/\*+|`+/g, "").replace(/\s*\n\s*/g, " ")).replace(/^\s*(?:\d{1,2}[.)]\s+)?(?:\[[^\]]{1,80}\]\s*)?/, "").replace(/^["“](.*)["”]$/s, "$1")
  .replace(/[\u0660-\u0669]/g, (d) => d.charCodeAt(0) - 0x660).replace(/[\u06F0-\u06F9]/g, (d) => d.charCodeAt(0) - 0x6F0);
const nos = (t) => nf(t).replace(/([A-Za-z])['’]s\b/g, "$1");
// إملاء الأصل: المفرد/الجمع وحروف الاختصارات ترجع مثل ما بالنص (platelet ← platelets، ach ← ACh)
const spell = (v, low) => v.replace(ATOM, (a) => {
  if (/^\d+$/.test(a)) return a; const l = a.toLowerCase(), h = low.get(l);
  if (h) return h !== a && caps(h) ? h : a;
  const p = [l + "s", l + "es", l.replace(/ies$/, "y"), l.replace(/y$/, "ies"), l.replace(/es$/, ""), l.replace(/s$/, "")].find((x) => x !== l && x.length > 2 && low.has(x));
  return p ? (caps(low.get(p)) ? low.get(p) : p) : a;
});
export function line(s, o, title = "") {
  const why = [], code = [], no = (c, w) => { code.push(c); why.push(w); };
  let v = tidy(o);
  const en = (String(s.v || "").match(/^\d{1,2}[.)]\s+/) || [""])[0];   // سطر مرقّم بالملزمة («1. pH: …»): tidy يشيل رقم القائمة من الترجمة، فيرجع (حسن 27/12 — كانت تنرفض «num-»)
  if (en && v && !v.startsWith(en.trim())) v = en + v;
  if (s.l && !new RegExp(`^${RX(s.l)}\\s*:`, "i").test(s.v)) {   // العنوان مكتوب بالبطاقة أصلاً: «Aspirin: …»، «الأعراض الجانبية (Adverse effects): …»
    v = v.replace(new RegExp(`^(?:[\\u0600-\\u06FF ]{2,30}\\(\\s*)?(?:ال\u0640?\\s*)?${RX(s.l)}\\s*\\)?\\s*:\\s*`, "i"), "");
    if (!s.v.includes(":")) v = v.replace(HEAD, "");
    if (/effect/i.test(s.l)) v = v.replace(/^(?:ال)?[أا]عراض (?:ال)?جانبية\s+(?=[A-Za-z])/, "");
  }
  if (/→/.test(s.v) && !/←/.test(s.v)) v = v.replace(/←/g, "→");   // السهم ينحفظ بمعناه، و trl.js يقلبه بالعرض (الكلام من اليمين)
  if (!v) return { v: "", why: ["the translation of this line is missing"], code: ["empty"] };
  const src = nos(s.v), all = [title, s.l, s.h].filter(Boolean).map(nos).join(" , ") + " , " + src, A = atoms(all), low = new Map(A.map((a) => [a.toLowerCase(), a]));
  v = spell(v, low);
  const out = nos(v), OA = atoms(out), oset = new Set(OA.map((a) => sing(a.toLowerCase())));
  const alien = [...new Set(OA.filter((a) => /[A-Za-z\u0370-\u03FF]/.test(a) && !low.has(a.toLowerCase())))];
  if (alien.length) no("alien", `not written in this line: ${alien.join(", ")} — use only the English words of the line`);
  else {
    const Sq = seq(all), bad = (out.match(RUN) || []).map((r) => r.trim()).filter((r) => { const q = seq(r).map((x) => x.a); return q.length > 1 && q.some((x) => /[a-z\u0370-\u03FF]/.test(x)) && !inSeq(q, Sq); });
    if (bad.length) no("phrase", `«${bad.slice(0, 3).join("», «")}» is not written like this in the line — copy the line's own phrase`);
  }
  // المصطلح الأكيد موجود كامل ومثل ما هو
  const Oq = seq(out), lost = musts(src).filter((x) => !(x.all ? inSeq(x.q, Oq) : x.q.every((y) => oset.has(y)))).map((x) => x.t);
  if (lost.length) no("keep", `keep in English exactly: ${[...new Set(lost)].slice(0, 6).join(", ")}`);
  // («unk» انشال بـ TV 4: كان يجبر كلمات عادية مثل intestine وstomach تبقى إنگليزي — المصطلح الأكيد ينفحص بـ «keep» فوگ)
  const N0 = nums(src), N1 = nums(out), W = new Set((src.toLowerCase().match(/[a-z]+/g) || []).filter((w) => NUMW[w]).map((w) => String(NUMW[w]))), NA = nums(all);
  const m = [...N0].filter((n) => !N1.has(n)), p = [...N1].filter((n) => !NA.has(n) && !W.has(n));
  if (m.length) no("num-", `missing number(s): ${m.join(", ")} — keep them as digits`);
  if (p.length) no("num+", `number(s) not in the line: ${p.join(", ")}`);
  for (const [a, b, w] of Q) if (a.test(src) && !b.test(out)) no("q", w);
  if (LOWX.test(src) && !/قل|نقص|خفض|نخفض|انخف|نخفاض|نزل|أقل|اقل|أوطأ|اوطأ|أدنى|واطي|lower/i.test(out)) no("q", "keep «lower» (يقلل / أقل)");
  if (/\b(?:is|are|be|been|was|were)\s(?:\w+\s)?\w+(?:ed|en|wn)\sby\b/i.test(src) && AR.test(out) && !new RegExp(`${W1}[وف]?ب|عن طريق|بواسطة|من |حسب|خلال|ويا|\\bby\\b|(?:ها|ه|هم|هن)${W2}`).test(out)) no("q", "«by» is lost: say بـ / عن طريق (check the verb too: ينقل ≠ ينقلب)");   // «تثبطها الـ…» (مبني للمعلوم) صح
  if (ODDL.test(v)) no("odd", "letters of another language slipped in — only Arabic and the line's English");
  if (slip(v)) no("slip", `«${slip(v)}» is a misspelled or wrong Arabic word — write the correct one`);
  if (/reversib/i.test(src) && /[إا]نعكاس/.test(out)) no("q", "reversible = عكوس, irreversible = غير عكوس (انعكاسي is a wrong word here)");
  if (!AR.test(out) && hard(s.v).length >= 3) no("ar", "translate the ordinary words into simple Modern Standard Arabic");   // عبارة قصيرة ممكن تكون اسم (Thick ascending limb)
  if (out.length > src.length * 2.4 + 60) no("long", "too long: translate only, add nothing");
  return { v, why, code };
}
// العنصر كله: t = سطر لكل segs (فارغ = ما يحتاج ترجمة، أو ترجمته ما عبرت) · bad = { رقم: [ملاحظات] }
export function check(text, out) {
  if (!LB) { const S0 = segs(text); return { t: S0.map(() => ""), bad: {}, codes: {}, need: 0, miss: 0, n: S0.length }; }
  const S = segs(text), ti = (S.find((s) => s.t) || {}).v || "", t = [], bad = {}, codes = {}; let need = 0, miss = 0;
  S.forEach((s, i) => { if (!s.need) return t.push(""); need++; const r = line(s, pick(out, i + 1), s.t ? "" : ti); if (r.why.length && s.t) { need--; t.push(""); } else if (r.why.length) { miss++; bad[i + 1] = r.why; codes[i + 1] = r.code; t.push(""); } else t.push(r.v); });
  return { t, bad, codes, need, miss, n: S.length };
}
// جواب النموذج ← { id: { رقم: نص } } (يتسامح ويا الأشكال القريبة)
export function parse(raw, ids = null) {
  let d = raw; if (typeof d === "string") { const x = d.trim().replace(/^```(?:json)?\s*|\s*```$/g, ""); try { d = JSON.parse(x); } catch { const m = x.match(/\{[\s\S]*\}/); try { d = m ? JSON.parse(m[0]) : null; } catch { d = null; } } }
  if (!d || typeof d !== "object") return {};
  if (ids && ids.length === 1 && !(ids[0] in d) && !Array.isArray(d)) { const k = Object.keys(d); if (k.length === 1 && d[k[0]] && typeof d[k[0]] === "object") d = { [ids[0]]: d[k[0]] }; else if (k.every((x) => /^\d+$/.test(x))) d = { [ids[0]]: d }; }
  const O = {}; for (const [k, v] of Object.entries(d)) O[String(k).replace(/^(?:#+\s*)?ITEM\s+/i, "").trim()] = v;
  return O;
}

/* ---------- 🧈 «الزبدة» (js/zbda.js، aiprep.py وضع zb — حسن 23/12: «سويلي زر الزبدة وشنو احفظ من الاخير») ----------
   الأسطر اللي تنحفظ = أرقام أسطر من البطاقة نفسها (حرفياً، م16) والأول اللي إجا بأسئلة السنوات؛ والجملة بس يكتبها النموذج وتعبر من gist() */
export const ZV = 1;
const ZTERM = `TERM FIDELITY: every medical or scientific term, drug name, abbreviation and unit stays in English exactly as the card writes it — never swap a term for a synonym, never write an English word that is not in the card, never translate a term into Arabic only. Only ordinary words are Arabic.`;
export const ZSYS = `You prepare «🧈 الزبدة» (the bottom line) for 3rd-year medical students at Mustansiriyah College of Medicine, Baghdad, a few days before their MCQ exam.
Each item is one study card from their handout: line 0 is its title, then the numbered lines (the heading of a line is in [brackets]). Under some cards there are PAST questions: real exam questions of previous years with the marked answer.

For EACH card return an object:
- "q": for each PAST question, the number of the ONE line of this card that states the fact it asks about, or null if this card does not answer it. Be strict: a student who memorized only that line could answer the question. A line that only repeats the drug's name does not answer it. For EXCEPT / NOT questions give the line that lists the true statements, or null. Use 0 (the title) only when the title itself is the answer, for example the title lists the drugs of the class the question asks about.
- "k": the numbers of the lines to memorize first, best first, never 0: 3 lines (2 if the card has 3–4 lines, 1 if it has 1–2). First the lines that answer PAST questions. Then the line that identifies this drug or concept in an MCQ: its mechanism or class, what is unique about it, the drug of choice, the classic adverse effect, contraindication or number. Never choose a line only because it is long.
- "z": ONE sentence in clear Iraqi Arabic, 8 to 20 words, with the essence of the card, the way a good classmate says it «من الأخير».

RULES for "z"
1. ${ZTERM}
2. Only facts that are written in this card's lines. Never add, guess or generalize. If you use a line that says usually / may / mainly / only / except, keep that word (عادةً / ممكن / بشكل رئيسي / بس / ما عدا). Never flip a direction (increase/decrease, inhibit/stimulate, agonist/antagonist).
3. Start with the fact itself: no «هذا الدوا مهم», no greeting, no emoji, no advice, no jokes.
4. Natural Iraqi: يستعمل (not يُستخدم) · عنده (not يمتلك) · يصير (not يحدث) · لمن (not عندما) · اللي (not الذي). reversible = يرجع, irreversible = ما يرجع. Re-read the sentence: one wrong letter can change a verb.

EXAMPLE
### CARD a
0. [title] Aspirin
1. [MoA] Irreversibly inhibits COX-1 in platelets
2. [Uses] Fever
3. [Side effects] May cause bronchospasm in patients with asthma
PAST b7: Aspirin inhibits platelet aggregation by → Irreversible inhibition of COX-1
PAST b9: Which drug causes Reye syndrome in children → Aspirin
{"a": {"q": {"b7": 1, "b9": null}, "k": [1, 3], "z": "يثبّط الـ COX-1 بالـ platelets تثبيط ما يرجع، وممكن يسبب bronchospasm عند اللي عنده asthma."}}
Other good "z" sentences (only the style): «كل ما يزيد تركيز الدوا تزيد سرعة الـ elimination، والـ half-life يبقى ثابت.» · «يسد الـ β1 receptors بالقلب، فيقلل الـ heart rate والـ contractility.» · «أهم خطر بيه الـ agranulocytosis، فلازم CBC باستمرار.» Bad: «هذا الدواء مهم جداً في الامتحان» (no fact) · «يُستخدم لعلاج المرضى الذين يعانون من…» (not Iraqi) · «ينقلب الـ CYP3A4» (a typo that makes another verb).

OUTPUT: JSON only: {"<card id>": {"q": {...}, "k": [...], "z": "..."}, ...} — every card, nothing else.`;
export const ZASYS = `${ZSYS}

AUDIT MODE: each card now also shows the current result: MEMORIZE (line numbers), the line given for each PAST question, and the sentence Z that students will read. Most are right. Return only the cards with a real problem, and only the fields you correct:
- "z": the sentence says something the card does not say, flips a meaning, uses a wrong verb or a typo that makes another word, gives a wrong Arabic meaning, or cannot be understood → the corrected sentence (same RULES);
- "q": a PAST question points to a line that does not state the fact it asks about → the right line number, or null;
- "k": a clearly more important line for the exam was missed → the corrected list.
Do not report style or taste. OUTPUT: JSON only: {"<card id>": {"z": "...", "q": {...}, "k": [...]}} with the wrong ones only, or {}.`;
const DIR = [   // كلمة اتجاه أو تفضيل أو نفي بالجملة لازم إلها أصل بالبطاقة
  [`${W1}[وف]?(?:ي|ت|ن)?(?:زيد|زود|رفع|صعد|زداد|رتفع|علي)${W2}|زيادة|ارتفاع|↑`, /\b(?:increas|elevat|rais|rise|high|great|more\b|stimulat|enhanc|potentiat|up-?regul|accumulat|gain|hyper|prolong)|↑/i, "nothing in the card says it increases"],
  [`${W1}[وف]?(?:ي|ت|ن)?(?:قلل|قل|نزل|خفض|نقص|نخفض)${W2}|تقليل|نقصان|انخفاض|↓`, /\b(?:decreas|reduc|lower|low\b|less|diminish|inhibit|block|prevent|loss|deplet|suppress|down|hypo|short|limit|minimi|without|no\b|slow|relie|control|improv|fall|half)|↓/i, "nothing in the card says it decreases"],
  [`${W1}[وف]?(?:ي|ت|ن)(?:ثبط|حجب|سد|منع)${W2}|تثبيط`, /\b(?:inhibit|block|antagon|prevent|suppress|anti|reduc|interfer|abolish|occup|decreas|prophyla|stop|bind|hinder)|↓|blocker/i, "nothing in the card says it inhibits or blocks"],
  [`${W1}[وف]?(?:ي|ت|ن)(?:حفز|نشط|فعل)${W2}|تحفيز|تنشيط`, /\b(?:stimulat|activat|agonist|induc|trigger|enhanc|releas|increas|promot|excit)|mimetic|↑/i, "nothing in the card says it stimulates or activates"],
  [`ممنوع|${W1}[وف]?(?:نتجنب|يتجنب|تجنب)`, /\b(?:contraindicat|avoid|not\b|never|caution|unsafe|harmful|should be stopped|withheld|no\b)/i, "nothing in the card says it is contraindicated or avoided"],
  [`${W1}(?:دا[ئي]ماً?|[أا]بداً?|نهائياً?)`, /\b(?:always|never|all\b|every|invariabl|complete)/i, "«always / never» is not written in the card"],
  [`${W1}(?:ال)?(?:[أا]قوى|[أا]حسن|[أا]فضل|وحيد|[أا]هم|[أا]كثر|[أا]خطر)`, /\b(?:most|best|only|choice|main|prefer|major|principal|primar|important|gold|superior|strongest|greatest|highest|more\b|potent|serious|severe|common)/i, "«best / most / only / most important» is not written in the card"],
  [`${W1}(?:ال)?[أا]ول `, /\b(?:first|initial|early|earliest|choice|main|prefer|primar|1\.)/i, "«first» is not written in the card"],
  [`${W1}(?:كلش|جداً?|هواية)`, /\b(?:very|highly|strong|severe|extreme|profound|potent|marked|great|high|rapid|large|powerful|significant|many)|↑↑/i, "«very» is not written in the card"],
  [`${W1}(?:و|ف)?(?:ما|مو|لا|بدون|بلا|ماكو) `, /\b(?:not?\b|non|without|never|neither|nor\b|cannot|unlike|lack|absen|avoid|except|fail|little|free|independent|insensitive|irrevers|resist|unable|poor|minimal|contraindicat|loss|un[a-z]{3}|in(?:effective|active|soluble|sufficient)|0\b|less|only|rather)|n't\b/i, "the sentence denies something the card does not deny"]
].map(([a, b, w]) => [new RegExp(a), b, w]);
const NEGOK = /(?:مثل|بعد|قبل|لحد|كل|أول|وقت|شلون|حسب|بقد|بدل|حتى|لمن|بين) ما(?= )/g;   // «بعد ما، قبل ما…» مو نفي
export function gist(title, lines, z) {
  const why = [], code = [], no = (c, w) => { code.push(c); why.push(w); };
  let v = tidy(z).replace(/([\u0621-\u064A])\u0640+(?=[\u0621-\u064A])/g, "$1"); for (const [a, b] of IQ) v = v.replace(a, b);   // «مالتـه» ← «مالته»
  if (!v) return { z: "", why: ["the sentence is missing"], code: ["empty"] };
  const all = [title, ...lines].map(nos).join(" , "), low = new Map(atoms(all).map((a) => [a.toLowerCase(), a])); v = spell(v, low);
  const out = nos(v), alien = [...new Set(atoms(out).filter((a) => /[A-Za-z\u0370-\u03FF]/.test(a) && !low.has(a.toLowerCase())))];
  if (alien.length) no("alien", `not written in this card: ${alien.join(", ")}`);
  else { const Sq = seq(all), bad = (out.match(RUN) || []).filter((r) => { const q = seq(r).map((x) => x.a); return q.length > 1 && q.some((x) => /[a-z\u0370-\u03FF]/.test(x)) && !inSeq(q, Sq); }); if (bad.length) no("phrase", `«${bad.slice(0, 3).join("», «")}» is not written like this in the card — copy the card's own phrase`); }
  const NA = nums(all), p = [...nums(out)].filter((n) => !NA.has(n)); if (p.length) no("num", `number(s) not in the card: ${p.join(", ")}`);
  if (!AR.test(out) || share(out) < 0.12) no("ar", "write it in Iraqi Arabic (terms in English)");
  const n = out.split(/\s+/).length; if (n < 4 || n > 34) no("long", "one sentence of 8 to 20 words");
  if (/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/u.test(v)) no("emoji", "no emoji");
  if (ODDL.test(v)) no("odd", "letters of another language slipped in");
  if (slip(v)) no("slip", `«${slip(v)}» is a misspelled or wrong Arabic word here`);
  if (/reversib/i.test(all) && /[إا]نعكاس/.test(out)) no("q", "reversible = يرجع, irreversible = ما يرجع (never انعكاسي)");
  const pos = out.replace(NEGOK, " "); for (const [a, b, w] of DIR) if (a.test(pos) && !b.test(all)) no("dir", w);
  return { z: v, why, code };
}
