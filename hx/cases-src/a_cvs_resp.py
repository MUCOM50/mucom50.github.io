# Format per variant: "age|sex|job|place|story (English)|patient lay words (Iraqi)|background PMH/drugs/FH|social"
# Variant order sets difficulty: 1-2 easy, 3-4 medium, 5 hard.
D = []
def X(sp, cc, dx, vs): D.append((sp, cc, dx, vs))

# ---------------- Cardiology ----------------
X("cvs","chest","NSTEMI",[
"58|M|taxi driver|Sadr City, Baghdad|Central crushing chest pain for 3 h at rest, radiating to left arm, sweating|صدري ضايگ مثل حجارة عليه|T2DM 10 y on metformin, HTN; father died of heart attack at 60|30 pack-years, hookah at weekends",
"64|M|retired teacher|Hilla, Babylon|Pressing chest pain on climbing stairs for 2 weeks, now 40 min at rest this morning|صدري ينعصر وينزل على إيدي|HTN, dyslipidaemia on atorvastatin he stopped 3 months ago|ex-smoker, quit 5 y ago",
"55|F|housewife|Kut, Wasit|Epigastric and lower chest heaviness with nausea since dawn, thought it was indigestion|معدتي حارگتني ونفسي لايعة|T2DM 15 y on insulin, obese; mother had CABG|non-smoker, passive smoke from husband",
"71|M|shop owner|Najaf|Breathlessness and fatigue for 6 h, only mild chest tightness; diabetic with neuropathy|نفسي ما يطلع وحيلي مهدود|T2DM 20 y with neuropathy, CKD stage 3, previous PCI 4 y ago|smoked 40 pack-years, quit after PCI",
"47|M|construction worker|Basra|Chest pain 2 days ago that eased, now recurrent burning episodes; attributes it to heavy lifting|عضلة صدري مشدودة من الشغل|No known disease, never checked; brother had MI at 45|20 cigarettes/day, energy drinks daily"])

X("cvs","chest","Inferior STEMI",[
"52|M|police officer|Ramadi, Anbar|Severe chest pain for 1 h with vomiting and sweating, started while sitting|صدري يموتني وطلعت عرگ بارد|HTN on amlodipine irregularly|25 pack-years",
"60|M|farmer|Diwaniyah|Crushing chest pain since 2 h radiating to jaw, felt faint and dizzy|صدري وفچي يوجعني ودخت|Never saw a doctor; uncle died suddenly|hookah daily, chews tobacco",
"49|M|engineer|Mosul|Chest pain woke him at 5 am, now with nausea and slow pulse feeling|گلبي يدگ يواش وصدري ثگيل|Familial high cholesterol, not treated|10 cigarettes/day, sedentary office work",
"66|F|retired nurse|Karbala|Sudden epigastric pain and vomiting after lunch, then lightheaded on standing|بطني من فوگ يحرگ ودايخة|T2DM, HTN, on aspirin she stopped for dental work|non-smoker",
"57|M|truck driver|Nasiriyah, Dhi Qar|Chest pain 10 h ago, kept driving; now breathless and tired|صدري وجعني من البارحة وكملت سياقة|Untreated HTN, gout|40 pack-years, long night shifts"])

X("cvs","chest","Unstable angina",[
"62|M|government employee|Karrada, Baghdad|Chest tightness with less effort over 1 week, now at rest for 10 min episodes|صدري يضوج حتى وآني گاعد|Known stable angina 2 y on nitrates, HTN|ex-smoker",
"68|F|housewife|Samawah, Muthanna|Chest heaviness when sweeping the house, now even at night|من أكنس صدري يتعب|T2DM, HTN, hypothyroid|cooks on gas, no smoking",
"59|M|bakery owner|Kirkuk|Episodes of chest pain near the hot oven, increasing frequency|صدري يحمى ويثگل جنب التنور|Dyslipidaemia, obesity|hookah 2 sessions/day",
"74|M|retired soldier|Baqubah, Diyala|Recurrent jaw and arm aching on walking to mosque, recently at rest|حنچي وإيدي توجعني من أمشي|CABG 8 y ago, AF on warfarin|ex-smoker 50 pack-years",
"53|F|school teacher|Adhamiya, Baghdad|Atypical sharp-and-pressure chest discomfort with fatigue for 10 days|تعب وضيج بصدري ما أعرف شنو|T2DM 8 y, PCOS history|non-smoker, stressful job"])

