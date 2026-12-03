# Cases built around the Iraqi ward dictionary (hx/dict.json): the lay words are real
# patient phrases from the dictionary, matched to the patient's region.
# Format per variant: "age|sex|job|place|story (English)|patient lay words (Iraqi)|background PMH/drugs/FH|social"
# Variant order sets difficulty: 1-2 easy, 3-4 medium, 5 hard.
D = []
def X(sp, cc, dx, vs): D.append((sp, cc, dx, vs))

# ---------------- Cardiology ----------------
X("cvs","sync","Vasovagal syncope",[
"19|F|university student|Adhamiya, Baghdad|Fainted while standing in a hot crowded exam hall after skipping breakfast; felt hot and nauseated and her vision went grey before falling; awake again within seconds|غشيت وراحت عليّ، گبلها دخت وعيوني صارت تغوش|No previous illness; fainted once before at a blood test|non-smoker, sleeping 4-5 h a night before exams",
"24|M|soldier|Kut, Wasit|Collapsed during a long morning parade in the sun after standing for 2 h; sweaty and pale beforehand, recovered quickly lying flat|وگعت من طولي، الدنيا اسودّت گدام عيوني وعرگت|Healthy, no medicines|10 cigarettes/day",
"32|F|teacher|Hilla, Babylon|Two faints in a month, both while having blood taken; colleagues saw a few brief jerks of the arms during the second one|من أشوف دم أغشى، وگالولي إيدي چانت ترجف شوية|Iron deficiency treated last year|non-smoker",
"45|M|grocer|Zubair, Basra|Fainted in the bathroom at night while straining at stool; felt sick and warm first, normal again within a minute; worried it is his heart|غشيت بالحمام، گبلها گلبي حام وطلع عرگ بارد|Mild hypertension on amlodipine; father had a pacemaker at 70|hookah daily",
"18|F|secondary-school student|Ramadi, Anbar|Collapsed at a wedding after long standing in the heat while fasting; her mother saw brief limb twitching; no tongue biting, no confusion afterwards|البنية وگعت بالعرس ودايخة، وأمها تگول جسمها ارتعش|No illness; menstruating that day|relative gives history"])

X("cvs","diz","Postural hypotension from antihypertensives and diuretics",[
"74|M|retired railway worker|Karrada, Baghdad|Light-headed every time he stands up for 2 weeks, since his doctor added a second blood-pressure tablet; nearly fell twice|من أگعد أدوخ، ضغطي نازل وراسي يفتر|HTN on amlodipine, bisoprolol added 2 weeks ago; BPH on tamsulosin|ex-smoker",
"69|F|housewife|Kufa, Najaf|Dizzy and unsteady on standing for 10 days, worse in the heat; taking furosemide for ankle swelling plus her usual pills|من أوگف الدنيا تدور بيّه، وأحس راح أوگع|HTN, heart failure; furosemide dose doubled 2 weeks ago|non-smoker",
"81|M|retired farmer|Shatra, Dhi Qar|Fell at night going to the toilet; feels faint whenever he gets up; his daughter says he drinks little water in summer|مچتول وما بيه حيل، ومن يگعد يدوخ|T2DM, HTN on enalapril and hydrochlorothiazide, Parkinson disease|relative gives history",
"66|M|retired officer|Baqubah, Diyala|Dimming of vision and weakness on standing, especially after meals, for a month; his home BP readings drop when he stands|ضغطي ينزل بعد الأكل ويعتم نظري|T2DM 20 y with neuropathy on insulin; prazosin started for his prostate|ex-smoker, 30 pack-years",
"77|F|widow|Tal Afar, Nineveh|Relatives report two falls and morning confusion on getting up; she only says her head turns; takes many tablets from different doctors|دوران راس من أقوم، وما أعرف شنو الحبوب كلها|HTN, AF on warfarin, depression on an antidepressant|relative gives history"])

X("cvs","sob","Tuberculous pericardial effusion",[
"34|M|bakery worker|Sadr City, Baghdad|Breathlessness and chest heaviness worsening over 6 weeks, low-grade evening fever, night sweats and weight loss; now cannot lie flat|نهتة تزيد يوم عن يوم، وحرارة باطنية بالليل وعرگ|Brother treated for pulmonary TB last year|15 cigarettes/day",
"41|F|seamstress|Nasiriyah, Dhi Qar|Leg and abdominal swelling, breathlessness on minimal effort and dull chest pain for 2 months; fevers and poor appetite|فحطانة، وبطني ورجلي منفوخة، وما عندي نفس آكل|Neighbour with TB, frequent visits|non-smoker, crowded house",
"28|M|construction worker|Fallujah, Anbar|Chest pain eased by leaning forward 3 weeks ago, now increasing breathlessness and palpitations; feverish|صدري يوجعني ويخف من أنحني، وهسه ضيق نفس|Chronic cough never investigated|hookah daily",
"56|M|farmer|Diwaniyah|Fatigue, weight loss and abdominal swelling for 3 months with mild exertional breathlessness; a local clinic treated him for a liver problem|جسمي مدردم وتعبان، وگالولي كبدك|T2DM on metformin|ex-smoker; drinks raw milk from his cows",
"23|F|university student|Amarah, Maysan|Light-headedness and fast heartbeat for 2 weeks with dry cough and evening fever; her family put it down to nerves|گلبي يدگ وأحس راح يغمى عليّ، وأهلي يگولون أعصابچ|No known illness|non-smoker"])