X("cvs","chest","Stable angina",[
"56|M|accountant|Mansour, Baghdad|Central chest tightness on brisk walking for 3 months, relieved by rest in 5 min|من أمشي سريع صدري يتشد|HTN, dyslipidaemia|15 cigarettes/day",
"61|M|tailor|Erbil|Chest pressure climbing to his 2nd floor shop, goes after resting|من أصعد الدرج صدري يضوج|T2DM 6 y|hookah",
"67|F|housewife|Fallujah, Anbar|Breathless and chest heaviness carrying shopping, 2 months|من أشيل الأغراض نفسي ينگطع|HTN, obesity, knee OA limits walking|non-smoker",
"58|M|lawyer|Basra|Exertional chest pain worse after heavy meals and in cold mornings|بالبرد والأكل صدري يثگل|Dyslipidaemia, father CABG|ex-smoker",
"50|M|gym trainer|Zayouna, Baghdad|Left arm aching during workouts, no chest pain at all|إيدي اليسرى توجعني بالتمرين|Uses anabolic steroids, no checkups|non-smoker, protein supplements"])

X("cvs","sob","Decompensated heart failure",[
"69|M|retired railway worker|Shula, Baghdad|Worsening breathlessness for 2 weeks, now cannot lie flat, wakes gasping|ما أگدر أنام على ظهري أختنگ|Old MI, HF on furosemide, stopped tablets due to cost|ex-smoker",
"73|F|housewife|Amarah, Maysan|Leg swelling and breathlessness, 4 pillows at night, ate salty pickles at a funeral|رجلي متورمة ونفسي ضيج|HF, AF, T2DM|cooks with salty food, no smoking",
"62|M|grocer|Hilla, Babylon|Breathless on minimal effort and abdominal fullness for 1 month|بطني منفوخ ونفسي يطلع بالعافية|Rheumatic heart disease since youth, never followed|non-smoker",
"58|M|taxi driver|Sadr City, Baghdad|Cough at night with frothy sputum, ankle swelling, weight up 5 kg|أكح بالليل وأطلع رغوة|Dilated cardiomyopathy, alcohol in past|heavy alcohol 10 y, quit 1 y ago",
"77|F|widow living with son|Kut, Wasit|Confusion, fatigue and less urine; family say she is just old|ماكو حيل بيها وتخربط|HF, CKD 4, recently started ibuprofen for knee|lives with son; relative gives most history"])

X("cvs","palp","Atrial fibrillation with rheumatic mitral stenosis",[
"38|F|housewife|Diwaniyah|Irregular fast heartbeat for 3 days with breathlessness on effort|گلبي يدگ مخربط وسريع|Rheumatic fever at 12, never had penicillin injections|5 children, last pregnancy hard",
"45|F|teacher|Najaf|Palpitations and coughing blood-tinged sputum on exertion|أكح وية دم من أتعب|Known MS, missed follow up|non-smoker",
"52|F|farmer's wife|Rifai, Dhi Qar|Sudden palpitations and weakness of right arm that recovered in 1 hour|إيدي ثگلت ساعة ورجعت|Rheumatic heart, not on anticoagulation|rural home, wood fire",
"33|F|nurse|Basra|Palpitations started during 2nd pregnancy, 28 weeks now|من حملت گلبي صار يدگ|Childhood sore throats and joint pains|pregnant G2",
"60|F|housewife|Baqubah, Diyala|Fatigue and hoarse voice, occasional palpitations she ignores|صوتي مبحوح وتعبانة|MS, AF on digoxin only|lives alone"])

X("cvs","fev","Infective endocarditis",[
"34|M|unemployed|Basra|Fever and night sweats for 3 weeks after dental extraction|حرارة كل ليلة وأعرگ|Rheumatic MR known since teens|smoker",
"28|M|labourer|Sadr City, Baghdad|Fever for 2 weeks, fatigue, painful red spots on fingers|أصابعي بيها حبوب توجع|Congenital VSD never repaired|non-smoker",
"55|M|retired|Mosul|Low grade fever 1 month, weight loss and back pain|حرارة خفيفة وظهري يوجعني|Prosthetic aortic valve 3 y ago on warfarin|ex-smoker",
"41|F|hairdresser|Karbala|Fever, breathless and new murmur noted at clinic, 10 days|نفسي ضاج وحرارة|Mitral valve prolapse|non-smoker",
"66|M|on dialysis|Hilla, Babylon|Fevers with rigors during dialysis sessions, joint pains, 2 weeks|ترجف بالديلزة وحرارة|ESRD on haemodialysis via catheter|non-smoker"])