# ---------------- Respiratory ----------------
X("resp","cough","Lung abscess",[
"48|M|unemployed|Shula, Baghdad|Cough with large amounts of foul-smelling sputum for 3 weeks, fever and night sweats; heavy drinking episodes with blackouts|أگح بلغم هواي وريحته تكتل، وحرارة|Many rotten teeth|alcohol most days, 25 pack-years",
"60|M|retired driver|Zubair, Basra|Fever and cough for 2 weeks, now coughing up a cupful of foul pus every morning; had a stroke 6 months ago with swallowing difficulty|يگحط ويطلع بلغم مثل الجراحة وريحته كريهة|Ischaemic stroke with dysphagia, HTN|ex-smoker; relative gives history",
"37|M|mechanic|Hit, Anbar|Dry cough then purulent sputum and right-sided chest pain since a seizure a month ago; fevers and weight loss|قحّة وبلغم، وجنبي الأيمن يوجعني|Epilepsy, stopped carbamazepine|20 cigarettes/day",
"52|F|housewife|Kut, Wasit|Persistent fever and productive cough for 4 weeks despite two courses of antibiotics; occasional streaks of blood|گحة وياها نخامة بيها خيوط دم، وما طابت بالكبسول|Poorly controlled T2DM|non-smoker",
"45|M|labourer|Qurna, Basra|Low-grade fever, tiredness and weight loss for 6 weeks; little cough but bad breath; neighbours think it is TB|مچتول وحرارة باطنية، وحلگي ريحته مو زينة|Dental abscess treated at home 2 months ago|alcohol at weekends, chews tobacco"])

X("resp","fev","Empyema complicating pneumonia",[
"57|M|taxi driver|Dora, Baghdad|Treated at home for pneumonia 2 weeks ago; fever came back with sharp right chest pain on breathing and breathlessness|جنبي يوجعني من أتنفس، والصخونة رجعت|T2DM on metformin|30 pack-years",
"63|M|retired farmer|Samawah, Muthanna|Fever with rigors, cough and left chest pain for 10 days; worse despite injections at a private clinic|نفضة وبردية، وجنبي اليسار يگطعني|COPD, HTN|hookah for 40 y; relative gives history",
"42|F|nurse|Karbala|Spiking fevers and night sweats since a chest infection 3 weeks ago; dull chest ache and poor appetite|حرارة تصعد وتنزل، وعرگ بالليل|No chronic illness|non-smoker",
"70|M|retired teacher|Hamdaniya, Nineveh|Two weeks of fever, weight loss and right chest heaviness; breathless on stairs; a clinic told him there is water on the lung|صدري ثقيل، وقالولي مي على الرئة|Ischaemic heart disease with a stent, on aspirin|ex-smoker",
"35|M|labourer|Abu Ghraib, Baghdad|Vague chest discomfort, fevers and weight loss for a month after vomiting while drunk|حيلي مهدود وصخونة، وصدري ثگيل|Alcohol dependence|drinks daily, 15 pack-years"])

X("resp","wt","Obstructive sleep apnoea",[
"46|M|government employee|Mansour, Baghdad|Daytime sleepiness for a year; falls asleep at his desk and once while driving; his wife reports loud snoring and pauses in breathing|نعسان طول النهار، ومرتي تگول أشخر بقوة ويوگف نفسي|Obesity (BMI 38), HTN|non-smoker; 5 cups of tea a day",
"52|M|truck driver|Abu al-Khaseeb, Basra|Morning headaches and tiredness despite long sleep; nearly crashed his truck twice; wakes up gasping at night|أفز من نومي مختنگ، وراسي يوجعني الصبح|T2DM, poorly controlled HTN|20 cigarettes/day",
"58|F|housewife|Hilla, Babylon|Fatigue, poor concentration and weight gain; wakes several times to pass urine; her husband sleeps in another room because of her snoring|تعبانة دايماً، وشخيري يزعجهم|Hypothyroidism on levothyroxine, obesity|non-smoker",
"39|M|shopkeeper|Kirkuk|Irritability and poor concentration; family say he stops breathing in his sleep; uses energy drinks to stay awake|عصبي وما أركز، وأشرب مشروبات طاقة حتى أصحى|Obesity, reflux|hookah daily",
"61|M|retired soldier|Ramadi, Anbar|Treated for resistant hypertension on 4 drugs; tired all day; thick neck; wakes at night to pass urine|ضغطي ما ينزل، وتعبان، وأگعد بالليل أبول|HTN on 4 drugs, AF|ex-smoker"])

# ---------------- GI & liver ----------------
X("gi","abd","Acute calculous cholecystitis",[
"44|F|housewife|Kadhimiya, Baghdad|Constant right upper abdominal pain for 2 days after a fatty dinner, radiating to the right shoulder, with vomiting and fever|المرارة طاگة، والوجع يضرب لچتفي، وأستفرغ|Obesity, 4 children; shorter similar attacks before|non-smoker",
"52|F|teacher|Amarah, Maysan|Severe pain under the right ribs since yesterday with nausea and shivering; cannot take a deep breath|چبدي يوجعني، وگلبي يحوم، ونفضة|Gallstones on ultrasound, refused surgery|non-smoker",
"39|F|nurse|Ramadi, Anbar|Epigastric pain that moved to the right side over 24 h, with fever; no relief from an antispasmodic injection|وجع بفم المعدة صار باليمين، وصخونة|T2DM on metformin, combined oral contraceptive|non-smoker",
"66|M|retired engineer|Tal Afar, Nineveh|Fever and right upper abdominal discomfort for 3 days with mild nausea; pain not severe|بطني من فوق تثقل عليّ، وسخونة|T2DM on insulin, CKD stage 3|ex-smoker",
"71|F|widow|Shamiya, Diwaniyah|Her son reports confusion and fever, poor appetite and vomiting for 2 days; she flinches when her right upper abdomen is pressed|أمي مسطورة وما تاكل، وتزوع|HTN, dementia|relative gives history"])

X("gi","abd","Perforated duodenal ulcer",[
"38|M|porter|Sadr City, Baghdad|Sudden severe epigastric pain 3 h ago spreading over the whole abdomen; lies still because any movement makes it worse|بطني تگطعني فجأة، كأن سچينة|Months of night-time hunger pain relieved by food|30 cigarettes/day",
"55|M|bricklayer|Nasiriyah, Dhi Qar|Two weeks of painkiller injections and tablets for back pain; sudden abdominal pain this morning with vomiting|ضربوني إبرة خبط هواي، وهسه بطني محجرة وأزوع|Chronic back pain|hookah, 20 pack-years",
"47|M|taxi driver|Kut, Wasit|Burning epigastric pain for months, worse at night; today sudden agonising pain, now also felt at the shoulder tip|معدتي قارصة من زمان، واليوم الوجع انفجر وصار بچتفي|H. pylori found last year, did not finish treatment|20 cigarettes/day",
"68|M|retired clerk|Karrada, Baghdad|One day of abdominal pain and distension, less dramatic pain, feels faint; on steroids for COPD|بطني منفوخة ووجع، وأدوخ|COPD on prednisolone, aspirin after a stent|ex-smoker",
"29|M|security guard|Fallujah, Anbar|Brought from a night shift with severe abdominal pain after drinking alcohol and taking diclofenac for a headache|وجع شديد بالبطن، وما أگدر أتحرك|Untreated dyspepsia|alcohol at weekends, smokes"])

X("gi","jau","Hepatic encephalopathy in decompensated cirrhosis",[
"62|M|retired clerk|Hilla, Babylon|His son reports 3 days of drowsiness, confusion and sleeping by day, awake at night; constipated for 4 days|أبوي مخربط من الكبد، ينام بالنهار ويصحى بالليل|HCV cirrhosis, previous variceal bleed, on propranolol|relative gives history",
"57|F|housewife|Qurna, Basra|Increasing yellowness and confusion for a week; her daughter noticed shaking hands; abdomen getting bigger|أمي صايرة صفرة ومچبودة، وبطنها تكبر|HBV cirrhosis diagnosed 2 y ago, missed follow-up|relative gives history",
"49|M|driver|Baqubah, Diyala|Confused since passing black stools 2 days ago; his wife says he is slow and forgetful|خروجه صار أسود مثل القير، وبعدها صار يهذي|HCV cirrhosis; cupping several times in the past|relative gives history",
"66|M|farmer|Diwaniyah|Drowsy and irritable since starting water tablets for abdominal swelling; eating little; feverish|بطنه بيها مي، ومن أخذ الحب صار ما يحچي عدل|Cirrhosis of unknown cause, T2DM|relative gives history; drinks raw milk",
"54|M|merchant|Bashiqa, Nineveh|Subtle personality change, poor sleep and worsening handwriting over a month; eyes sometimes yellow|صاير عصبي وما أنام، وخطي تخربط|Fatty liver disease, obesity, T2DM|non-smoker"])

X("gi","abd","Duodenal ulcer associated with H. pylori",[
"35|M|teacher|Kadhimiya, Baghdad|Burning epigastric pain for 3 months, worse when hungry and at 2 am, relieved by food and antacid|بطني خاوية تحرگني، وأگعد بالليل من الوجع|None|15 cigarettes/day, strong tea",
"42|M|police officer|Abu al-Khaseeb, Basra|Recurrent epigastric pain relieved by eating; two family members treated for a stomach germ; more tired lately|راس معدتي يوجعني من أجوع، وأشرب شراب طباشير|Treated for H. pylori 3 y ago|smokes",
"28|F|pharmacist|Kut, Wasit|Epigastric pain and nausea for 6 weeks; takes ibuprofen for period pain|معدتي توجعني وتلعب نفسي|Dysmenorrhoea treated with NSAIDs|non-smoker",
"51|M|grocer|Hit, Anbar|Upper abdominal pain for 2 months with early fullness and belching; one day his stool was black|معدة قارصة، ومنفوخ، ويوم خروجي صار أسود|T2DM on metformin|hookah daily",
"60|M|retired officer|Kirkuk|Vague epigastric discomfort, 4 kg weight loss and anaemia found at a clinic; takes aspirin daily|دمي ضعيف، ومعدتي ثگيلة|Ischaemic heart disease on aspirin|ex-smoker"])