X("cvs","head","Hypertensive emergency",[
"54|M|bus driver|Kadhimiya, Baghdad|Severe occipital headache and blurred vision since morning|راسي من ورا ينفجر وعيوني مغبشة|HTN stopped amlodipine 2 months|smoker",
"48|F|housewife|Ramadi, Anbar|Headache, vomiting and chest tightness after family argument|راسي يوجعني وأستفرغ|HTN, obesity|non-smoker",
"39|M|bodybuilder|Kirkuk|Pounding headache and nosebleed after gym|خشمي نزف دم وراسي يطگ|Unknown BP; uses stimulants|pre-workout supplements",
"62|F|retired|Basra|Confusion and headache, relatives noticed slurred speech briefly|تخربط بالحچي وراسها يوجع|HTN, CKD|relative gives history",
"30|F|postpartum 5 days|Nasiriyah, Dhi Qar|Severe headache and swelling after delivery at home|راسي يوجعني ووجهي منفوخ|Pregnancy BP was high, missed visits|first baby"])

X("cvs","chest","Acute pericarditis",[
"26|M|university student|Baghdad|Sharp chest pain worse lying back, better leaning forward, after flu 1 week ago|من أنام على ظهري صدري يطعني|Healthy|smokes hookah",
"35|M|soldier|Tikrit, Salahuddin|Pleuritic chest pain and fever for 3 days|من أتنفس صدري ينغز|Healthy|smoker",
"42|F|teacher|Najaf|Chest pain worse with breathing plus joint pains and rash|صدري يطعن ومفاصلي توجعني|Undiagnosed joint pains for months|non-smoker",
"60|M|retired|Hilla, Babylon|Chest pain and breathlessness, weight loss and night sweats 1 month|صدري يوجعني وضعفت|Contact with TB patient (brother)|ex-smoker",
"55|M|on dialysis|Kut, Wasit|Chest discomfort and fever, missed dialysis sessions|صدري يوجعني من فاتتني الديلزة|ESRD|non-smoker"])

X("cvs","sob","Pulmonary embolism",[
"45|F|housewife|Karbala|Sudden breathlessness and sharp chest pain 3 days after long bus trip from pilgrimage|فجأة نفسي انگطع وصدري يطعن|On combined pill|walked long distances, then 12 h bus",
"62|M|retired|Basra|Breathless since orthopaedic surgery 10 days ago, calf swelling|من سويت العملية نفسي يضيج|Hip fracture fixed|immobile in bed",
"33|F|postpartum 2 weeks|Mosul|Sudden chest pain, palpitations and coughed blood once|أكح دم وگلبي يدگ|C-section|smoker",
"57|M|shop owner|Baghdad|Progressive breathlessness 2 weeks, fainted once; recent weight loss|دخت وطحت ونفسي ضيج|Weight loss, change in bowel habit 2 months|smoker",
"70|F|widow|Diwaniyah|Mild breathlessness and fast heartbeat only, bedbound after stroke|بس نفسها سريع|Stroke 3 weeks ago, bedbound|relative gives history"])

X("cvs","chest","Aortic dissection",[
"63|M|retired officer|Baghdad|Sudden tearing chest pain going to the back between shoulder blades|ألم يشگ صدري ويروح لظهري|Uncontrolled HTN|smoker",
"58|M|truck driver|Basra|Severe back pain while lifting, then left leg felt cold|ظهري انشگ ورجلي بردت|HTN untreated|smoker",
"34|M|tall basketball player|Erbil|Sudden chest pain at training, very tall with long fingers|صدري انطعن فجأة|Family history of sudden death|non-smoker",
"70|F|housewife|Hilla, Babylon|Collapse with chest pain, now weakness of left arm|طاحت وإيدها ثگلت|HTN, on irregular treatment|relative gives history",
"52|M|businessman|Karrada, Baghdad|Chest pain he describes as mild ache spreading to abdomen, very anxious|وجع خفيف بس يتنقل لبطني|HTN, cocaine use admitted later|smoker"])