X("gi","bow","Irritable bowel syndrome",[
"26|F|university student|Mansour, Baghdad|Crampy lower abdominal pain for a year relieved by opening her bowels, alternating loose and hard stools and bloating; worse before exams|القولون هايج، بطني منفوخة ومرة تمشي ومرة يابسة|Anxiety|non-smoker",
"31|M|bank clerk|Kufa, Najaf|Bloating and urgency after breakfast for 8 months; no blood; stable weight|بطني منفوخة طبل، وأركض للحمام الصبح|None|smokes",
"38|F|teacher|Nasiriyah, Dhi Qar|Lower abdominal pain and constipation with mucus for 2 years; many tests normal|بطني يابسة ومقروضة، وأحياناً يطلع مخاط|Hypothyroidism|non-smoker",
"24|M|soldier|Tal Afar, Nineveh|Episodes of diarrhoea and colicky pain on stressful duty days, never at night|وجع قراص، وبطني سايبة من أتضايق|None|10 cigarettes/day",
"45|F|housewife|Karbala|Bloating and change in bowel habit for 6 months; worried about cancer because her aunt had colon cancer|منفوخة، وخايفة من ذاك المرض|Aunt with colon cancer at 70|non-smoker"])

X("gi","jau","Drug-induced liver injury (herbal remedies, supplements or medicines)",[
"47|F|housewife|Sadr City, Baghdad|Yellow eyes and dark urine for a week after drinking a herbal weight-loss mixture from the herbalist for a month|صرت صفرة وبولي مثل الچاي من شربت خلطة العطار|Obesity|non-smoker",
"55|M|grocer|Zubair, Basra|Jaundice, itching and fatigue for 10 days; takes herbal capsules for joint pain and kidney cleansing|مچبود وجسمي يحكني، وآخذ أعشاب للمفاصل|Osteoarthritis of the knees|hookah",
"36|M|gym trainer|Mansour, Baghdad|Nausea, right upper abdominal discomfort and yellow eyes; uses muscle-building pills and supplements|نفسي لايعة وعيوني صفرة، وآخذ مكملات للعضلات|None|non-smoker",
"62|F|retired teacher|Hilla, Babylon|Fatigue and yellow skin; started TB-prevention tablets 6 weeks ago and also drinks turmeric and herbal tea for her diabetes|تعبانة وصفرة، وآخذ حب السل وكركم|T2DM, treatment for latent TB|non-smoker",
"29|F|housewife|Fallujah, Anbar|Jaundice and abdominal pain 5 weeks after delivery; drank asafoetida and herbs for colic and cleansing after the birth|صفار وبطني يوجعني، وشربت حلتيتة وأعشاب بعد الولادة|Delivery 5 weeks ago|non-smoker"])

# ---------------- Renal ----------------
X("renal","uri","Acute bacterial prostatitis",[
"48|M|taxi driver|Sadr City, Baghdad|Fever, burning urine and pain between the legs for 3 days; difficulty starting the stream|حرگة بالبول وصخونة، ووجع من تحت|None|20 cigarettes/day",
"55|M|farmer|Amarah, Maysan|Rigors, frequent painful urination and pain on sitting for 4 days|نفضة، وحرقة بالبول، وأگعد بصعوبة|T2DM|hookah",
"39|M|engineer|Karbala|Low back and perineal ache with fever and painful ejaculation for a week, 2 weeks after surgery with a urinary catheter|ظهري من تحت يوجعني، وصخونة|Hernia repair 2 weeks ago with a catheter|non-smoker",
"62|M|retired clerk|Kirkuk|Unable to pass urine since the morning, fever and lower abdominal pain after 5 days of frequency|حصر بول وصخونة|Prostate symptoms for years|ex-smoker",
"44|M|soldier|Hit, Anbar|Malaise, fever and muscle aches with few urinary complaints at first; now dribbling and discomfort|مكسّر وحرارة، وبولي يقطّر|None|smokes"])

# ---------------- Endocrine ----------------
X("endo","weak","Hypocalcaemia from hypoparathyroidism after thyroidectomy",[
"38|F|teacher|Karrada, Baghdad|Tingling around the mouth and fingers and hand cramps 2 days after a total thyroidectomy|حول حلگي ينمّل، وإيدي تتشنج مثل مخلب الطير|Multinodular goitre, total thyroidectomy|non-smoker",
"45|F|housewife|Zubair, Basra|Numbness of hands and feet and muscle cramps for weeks; thyroid surgery 3 months ago and she stopped her calcium tablets|تنمّل بإيدي ورجلي، وعصبة بالعضلات|Thyroidectomy for Graves disease|non-smoker",
"33|F|nurse|Kufa, Najaf|Anxiety, palpitations and tingling a week after neck surgery; she thought it was panic|مخترعة وگلبي يدگ، وأصابعي خدرانة|Thyroidectomy for papillary cancer|non-smoker",
"52|F|seamstress|Hamdaniya, Nineveh|Fatigue, muscle cramps and one convulsion; old neck scar from a goitre operation years ago|تعبانة وعضلاتي تتشنج، وصارتلي نوبة|Thyroidectomy 10 y ago, irregular follow-up|non-smoker",
"60|F|widow|Shatra, Dhi Qar|Her daughter reports confusion and stiff hands after a week of diarrhoea; old thyroid operation|أمي مخربطة وإيديها متخشبة|Thyroidectomy, chronic diarrhoea|relative gives history"])

X("endo","poly","Central diabetes insipidus",[
"27|M|delivery motorcyclist|Sadr City, Baghdad|Passing huge volumes of dilute urine and very thirsty since a road accident with head injury 3 weeks ago|أبول مي هواي وعطشان طول الوقت من صار الحادث|Head injury with brief loss of consciousness|smokes",
"34|F|teacher|Hilla, Babylon|Gets up 4-5 times a night to pass urine and drinks 6 litres a day for 2 months; glucose normal at a clinic|أگعد بالليل أبول هواي، وريگي ناشف|None|non-smoker",
"41|M|soldier|Ramadi, Anbar|Thirst and frequent urination since surgery for a pituitary tumour a month ago|عطشان، ونشفان ريق، وأبول كل ساعة|Pituitary surgery 1 month ago|ex-smoker",
"19|M|student|Abu al-Khaseeb, Basra|Thirst, frequent urination and headaches; his mother notes he drinks from the tap at night; losing weight|عطشان هواي ونشفان ريق، وراسي يوجعني|None|non-smoker",
"55|F|housewife|Kut, Wasit|Excessive urination and thirst for 3 months with headaches and blurring of side vision|أبول هواي، وراسي يوجعني، ونظري يغوش|Breast cancer treated 4 y ago|non-smoker"])

X("endo","weak","Painful diabetic peripheral neuropathy",[
"58|M|retired clerk|Adhamiya, Baghdad|Burning feet worse at night for 6 months, numbness in a stocking pattern, cannot bear the bed sheets touching them|رجليني تحرگني بالليل وخدرانة|T2DM 15 y, poorly controlled|ex-smoker",
"62|F|housewife|Nasiriyah, Dhi Qar|Pins and needles and pain in both feet, unsteady in the dark|نمل يمشي برجليني، وما أگدر أمشي بالظلمة|T2DM on insulin, HTN|non-smoker",
"49|M|taxi driver|Kirkuk|Tingling feet for a year; recently a painless blister on the sole from tight shoes|رجلي مخدرة، وطلعت حبة ما أحس بيها|T2DM 10 y|20 cigarettes/day",
"55|M|teacher|Fallujah, Anbar|Thigh pain and weakness getting up from a chair with weight loss; poorly controlled diabetes|رجليني توجعني وضعيفة، ووزني نازل|T2DM on a sulfonylurea|non-smoker",
"67|F|widow|Karbala|Falls and burning feet; on metformin for 20 years|أوگع، ورجليني تحرگني|T2DM on metformin 20 y|non-smoker"])

X("endo","lump","Multinodular goitre with compressive symptoms",[
"48|F|housewife|Hilla, Babylon|Neck swelling for years, now bigger, with difficulty swallowing solids and breathlessness lying flat|رگبتي منفوخة، واللگمة توگف|Mother had a goitre|non-smoker",
"55|F|teacher|Amarah, Maysan|Hoarse voice and a neck lump that has grown over 2 years|تضخم بالغدة، وصوتي صار مبحوح|None|non-smoker",
"39|F|seamstress|Bashiqa, Nineveh|Neck swelling with recent palpitations and weight loss|رقبتي منفوخة، وقلبي يدق، ووزني نازل|Grew up in a village in the mountains|non-smoker",
"62|F|widow|Dora, Baghdad|Noisy breathing at night and a choking feeling; long-standing neck mass|أختنگ بالليل، والجوتر عندي من زمان|HTN|non-smoker",
"45|M|farmer|Diwaniyah|Neck heaviness, dry cough and change in voice; ignored a lump for 5 years|رگبتي ثگيلة، وگحة يابسة|None|smokes"])