X("cvs","sync","Complete heart block",[
"76|M|retired farmer|Kut, Wasit|Two blackouts this week without warning, slow pulse|طحت مرتين بدون ما أحس|HTN|ex-smoker",
"69|F|housewife|Samawah, Muthanna|Dizzy spells and fatigue for a month, pulse noted slow at clinic|دايخة وتعبانة كل يوم|HTN on atenolol and verapamil|non-smoker",
"72|M|retired|Mosul|Sudden fall in the bathroom, unconscious for 20 sec|طحت بالحمام وما أدري شصار|Inferior MI 1 month ago|ex-smoker",
"64|M|merchant|Najaf|Breathlessness and fatigue on walking, recent dizziness|ماكو حيل أمشي|Aortic valve replacement 2 weeks ago|non-smoker",
"80|F|grandmother|Baghdad|Confused and drowsy episodes, family says she 'switches off'|تطفي وترجع|AF on digoxin, CKD|relative gives history"])

X("cvs","sync","Aortic stenosis",[
"74|M|retired engineer|Mansour, Baghdad|Fainted while walking up a hill, chest tightness on effort|من أمشي بالصعود أدوخ|HTN|ex-smoker",
"68|M|shopkeeper|Basra|Breathless and chest pain on effort for months|صدري يضوج من أتعب|Murmur told years ago|non-smoker",
"55|M|teacher|Hilla, Babylon|Dizziness on exertion, bicuspid valve known|من ألعب ويا أحفادي أدوخ|Bicuspid aortic valve|non-smoker",
"79|F|housewife|Ramadi, Anbar|Fatigue and reduced activity, denies chest pain|ما بيها حيل بس|CKD|relative gives history",
"66|M|farmer|Diwaniyah|Exertional syncope once and heart failure symptoms|نفسي ضيج وطحت مرة|Rheumatic fever as child|smoker"])

X("cvs","oed","Deep vein thrombosis",[
"40|F|office worker|Baghdad|Painful swollen left calf for 3 days after 6 h flight|ربلة رجلي متورمة وتوجع|On combined pill|returned from Istanbul",
"65|M|retired|Basra|Swollen right leg since knee surgery 1 week ago|رجلي من العملية منفوخة|Knee replacement|limited mobility",
"30|F|pregnant 32 weeks|Najaf|Left leg swelling and heaviness|رجلي اليسرى ثگيلة ومنفوخة|First pregnancy|non-smoker",
"58|M|shop owner|Kirkuk|Swollen leg and weight loss 2 months|رجلي متورمة وضعفت|Weight loss, poor appetite|smoker",
"25|F|student|Mosul|Second episode of leg clot, had miscarriages|ثاني مرة رجلي تتورم|2 miscarriages|non-smoker"])

# ---------------- Respiratory ----------------
X("resp","cough","Community-acquired pneumonia",[
"45|M|electrician|Baghdad|Fever, productive cough rusty sputum and right chest pain 4 days|أكح وأطلع بلغم لونه زنجاري|Healthy|smoker",
"70|F|housewife|Kut, Wasit|Confusion, fever and cough for 2 days|تخربط وحرارة وكحة|T2DM, HTN|relative gives history",
"32|F|teacher|Najaf|Fever and dry cough, headache and myalgia for 1 week|كحة ناشفة وجسمي مكسر|Healthy|non-smoker",
"60|M|retired|Basra|Fever and cough with breathlessness after influenza|بعد الانفلونزا صار عندي كحة وحرارة|COPD|smoker",
"55|M|alcoholic labourer|Sadr City, Baghdad|Cough with foul sputum after a night drunk and vomiting|بلغمي ريحته خايسة|Alcohol dependence|heavy drinker"])

X("resp","sob","COPD exacerbation",[
"66|M|retired baker|Hilla, Babylon|Worsening breathlessness and green sputum for 3 days|نفسي ضيج وبلغمي أخضر|COPD on inhalers|cigarettes 40 pack-years and hookah",
"71|M|farmer|Diwaniyah|Breathless, wheezy, ankle swelling|أصفر من صدري ورجلي منفوخة|COPD, uses tandoor indoors|smoker",
"60|F|housewife|Amarah, Maysan|Breathlessness worsening in winter, cooks with wood|بالشتا نفسي ما يطلع|COPD from biomass smoke|non-smoker, biomass exposure",
"64|M|retired|Mosul|Breathless and drowsy, morning headache|الصبح راسي يوجعني ونعسان|COPD on home oxygen|smoker still",
"58|M|taxi driver|Baghdad|Breathless after dust storm, ran out of inhalers|بعد العجاج نفسي انگطع|COPD|smoker"])