# ---------------- Neurology ----------------
X("neuro","diz","Benign paroxysmal positional vertigo",[
"54|F|housewife|Karrada, Baghdad|Brief spinning lasting seconds when turning in bed or looking up, with nausea, for a week|الدنيا تدور من أتقلب بالفراش|HTN|non-smoker",
"61|F|retired teacher|Qurna, Basra|Attacks of room-spinning when lying down or bending to pray|دوخة من أسجد وأگعد، والدنيا تلف|Osteoporosis|non-smoker",
"47|M|mechanic|Ramadi, Anbar|Dizziness on looking up under cars, lasting under a minute; vomited once|من أباوع لفوگ أدوخ، ويقذف|Minor head injury a month ago|smokes",
"68|M|retired clerk|Tal Afar, Nineveh|Unsteadiness and falls; spinning when he gets out of bed|دوران راس من أقوم من الفراش|T2DM, HTN|ex-smoker",
"39|F|nurse|Kufa, Najaf|Recurrent dizzy spells for months, anxious; spells come on when she turns her head|دوخة وتلعب نفسي من أدوّر راسي|Migraine|non-smoker"])

X("neuro","back","Lumbar disc prolapse with sciatica",[
"38|M|porter|Sadr City, Baghdad|Low back pain shooting down the back of the left leg to the foot after lifting a heavy sack 5 days ago, worse on coughing|عرق النسا، ظهري طگ والوجع ينزل لرجلي|None|smokes",
"44|F|teacher|Kufa, Najaf|Back pain with numbness of the outer foot for 3 weeks|ديسك، ورجلي خدرانة من برة|Obesity|non-smoker",
"51|M|truck driver|Zubair, Basra|Back and right leg pain for a month, now weakness lifting the foot|ظهري مفروك، ورجلي ما ترفع زين|None|smokes",
"35|M|nurse|Hamdaniya, Nineveh|Back pain going down both legs and difficulty passing urine since yesterday|ظهري يوجعني لرجلي الثنتين، وبولي ما يطلع زين|Previous disc prolapse|non-smoker",
"29|F|housewife|Hit, Anbar|Buttock and leg pain since childbirth; a traditional healer gave her vigorous massage|وجع الورك ينزل لرجلي، وسوولي تمريخ|Delivery 2 months ago|non-smoker"])

X("neuro","weak","Carpal tunnel syndrome",[
"45|F|seamstress|Hilla, Babylon|Numbness and tingling of the thumb and first fingers at night for 3 months; shakes her hand to relieve it|أصابعي تخدر بالليل، وأنفض إيدي|None|non-smoker",
"52|F|housewife|Abu al-Khaseeb, Basra|Burning hand pain at night and dropping cups|إيدي تحرگني بالليل، ويوگع مني الگلاص|Hypothyroidism|non-smoker",
"38|F|teacher|Mansour, Baghdad|30 weeks pregnant with tingling in both hands|إيديني تنمّل الثنتين|Pregnancy|non-smoker",
"58|M|carpenter|Tal Afar, Nineveh|Weak thumb grip and wasting at the base of the thumb|خدران بإيدي، وصارت ضعيفة|T2DM|smokes",
"49|F|housewife|Karbala|Hand numbness on waking and morning stiffness of the fingers|ميتة إيدي الصبح، وأصابعي تخدر|Rheumatoid arthritis on methotrexate|non-smoker"])

# ---------------- Haematology ----------------
X("haem","head","Polycythaemia vera",[
"58|M|retired officer|Karrada, Baghdad|Headaches, red face and itching after hot showers for months|وجهي مدموم، وجسمي يحكني بعد الحمام|HTN|ex-smoker",
"62|M|farmer|Diwaniyah|Dizziness, burning red fingers and toes, and headaches|دوخة، وأصابعي حمر وتحرگ|None|hookah",
"55|F|teacher|Bashiqa, Nineveh|Fatigue, blurred vision and itching; a clinic told her that her blood is thick|قالولي دمي ثخين، وعيوني تغوش|None|non-smoker",
"67|M|retired clerk|Qurna, Basra|Fullness in the left upper abdomen, weight loss and a recent gout attack|بطني من يسار ثگيلة، وجاني داء الملوك|Gout|ex-smoker",
"49|M|engineer|Fallujah, Anbar|Painful swollen left leg and headaches; no recent travel or surgery|رجلي مورمة وحارة، وراسي يوجعني|None|smokes"])

X("haem","lump","Diffuse large B-cell lymphoma",[
"52|M|shopkeeper|Sadr City, Baghdad|Painless neck lump growing fast over a month, with night sweats and weight loss|ولايس برگبتي تكبر، وأعرگ بالليل|None|smokes",
"60|F|housewife|Nasiriyah, Dhi Qar|Lumps in the armpit and groin, fevers and fatigue|غدد منفوخة، وحرارة، وتعبانة|HCV positive|non-smoker",
"45|M|soldier|Kirkuk|Abdominal fullness and back pain with weight loss; a neck lump noticed later|بطني ثگيلة، ووزني نازل|None|smokes",
"68|M|retired clerk|Ramadi, Anbar|Fever for 6 weeks with sweats, no obvious lumps; treated twice for typhoid|حرارة من شهر ونص، وگالوا تيفوئيد|T2DM|ex-smoker",
"39|F|teacher|Kut, Wasit|Swelling of the face and neck and breathlessness lying down|وجهي ورگبتي منفوخة، وأختنگ من أنام|None|non-smoker"])

# ---------------- Infectious diseases ----------------
X("id","seiz","Tetanus",[
"45|M|farmer|Shamiya, Diwaniyah|Jaw stiffness and trouble opening the mouth for 2 days with painful spasms; stepped on a rusty nail 10 days ago|حنكي مگفل وما أگدر أفتح حلگي، وجسمي يتخشب|No adult vaccination|smokes",
"60|M|gardener|Zubair, Basra|Neck stiffness and back spasms set off by noise; thorn wound on the hand last week|رگبتي متخشبة، وظهري يتشنج من أسمع صوت|T2DM|hookah",
"33|M|construction worker|Fallujah, Anbar|Difficulty swallowing and muscle spasms after a deep cut dressed by a local healer|بلعي صعب، وعضلاتي تتشنج|Wound dressed with soil and herbs by a healer|smokes",
"52|F|housewife|Amarah, Maysan|Rigid abdomen and arching back spasms; injured by a cow's horn 2 weeks ago|بطني يابسة، وظهري يتقوس|Never vaccinated|non-smoker",
"70|M|retired clerk|Kirkuk|Long-standing leg ulcer; now trouble chewing, and the family noticed a fixed smile|ما يگدر يمضغ، ووجهه مشدود|Diabetic foot ulcer|relative gives history"])

X("id","fev","Measles in an unvaccinated adult",[
"19|M|university student|Sadr City, Baghdad|Fever, cough, red eyes and runny nose for 4 days, now a red rash starting on the face and spreading down|حرارة وعيوني حمر، وطلع طفح من وجهي|Missed childhood vaccines|non-smoker",
"22|F|housewife|Abu al-Khaseeb, Basra|Fever and rash after her sister's children were ill with the same|صخونة وحبوب حمر، وجهال أختي نفس الشي|Not vaccinated|non-smoker",
"25|M|soldier|Ramadi, Anbar|Fever and cough, then breathlessness as the rash fades|حرارة وقحّة ونهجة|Not vaccinated|smokes",
"18|F|student|Kut, Wasit|Fever and diarrhoea with a rash; white spots inside the mouth|حرارة وبطني تمشي، وحلگي بي حبوب بيض|Not vaccinated|non-smoker",
"28|F|teacher|Hilla, Babylon|20 weeks pregnant with fever and rash after an outbreak at her school|حامل، وطلعلي طفح وحرارة|Pregnancy, vaccination history unknown|non-smoker"])

X("id","fev","Mumps with complications (orchitis or pancreatitis)",[
"21|M|university student|Adhamiya, Baghdad|Swelling in front of both ears for 5 days, then a painful swollen right testicle and fever|أبو كعب، وهسه خصيتي منفوخة وتوجعني|Not vaccinated|non-smoker",
"24|M|labourer|Nasiriyah, Dhi Qar|Fever and testicular pain; swollen jaw last week|أبو دغيم الأسبوع الفات، وهسه وجع من تحت|None|smokes",
"19|M|soldier|Hamdaniya, Nineveh|Fever, headache and painful swelling at the angle of the jaw; colleagues in the barracks ill too|حنكي منفوخ ويوجعني، وسخونة|None|smokes",
"27|M|teacher|Karbala|Lower abdominal and testicular pain with fever; mild cheek swelling he ignored|وجع بالخصية وحرارة|None|non-smoker",
"30|M|engineer|Fallujah, Anbar|Fever, vomiting and upper abdominal pain during a mumps outbreak in his family|نكاف، وهسه بطني توجعني وأقذف|None|non-smoker"])

X("id","fev","Varicella pneumonia in an adult",[
"32|M|taxi driver|Dora, Baghdad|Itchy blistering rash for 4 days caught from his son, now fever, cough and breathlessness|أبو خريون من ابني، وهسه نهتة وگحة|None|20 cigarettes/day",
"28|F|teacher|Qurna, Basra|24 weeks pregnant with a chickenpox rash and cough|حامل وطلعلي أبو خريون، وگحة|Pregnancy|non-smoker",
"40|M|farmer|Hit, Anbar|Fever and widespread blisters with chest pain on breathing|حبوب بيها مي بكل جسمي، وصدري يوجعني من أتنفس|None|smokes",
"45|F|housewife|Kufa, Najaf|On steroid tablets for asthma; developed a rash and severe breathlessness|آخذ حب يسمّن للربو، وطلعت حبوب وضيق نفس|Asthma on oral prednisolone|non-smoker",
"36|M|soldier|Kirkuk|Rash crusting over, but now coughing streaks of blood and short of breath|الحبوب نشفت، بس صرت أگح دم|None|smokes"])