X("resp","sob","Acute asthma",[
"22|F|student|Baghdad|Wheeze and breathlessness after dust storm|صدري يصفر بعد العجاج|Asthma since childhood|non-smoker",
"30|M|carpenter|Karbala|Night cough and wheeze worse with sawdust|بالليل أكح وصدري يصفر|Allergic rhinitis|non-smoker",
"18|M|student|Basra|Cannot speak full sentences, wheeze, used inhaler 10 times|ما أگدر أكمل الحچي|Asthma, poor adherence|smokes hookah",
"40|F|cleaner|Najaf|Wheeze after cleaning with bleach|من أنظف بالكلور أختنگ|Asthma|non-smoker",
"35|F|nurse|Erbil|Breathlessness after aspirin for headache|من أخذت أسبرين نفسي ضاج|Nasal polyps, asthma|non-smoker"])

X("resp","cough","Pulmonary tuberculosis",[
"35|M|labourer|Sadr City, Baghdad|Cough for 6 weeks, haemoptysis, night sweats and weight loss|كحة شهر ونص وأعرگ بالليل|Contact with cousin on TB treatment|smoker",
"28|F|housewife|Basra|Cough and fever for 2 months, lost 6 kg|ضعفت ستة كيلو وكحة|Crowded home|non-smoker",
"60|M|prisoner released|Baghdad|Cough with blood-streaked sputum, fatigue|أكح دم شوية|Imprisoned 5 y|smoker",
"45|M|diabetic farmer|Diwaniyah|Cough 1 month, poor diabetes control|السكر مخربط وكحة|T2DM poorly controlled|smoker",
"25|M|student|Mosul|Persistent cough and evening fever after returning from displaced camp|حرارة كل عصر وكحة|Lived in displacement camp|non-smoker"])

X("resp","cough","Bronchiectasis",[
"40|F|teacher|Baghdad|Daily large amounts of sputum for years, worse mornings|كل صبح أطلع بلغم هواية|Childhood whooping cough|non-smoker",
"33|M|clerk|Hilla, Babylon|Recurrent chest infections and haemoptysis|كل شهر عندي التهاب بالصدر|Previous TB treated|non-smoker",
"50|F|housewife|Najaf|Cough with foul sputum, finger clubbing noticed|بلغمي ريحته مو زينة|Recurrent sinusitis|non-smoker",
"21|M|student|Basra|Lifelong cough, infertile brother, salty sweat|من صغري أكح|Cystic fibrosis suspected in family|non-smoker",
"60|M|retired|Kirkuk|Cough and breathlessness, recurrent pneumonias in same lobe|نفس المكان كل مرة يلتهب|Childhood measles pneumonia|ex-smoker"])

X("resp","wt","Lung cancer",[
"65|M|retired|Baghdad|Cough for 3 months, haemoptysis, weight loss 8 kg|أكح دم وضعفت|COPD|60 pack-years",
"58|M|oil refinery worker|Basra|Hoarse voice and cough for 2 months|صوتي مبحوح وكحة|Asbestos exposure|smoker",
"70|M|farmer|Diwaniyah|Bone pain in back and weight loss, mild cough|ظهري يوجعني وضعفت|None|hookah and cigarettes",
"55|F|housewife|Mosul|Facial swelling and headache worse bending|وجهي منفوخ|None|passive smoking",
"62|M|tailor|Najaf|Confusion and vomiting with mild cough, family worried|يخربط ويستفرغ|COPD|smoker"])

X("resp","sob","Tuberculous pleural effusion",[
"30|M|labourer|Sadr City, Baghdad|Breathless and right chest pain for 3 weeks, evening fever|جنبي يوجعني ونفسي ضيج|TB contact|smoker",
"25|F|student|Basra|Pleuritic chest pain and fever, weight loss|من أتنفس جنبي يطعن|Crowded dorm|non-smoker",
"40|M|driver|Hilla, Babylon|Breathlessness on lying left side|من أنام على جنب نفسي يضيج|Diabetes|smoker",
"50|M|construction worker|Kirkuk|Fever and breathlessness, chest heaviness|صدري ثگيل|HIV status unknown|smoker",
"35|F|teacher|Najaf|Mild breathlessness, dry cough and weight loss|كحة ناشفة وضعفت|None|non-smoker"])