X("id","skin","Scabies",[
"35|F|housewife|Sadr City, Baghdad|Intense itching worse at night for 3 weeks; her children and husband are itchy too|جسمي يحكني بالليل، والجهال كلهم نفس الشي|None|non-smoker; crowded house",
"22|M|soldier|Zubair, Basra|Itchy spots between the fingers and on the wrists after staying in the barracks|حكة بين أصابعي، وتزيد بالليل|None|smokes",
"70|F|care-home resident|Karrada, Baghdad|Crusted itchy rash on the hands and trunk; the carers are itchy too|جلدها مقشر ويحكها|Dementia|relative gives history",
"40|M|labourer|Fallujah, Anbar|Itching with pustules from scratching; creams from the pharmacy did nothing|حكة، وطلعت دمامل من الحك|None|smokes",
"29|F|teacher|Hilla, Babylon|Itchy nodules in the armpits and groin, husband also itchy; embarrassed to explain|حكة بأماكن حساسة، وتزيد بالليل|None|non-smoker"])

# ---------------- Rheumatology & bone ----------------
X("rheum","back","Osteoporotic vertebral fracture",[
"72|F|widow|Karrada, Baghdad|Sudden severe mid-back pain after lifting a basket, worse on moving|ظهري طگ من شلت السلة|Postmenopausal, never treated|non-smoker",
"68|F|housewife|Abu al-Khaseeb, Basra|Back pain with loss of height and stooping|ظهري يوجعني، وصرت أنحني|Long-term steroid tablets for asthma|non-smoker",
"75|M|retired clerk|Tal Afar, Nineveh|Back pain after a minor fall; on steroids for COPD|وقعت وظهري يوجعني|COPD on prednisolone|ex-smoker",
"64|F|teacher|Kut, Wasit|Chronic back ache, thin build, early menopause; takes a high thyroid-tablet dose|ظهري يوجعني من زمان، وگالولي هشاشة عظام|Hypothyroidism on high-dose levothyroxine|non-smoker",
"70|F|widow|Ramadi, Anbar|Back pain with weight loss over 2 months|ظهري يوجعني، ووزني نازل|Previous wrist fracture after a fall|non-smoker"])

X("rheum","back","Osteomalacia from vitamin D deficiency",[
"34|F|housewife|Sadr City, Baghdad|Generalised bone pain and difficulty climbing stairs; fully covered outdoors and rarely in the sun|عظامي كلها توجعني، وما أگدر أصعد الدرج|4 pregnancies, breastfeeding now|non-smoker",
"28|F|teacher|Kufa, Najaf|Pelvic and thigh pain with a waddling walk|وركي يوجعني، وأمشي بصعوبة|Untreated coeliac disease|non-smoker",
"45|F|housewife|Qurna, Basra|Muscle weakness, cramps and tingling|عضلاتي ضعيفة وتتشنج، وبطة رجلي تعصبني|Poor diet|non-smoker",
"60|M|retired clerk|Bashiqa, Nineveh|Bone pain for years; on anti-epileptic tablets long term|عظامي توجعني من سنين|Epilepsy on phenytoin|non-smoker",
"52|F|widow|Amarah, Maysan|Rib pain after a minor coughing fit|ضلعي يوجعني من گحيت|CKD stage 4|non-smoker"])

X("rheum","joint","Frozen shoulder (adhesive capsulitis)",[
"54|F|housewife|Hilla, Babylon|Painful stiff left shoulder for 4 months; cannot comb her hair|كتفي جامد، وما أگدر أمشط شعري|T2DM 10 y|non-smoker",
"58|M|accountant|Karrada, Baghdad|Night pain in the shoulder and restricted movement|كتفي يوجعني بالليل وما يتحرك|T2DM, hypothyroidism|ex-smoker",
"49|F|teacher|Zubair, Basra|Shoulder pain since a minor fall, with worsening stiffness|كتفي من وگعت صار جامد|None|non-smoker",
"61|M|retired clerk|Fallujah, Anbar|Shoulder stiffness after a heart attack and a long hospital stay|كتفي مگفل من رقدت بالمستشفى|Ischaemic heart disease with a stent|ex-smoker",
"56|F|housewife|Kirkuk|Both shoulders stiff, with fatigue and weight gain|كتافي الثنتين جامدة، وتعبانة|Never had thyroid tests|non-smoker"])

X("rheum","skin","Systemic sclerosis",[
"38|F|teacher|Mansour, Baghdad|Fingers turning white then blue in the cold, and tightening skin of the hands for a year|أصابعي تبيض وتزرگ بالبرد، وجلد إيدي مشدود|None|non-smoker",
"45|F|housewife|Abu al-Khaseeb, Basra|Difficulty swallowing and heartburn, with hard skin on the hands and face|اللگمة توگف بصدري، وجلدي يابس|None|non-smoker",
"52|F|seamstress|Hamdaniya, Nineveh|Breathlessness on exertion, dry cough and ulcers on the fingertips|نهجة وقحّة، وأصابعي بيها جروح|Fingers change colour in cold for years|non-smoker",
"41|M|farmer|Diwaniyah|Skin thickening of the arms, stiff joints and weight loss|جلدي صار يابس ومشدود|None|smokes",
"48|F|housewife|Kut, Wasit|Severe headache, very high blood pressure and passing little urine; known skin hardening|ضغطي صاعد وراسي يطگ، وبولي قليل|Systemic sclerosis, no treatment|non-smoker"])