X("resp","chest","Spontaneous pneumothorax",[
"21|M|tall thin student|Baghdad|Sudden right chest pain and breathlessness at rest|فجأة صدري انطعن ونفسي انگطع|Healthy|smoker",
"25|M|soldier|Tikrit, Salahuddin|Chest pain after lifting, breathless|من شلت شي صدري طگ|Healthy|smoker",
"60|M|retired|Basra|Sudden breathlessness, COPD known|نفسي انگطع مرة وحدة|COPD|smoker",
"30|F|office worker|Erbil|Recurrent chest pain with periods|كل ما تجيني الدورة صدري يوجعني|Endometriosis|non-smoker",
"19|M|student|Mosul|Mild chest discomfort, minimal symptoms|بس صدري يزعجني|Healthy|hookah"])

X("resp","cough","Hydatid cyst of the lung",[
"28|M|shepherd|Rutba, Anbar|Cough and chest pain, coughed salty fluid|أكح وطلع مي مالح|Lives with dogs and sheep|rural",
"35|F|farmer's wife|Diwaniyah|Chronic cough and haemoptysis|أكح من شهور|Raises sheep|rural",
"40|M|butcher|Baghdad|Chest pain and fever|صدري يوجعني وحرارة|Liver hydatid operated 5 y ago|non-smoker",
"18|M|student|Mosul|Incidental chest X-ray finding after mild cough|بس كحة خفيفة|Owns dogs|non-smoker",
"50|M|farmer|Najaf|Itchy rash after coughing bout|بعد الكحة جسمي حكني|Rural|smoker"])

X("resp","sob","Interstitial lung disease",[
"60|M|retired factory worker|Baghdad|Progressive breathlessness 1 year, dry cough|نفسي يقل سنة بعد سنة|Asbestos? unsure|ex-smoker",
"50|F|housewife|Najaf|Breathless, joint pains and stiff hands|إيدي مشدودة ونفسي ضيج|Rheumatoid arthritis|non-smoker",
"45|M|bird keeper|Karbala|Breathless and cough worse when cleaning pigeons|من أنظف الطيور أختنگ|Keeps pigeons|non-smoker",
"65|M|retired|Basra|Breathless on amiodarone for 2 years|نفسي ضاج من الدوا|AF on amiodarone|ex-smoker",
"55|F|teacher|Erbil|Fatigue and breathless, skin tight on face|جلدي مشدود|Raynaud's|non-smoker"])

X("resp","fev","Aspiration pneumonia",[
"75|M|retired|Baghdad|Fever and cough after choking on food, post-stroke|بعد ما شرگ بالأكل صار حرارة|Stroke 2 months ago|relative gives history",
"80|F|grandmother|Najaf|Fever and drowsy, coughing while drinking|تشرگ بالمي|Dementia|relative gives history",
"50|M|alcoholic|Basra|Fever after drinking binge and vomiting|بعد الشرب استفرغت وصار حرارة|Alcoholism|smoker",
"35|M|epileptic|Hilla, Babylon|Fever and cough after a seizure|بعد النوبة صار كحة|Epilepsy|non-smoker",
"68|M|retired|Mosul|Cough and fever, difficulty swallowing for months|البلع صعب وكحة|Weight loss|smoker"])

X("resp","fev","Influenza pneumonia",[
"40|M|teacher|Baghdad|Fever, myalgia, cough and breathlessness in winter|جسمي مكسر وحرارة وكحة|Healthy|non-smoker",
"65|F|housewife|Kut, Wasit|Fever and breathless, diabetic|حرارة ونفسي ضيج|T2DM|non-smoker",
"30|F|pregnant 28 weeks|Basra|Fever and cough, breathless|حامل وصار عندي حرارة|Pregnant|non-smoker",
"70|M|retired|Mosul|Fever and confusion, COPD|يخربط وحرارة|COPD|smoker",
"25|M|soldier|Ramadi, Anbar|Fever outbreak in barracks|بالمعسكر كلنا حرارة|Healthy|smoker"])
