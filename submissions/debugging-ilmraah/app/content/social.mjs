export const social = {
	slug: "social",
	index: 4,
	version: 1,
	title: "Social Studies|معاشرتی علوم|معاشرتی علوم",
	description:
		"Geography of Pakistan, provinces, maps, history, culture, natural resources and citizenship.|پاکستان کا جغرافیہ، صوبے، نقشے، تاریخ، ثقافت، وسائل اور شہریت۔|پاکستان دا جغرافیہ، صوبے، نقشے، تاریخ، رہتل، وسیلے تے شہریت۔",
	color: "#D97706",
	units: [
		{
			id: "social-u1",
			title: "Pakistan & Provinces|پاکستان اور اس کے صوبے|پاکستان تے صوبے",
			summary:
				"Learn Pakistan's geography, provincial capitals, rivers and national symbols.|پاکستان کا جغرافیہ، صوبائی دارالحکومت اور قومی علامات جانیں۔|پاکستان دے صوبے، دارالحکومت تے قومی نشان جانو۔",
			match: [
				["Punjab|پنجاب|پنجاب", "Lahore|لاہور|لاہور"],
				["Sindh|سندھ|سندھ", "Karachi|کراچی|کراچی"],
				["Balochistan|بلوچستان|بلوچستان", "Quetta|کوئٹہ|کوئٹہ"],
				["Khyber Pakhtunkhwa|خیبر پختونخوا|خیبر پختونخوا", "Peshawar|پشاور|پشاور"],
			],
			lessons: [
				{
					id: "social-u1-l1",
					title: "Geography & Cities|جغرافیہ اور اہم شہر|جغرافیہ تے وڈے شہر",
					summary:
						"Locate Islamabad, Karachi, the Indus River and the Arabian Sea.|اسلام آباد، کراچی، دریائے سندھ اور بحیرہ عرب کی شناخت کریں۔|اسلام آباد، کراچی، دریائے سندھ تے سمندر جانو۔",
					body: "Islamabad is the national capital where Parliament House stands. Karachi is a coastal city in Sindh with a major port on the Arabian Sea. The Indus River flows from the northern mountains down to the Arabian Sea, feeding farms through canals.|اسلام آباد دارالحکومت ہے۔ کراچی سندھ کا ساحلی شہر اور بڑی بندرگاہ ہے۔ دریائے سندھ شمال سے بحیرہ عرب تک بہتا ہے اور نہروں سے کھیتوں کو پانی دیتا ہے۔|اسلام آباد دارالحکومت اے۔ کراچی بڑی بندرگاہ اے۔ دریائے سندھ کھیتاں نوں پانی دیندا اے۔",
					example:
						"Capital → Islamabad | Major Port → Karachi | Longest River → Indus.|دارالحکومت: اسلام آباد | بندرگاہ: کراچی | دریا: سندھ۔|دارالحکومت: اسلام آباد | بندرگاہ: کراچی۔",
					diagram: "pakistan-map",
					tip: "Canals are man-made channels dug from natural rivers to water farms.|نہریں انسان کی بنائی ہوئی ہیں جو دریا سے پانی کھیتوں تک لے جاتی ہیں۔|نہراں کھیتاں تک پانی پہنچاندیاں نیں۔",
					questions: [
						{
							id: "ss1-1",
							type: "mcq",
							prompt: "Which city is the national capital of Pakistan?|پاکستان کا دارالحکومت کون سا شہر ہے؟|پاکستان دا دارالحکومت کیہڑا اے؟",
							options: ["Lahore", "Karachi", "Islamabad", "Quetta"],
							answer: "2",
							explain: "Islamabad is Pakistan's national capital.|اسلام آباد پاکستان کا دارالحکومت ہے۔|اسلام آباد دارالحکومت اے۔",
						},
						{
							id: "ss1-2",
							type: "mcq",
							prompt: "Which sea lies to the south of Pakistan?|پاکستان کے جنوب میں کون سا سمندر ہے؟|پاکستان دے جنوب وچ کیہڑا سمندر اے؟",
							options: ["Red Sea", "Arabian Sea", "Dead Sea", "Black Sea"],
							answer: "1",
							explain: "Pakistan's southern coastline touches the Arabian Sea.|پاکستان کا ساحل بحیرہ عرب سے ملتا ہے۔|بحیرہ عرب پاکستان دے جنوب وچ اے۔",
						},
					],
				},
				{
					id: "social-u1-l2",
					title: "Provinces & Capitals|صوبے اور دارالحکومت|صوبے تے دارالحکومت",
					summary:
						"Match each of Pakistan's four provinces with its capital city.|چاروں صوبوں کو ان کے دارالحکومت سے جوڑیں۔|چارے صوبیاں نوں اوہناں دے دارالحکومت نال جوڑو۔",
					body: "Pakistan has four provinces: Punjab (capital: Lahore), Sindh (capital: Karachi), Balochistan (capital: Quetta), and Khyber Pakhtunkhwa (capital: Peshawar). Each province has rich culture, landscapes and languages.|پاکستان کے چار صوبے ہیں: پنجاب (لاہور)، سندھ (کراچی)، بلوچستان (کوئٹہ) اور خیبر پختونخوا (پشاور)۔|پاکستان دے چار صوبے نیں: پنجاب (لاہور)، سندھ (کراچی)، بلوچستان (کوئٹہ) تے خیبر پختونخوا (پشاور)۔",
					example:
						"Punjab → Lahore | Sindh → Karachi | Balochistan → Quetta | KP → Peshawar.|پنجاب → لاہور | سندھ → کراچی | بلوچستان → کوئٹہ | خیبر پختونخوا → پشاور۔|پنجاب ← لاہور، سندھ ← کراچی۔",
					tip: "Remember Lahore is the heart of Punjab, and Quetta sits in Balochistan's hills.|لاہور پنجاب اور کوئٹہ بلوچستان کا دارالحکومت ہے۔|لاہور پنجاب دا تے کوئٹہ بلوچستان دا اے۔",
					questions: [
						{
							id: "ss1-3",
							type: "mcq",
							prompt: "What is the capital of Balochistan?|بلوچستان کا دارالحکومت کیا ہے؟|بلوچستان دا دارالحکومت کی اے؟",
							options: ["Peshawar", "Quetta", "Karachi", "Multan"],
							answer: "1",
							explain: "Quetta is the capital city of Balochistan.|کوئٹہ بلوچستان کا دارالحکومت ہے۔|کوئٹہ بلوچستان دا دارالحکومت اے۔",
						},
						{
							id: "ss1-4",
							type: "blank",
							prompt: "Capital of Khyber Pakhtunkhwa: ___|خیبر پختونخوا کا دارالحکومت: ___|خیبر پختونخوا دا دارالحکومت: ___",
							answer: "Peshawar",
							explain: "Peshawar is the capital of Khyber Pakhtunkhwa.|پشاور خیبر پختونخوا کا دارالحکومت ہے۔|پشاور دارالحکومت اے۔",
						},
					],
				},
				{
					id: "social-u1-l3",
					title: "National Flag & Landmarks|قومی پرچم اور مشہور مقامات|قومی جھنڈا تے مشہور تھاواں",
					summary:
						"Understand Pakistan's flag colours and famous heritage sites.|قومی پرچم کے حصوں اور مشہور یادگاروں کا تعارف۔|جھنڈے دے حصے تے مشہور یادگاراں جانو۔",
					body: "Pakistan's flag has a dark green field with a white crescent and five-pointed star, plus a white vertical stripe near the pole representing minorities. Famous landmarks include Minar-e-Pakistan (Lahore), Mazar-e-Quaid (Karachi), and Faisal Mosque (Islamabad).|پرچم کا سبز حصہ اکثریت اور سفید پٹی اقلیتوں کی نمائندگی کرتی ہے۔ چاند ترقی اور ستارہ علم کی علامت ہے۔|جھنڈے دا ہرا تے چٹا رنگ، چن تے تارا پاکستان دی پہچان نیں۔",
					example:
						"Minar-e-Pakistan → Lahore | Mazar-e-Quaid → Karachi | Faisal Mosque → Islamabad.|مینار پاکستان: لاہور | مزار قائد: کراچی | فیصل مسجد: اسلام آباد۔|مینار پاکستان: لاہور، فیصل مسجد: اسلام آباد۔",
					diagram: "flag",
					tip: "Respecting the national flag and monuments shows pride in our country.|قومی نشان اور یادگاروں کا احترام اچھی شہریت ہے۔|قومی نشان دی عزت کرو۔",
					questions: [
						{
							id: "ss1-5",
							type: "mcq",
							prompt: "Where is Faisal Mosque located?|فیصل مسجد کس شہر میں ہے؟|فیصل مسجد کیہڑے شہر وچ اے؟",
							options: ["Lahore", "Karachi", "Islamabad", "Peshawar"],
							answer: "2",
							explain: "Faisal Mosque is in Islamabad.|فیصل مسجد اسلام آباد میں واقع ہے۔|فیصل مسجد اسلام آباد وچ اے۔",
						},
						{
							id: "ss1-6",
							type: "mcq",
							prompt: "Where is Minar-e-Pakistan located?|مینار پاکستان کس شہر میں ہے؟|مینار پاکستان کیہڑے شہر وچ اے؟",
							options: ["Lahore", "Quetta", "Karachi", "Multan"],
							answer: "0",
							explain: "Minar-e-Pakistan stands in Greater Iqbal Park, Lahore.|مینار پاکستان لاہور میں ہے۔|مینار پاکستان لاہور وچ اے۔",
						},
					],
				},
			],
		},
		{
			id: "social-u2",
			title: "Maps, Directions & Climate|نقشے، سمتیں اور آب و ہوا|نقشے، پاسے تے آب و ہوا",
			summary:
				"Read north-up maps with confidence and understand Pakistan's weather patterns.|نقشے کی چار سمتیں اور پاکستان کی آب و ہوا سمجھیں۔|نقشے دے چار پاسے تے آب و ہوا سمجھو۔",
			match: [
				["Top of map|نقشے کا اوپر|نقشے دا اُتلا حصہ", "North|شمال|شمال"],
				["Bottom of map|نقشے کا نیچے|نقشے دا تھلواں حصہ", "South|جنوب|جنوب"],
				["Right of map|نقشے کا دایاں|نقشے دا سجا", "East|مشرق|مشرق"],
				["Left of map|نقشے کا بایاں|نقشے دا کھبا", "West|مغرب|مغرب"],
			],
			lessons: [
				{
					id: "social-u2-l1",
					title: "Maps & Compass Directions|نقشے اور سمتیں|نقشے تے پاسے",
					summary:
						"Use North, South, East and West to describe places on a map.|شمال، جنوب، مشرق اور مغرب کے ذریعے راستہ بتائیں۔|چار پاسیاں نال راہ دسو۔",
					body: "On a standard north-up map, North is at the top, South is at the bottom, East is to the right, and West is to the left. Imagine your school in the middle: anything to the right is east, and the way back is west.|معیاری نقشے پر شمال اوپر، جنوب نیچے، مشرق دائیں اور مغرب بائیں ہوتا ہے۔|نقشے تے شمال اُتے، جنوب تھلے، مشرق سجے تے مغرب کھبے ہوندا اے۔",
					example:
						"If a library is east (right) of your school, walk west (left) to return.|دکان مشرق میں ہو تو واپسی مغرب کی طرف ہوگی۔|ہٹی سجے ہووے تے واپسی کھبے ول اے۔",
					diagram: "compass",
					tip: "Remember clockwise from top: North → East → South → West!|گھڑی کی سمت یاد رکھیں: شمال ← مشرق ← جنوب ← مغرب۔|اوپر توں شروع کرو: شمال، مشرق، جنوب، مغرب۔",
					questions: [
						{
							id: "ss2-1",
							type: "mcq",
							prompt: "On a north-up map, which direction is on the right?|نقشے کے دائیں طرف کون سی سمت ہوتی ہے؟|نقشے دے سجے پاسے کیہڑی سمت اے؟",
							options: ["North", "South", "East", "West"],
							answer: "2",
							explain: "East is always on the right of a north-up map.|دائیں جانب مشرق ہوتا ہے۔|سجے پاسے مشرق ہوندا اے۔",
						},
						{
							id: "ss2-2",
							type: "tf",
							prompt: "True or False: West is directly opposite East.|درست یا غلط: مغرب، مشرق کے بالکل مخالف ہے۔|ٹھیک یا غلط: مغرب، مشرق دے الٹ اے۔",
							answer: "true",
							explain: "Yes, North is opposite South and East is opposite West.|جی ہاں، دونوں ایک دوسرے کے مخالف سمت ہیں۔|ہاں جی، دوویں الٹ پاسے نیں۔",
						},
					],
				},
				{
					id: "social-u2-l2",
					title: "Climate Regions|آب و ہوا کے خطے|آب و ہوا دے حصے",
					summary:
						"Learn terms like arid, humid and monsoon that describe Pakistan's climate.|خشک، مرطوب اور مون سون جیسی موسمی اصطلاحات سمجھیں۔|خشک، نمی والا تے مون سون سمجھو۔",
					body: "Pakistan has varied climate zones. Arid areas receive very little rain (like parts of Balochistan and Thar). Humid areas hold lots of moisture in the air (coastal Karachi). Seasonal rainy winds in summer are called monsoon.|پاکستان کے مختلف حصوں میں مختلف آب و ہوا ہے۔ خشک علاقوں میں بارش کم، مرطوب علاقوں میں نمی زیادہ ہوتی ہے۔ گرمیوں کی بارش لانے والی ہوائیں مون سون کہلاتی ہیں۔|پاکستان وچ خشک، نمی والے تے مون سون موسم آؤندے نیں۔",
					example:
						"Arid = very little rain | Humid = moist air | Monsoon = seasonal rainy winds.|خشک = کم بارش | مرطوب = زیادہ نمی | مون سون = بارش والی ہوائیں۔|خشک، مرطوب تے مون سون۔",
					tip: "Northern mountains stay cold in winter with heavy snowfall!|شمالی پہاڑوں میں سردیوں میں برف باری ہوتی ہے۔|اتلے پہاڑاں وچ برف پیندی اے۔",
					questions: [
						{
							id: "ss2-3",
							type: "mcq",
							prompt: "What are seasonal rainy winds called?|موسمی بارش لانے والی ہواؤں کو کیا کہتے ہیں؟|مینہ لیاؤن والیاں موسمی ہواواں نوں کی کہندے نیں؟",
							options: ["Monsoon", "Arid", "Frost", "Tide"],
							answer: "0",
							explain: "Monsoon winds bring summer rainfall to Pakistan.|مون سون ہوائیں گرمیوں کی بارش لاتی ہیں۔|مون سون مینہ لیاؤندیاں نیں۔",
						},
						{
							id: "ss2-4",
							type: "mcq",
							prompt: "What does 'arid' mean?|'Arid' (خشک) کا کیا مطلب ہے؟|خشک علاقے دا کی مطلب اے؟",
							options: ["Very rainy", "Very little rain", "Very snowy", "Foggy"],
							answer: "1",
							explain: "Arid regions get very little rain through the year.|خشک خطوں میں بہت کم بارش ہوتی ہے۔|ایتھے بہت گھٹ مینہ پیندا اے۔",
						},
					],
				},
				{
					id: "social-u2-l3",
					title: "Resources & Agriculture|قدرتی وسائل اور زراعت|قدرتی وسیلے تے کھیتی",
					summary:
						"Connect clean energy sources and Pakistani crops to daily life.|توانائی کے قدرتی ذرائع اور پاکستان کی فصلوں کو جانیں۔|وسائل تے فصلاں نوں روزمرہ شیواں نال جوڑو۔",
					body: "Pakistan produces clean power using sunlight (solar panels), wind (wind turbines), and flowing water (hydroelectric dams). Our farmers grow major crops: wheat gives us flour (roti), cotton gives us cloth, and sugarcane gives us sugar.|شمسی تختیاں دھوپ، ہوائی پنکھے ہوا اور آبی ڈیم پانی سے بجلی بناتے ہیں۔ گندم سے آٹا، کپاس سے کپڑا اور گنے سے چینی بنتی ہے۔|سورج، ہوا تے پانی نال بجلی بندی اے۔ کنک، کپاہ تے گنا ساڈیاں وڈیاں فصلاں نیں۔",
					example:
						"Wheat → flour | Cotton → cloth | Sugarcane → sugar.|گندم ← آٹا | کپاس ← کپڑا | گنا ← چینی۔|کنک ← آٹا، کپاہ ← کپڑا۔",
					tip: "Renewable sources like sun and wind never run out!|دھوپ اور ہوا کبھی ختم نہ ہونے والے وسائل ہیں۔|دھپ تے ہوا کدے نہیں مُکدے۔",
					questions: [
						{
							id: "ss2-5",
							type: "mcq",
							prompt: "What do hydroelectric dams use to make electricity?|آبی ڈیم بجلی بنانے کے لیے کیا استعمال کرتے ہیں؟|پانی دے ڈیم کیہدے نال بجلی بناندے نیں؟",
							options: ["Coal", "Flowing water", "Plastic", "Sand"],
							answer: "1",
							explain: "Moving river water turns turbines in a hydroelectric dam.|بہتا ہوا پانی بجلی بناتا ہے۔|وگدا پانی بجلی بناندا اے۔",
						},
						{
							id: "ss2-6",
							type: "mcq",
							prompt: "Which crop gives us cotton cloth?|سوتی کپڑا کس فصل سے بنتا ہے؟|سوتی کپڑا کیہڑی فصل توں بندا اے؟",
							options: ["Wheat", "Cotton", "Rice", "Maize"],
							answer: "1",
							explain: "Cotton is spun into yarn and woven into cloth.|کپاس سے دھاگا اور کپڑا بنتا ہے۔|کپاہ توں کپڑا بندا اے۔",
						},
					],
				},
			],
		},
		{
			id: "social-u3",
			title: "History & National Leaders|تاریخ اور قومی رہنما|تاریخ تے وڈے آگو",
			summary:
				"Remember Pakistan's independence and honour Quaid-e-Azam and Allama Iqbal.|آزادی کی تاریخ، قائداعظم اور علامہ اقبال کی خدمات پڑھیں۔|آزادی دی تاریخ، قائداعظم تے علامہ اقبال نوں یاد کرو۔",
			match: [
				["Independence Day|یوم آزادی|آزادی دا دن", "14 August 1947"],
				["Founder of Pakistan|بانی پاکستان|بانی پاکستان", "Quaid-e-Azam"],
				["National Poet|قومی شاعر|قومی شاعر", "Allama Iqbal"],
				["Quaid's motto|قائد کا فرمان|قائد دا قول", "Faith, Unity, Discipline"],
			],
			lessons: [
				{
					id: "social-u3-l1",
					title: "Independence of Pakistan|قیام پاکستان|پاکستان بنن دی تاریخ",
					summary:
						"Know the date and meaning of 14 August 1947.|14 اگست 1947 کی اہمیت اور تاریخ یاد رکھیں۔|14 اگست 1947 دی تاریخ یاد رکھو۔",
					body: "Pakistan became an independent country on 14 August 1947 after years of peaceful struggle led by our elders. Every year on 14 August we raise the flag, sing the national anthem, and promise to serve our homeland honestly.|پاکستان 14 اگست 1947 کو آزاد ہوا۔ ہر سال اس دن ہم پرچم لہراتے ہیں، قومی ترانہ گاتے ہیں اور ملک کی خدمت کا عہد کرتے ہیں۔|پاکستان 14 اگست 1947 نوں آزاد ہویا۔",
					example:
						"Day: 14 | Month: August | Year: 1947.|دن: 14 | مہینہ: اگست | سال: 1947۔|14 اگست 1947۔",
					diagram: "timeline",
					tip: "Freedom comes with the responsibility to learn and help others.|آزادی کے ساتھ تعلیم حاصل کرنے اور خدمت کی ذمہ داری بھی آتی ہے۔|آزادی نال ملک دی خدمت ساڈا فرض اے۔",
					questions: [
						{
							id: "ss3-1",
							type: "blank",
							prompt: "In which year did Pakistan gain independence?|پاکستان کس سال آزاد ہوا؟|پاکستان کیہڑے سال آزاد ہویا؟",
							answer: "1947",
							explain: "Pakistan became independent on 14 August 1947.|پاکستان 14 اگست 1947 کو آزاد ہوا۔|14 اگست 1947۔",
						},
						{
							id: "ss3-2",
							type: "tf",
							prompt: "True or False: Independence Day is celebrated on 14 August.|درست یا غلط: یوم آزادی 14 اگست کو منایا جاتا ہے۔|ٹھیک یا غلط: آزادی دا دن 14 اگست نوں منایا جاندا اے۔",
							answer: "true",
							explain: "Every year on 14 August Pakistan celebrates Independence Day.|جی ہاں، ہر سال 14 اگست کو یوم آزادی منایا جاتا ہے۔|ہاں جی، 14 اگست نوں۔",
						},
					],
				},
				{
					id: "social-u3-l2",
					title: "Quaid-e-Azam|قائداعظم محمد علی جناح|قائداعظم محمد علی جناح",
					summary:
						"Learn about the founder of Pakistan and his motto.|بانی پاکستان کی زندگی اور ان کے سنہری اصول پڑھیں۔|بانی پاکستان تے اوہناں دے اصول پڑھیں۔",
					body: "Muhammad Ali Jinnah, honoured as Quaid-e-Azam (Great Leader), founded Pakistan. He was born in 1876 and passed away in 1948. He gave us the guiding motto: Faith, Unity, Discipline — and taught that education builds a strong nation.|محمد علی جناح قائداعظم کہلاتے ہیں۔ آپ 1876 میں پیدا ہوئے اور 1948 میں وفات پائی۔ آپ کا پیغام تھا: ایمان، اتحاد اور نظم و ضبط۔|قائداعظم 1876 وچ جمے تے 1948 وچ وفات پائی۔ اوہناں دا فرمان: ایمان، اتحاد، نظم و ضبط۔",
					example:
						"Born: 1876 | Founded Pakistan: 1947 | Died: 1948.|پیدائش: 1876 | آزادی: 1947 | وفات: 1948۔|جنم: 1876 | وفات: 1948۔",
					diagram: "timeline",
					tip: "Practice Faith, Unity, and Discipline in your classroom every day!|ایمان، اتحاد اور نظم و ضبط کو روزمرہ زندگی میں اپنائیں۔|ایمان، اتحاد تے نظم و ضبط نوں روز اپناؤ۔",
					questions: [
						{
							id: "ss3-3",
							type: "mcq",
							prompt: "What was Quaid-e-Azam's famous motto?|قائداعظم کا مشہور فرمان کیا تھا؟|قائداعظم دا مشہور قول کی سی؟",
							options: ["Read, Play, Sleep", "Faith, Unity, Discipline", "Fast, Strong, Tall", "North, East, West"],
							answer: "1",
							explain: "Faith, Unity, and Discipline is Quaid-e-Azam's guiding motto.|ایمان، اتحاد، نظم و ضبط قائداعظم کا فرمان ہے۔|ایمان، اتحاد، نظم و ضبط۔",
						},
						{
							id: "ss3-4",
							type: "blank",
							prompt: "Birth year of Quaid-e-Azam: ___|قائداعظم کا سال پیدائش: ___|قائداعظم دے جنم دا سال: ___",
							answer: "1876",
							explain: "Muhammad Ali Jinnah was born on 25 December 1876.|قائداعظم 1876 میں پیدا ہوئے۔|1876 وچ۔",
						},
					],
				},
				{
					id: "social-u3-l3",
					title: "Allama Iqbal|علامہ محمد اقبال|علامہ محمد اقبال",
					summary:
						"Honour our national poet who inspired hope and unity.|قومی شاعر علامہ اقبال کی زندگی اور پیغام سمجھیں۔|قومی شاعر علامہ اقبال دا پیغام سمجھو۔",
					body: "Allama Muhammad Iqbal (1877–1938) is Pakistan's national poet. Through powerful poetry in Urdu and Persian, he encouraged young people to work hard, stay hopeful, and dream of a separate homeland.|علامہ محمد اقبال (1877–1938) ہمارے قومی شاعر ہیں۔ آپ نے شاعری کے ذریعے نوجوانوں میں حوصلہ اور محنت کا جذبہ جگایا۔|علامہ اقبال ساڈے قومی شاعر نیں (1877–1938)۔",
					example:
						"National Poet → Allama Iqbal (born 1877, died 1938).|قومی شاعر: علامہ اقبال (1877 تا 1938)۔|قومی شاعر: علامہ اقبال۔",
					diagram: "timeline",
					tip: "Iqbal wrote 'Lab Pe Aati Hai Dua', a prayer sung by students across Pakistan.|'لب پہ آتی ہے دعا' علامہ اقبال کی مشہور نظم ہے۔|'لب پہ آتی ہے دعا' اوہناں دی نظم اے۔",
					questions: [
						{
							id: "ss3-5",
							type: "mcq",
							prompt: "Who is the national poet of Pakistan?|پاکستان کے قومی شاعر کون ہیں؟|پاکستان دے قومی شاعر کون نیں؟",
							options: ["Allama Iqbal", "Quaid-e-Azam", "Sir Syed", "Liaquat Ali Khan"],
							answer: "0",
							explain: "Allama Muhammad Iqbal is our national poet.|علامہ محمد اقبال ہمارے قومی شاعر ہیں۔|علامہ اقبال ساڈے قومی شاعر نیں۔",
						},
						{
							id: "ss3-6",
							type: "tf",
							prompt: "True or False: Allama Iqbal was born in 1877.|درست یا غلط: علامہ اقبال 1877 میں پیدا ہوئے۔|ٹھیک یا غلط: علامہ اقبال 1877 وچ جمے۔",
							answer: "true",
							explain: "Allama Iqbal was born in Sialkot in 1877.|آپ 1877 میں سیالکوٹ میں پیدا ہوئے۔|1877 وچ سیالکوٹ وچ۔",
						},
					],
				},
			],
		},
		{
			id: "social-u4",
			title: "Culture, Rights & Government|ثقافت، حقوق اور حکومت|رہتل، حق تے حکومت",
			summary:
				"Celebrate Pakistani crafts, learn rights and duties, and see how Parliament works.|پاکستانی ہنر، حقوق و فرائض اور نظام حکومت سمجھیں۔|پاکستانی ہنر، حق تے فرض اتے حکومت بارے جانو۔",
			match: [
				["Right to education|تعلیم کا حق|تعلیم دا حق", "Protect books|کتابیں سنبھالیں|کتاباں سانبھو"],
				["Clean surroundings|صاف ماحول|صاف ماحول", "Use dustbins|کوڑا دان استعمال|کوڑا ڈبے وچ"],
				["Upper house|ایوان بالا|اُتلا ایوان", "Senate|سینیٹ|سینیٹ"],
				["Lower house|ایوان زیریں|تھلا ایوان", "National Assembly|قومی اسمبلی|قومی اسمبلی"],
			],
			lessons: [
				{
					id: "social-u4-l1",
					title: "Pakistani Culture & Crafts|پاکستانی ثقافت اور دستکاری|پاکستانی رہتل تے ہنر",
					summary:
						"Appreciate traditional pottery, embroidery and weaving across Pakistan.|مٹی کے برتن، کڑھائی اور بنائی جیسے روایتی ہنر جانیں۔|مٹی دے بھانڈے، کڈھائی تے بنائی جانو۔",
					body: "Pakistan is proud of its rich culture, festivals, clothing, music and crafts. Artisans make beautiful clay pottery, colourful embroidery with needle and thread, and hand-woven cloth on looms.|پاکستانی ثقافت رنگا رنگ ہے: مٹی کے برتن (کوزہ گری)، سوئی دھاگے سے کڑھائی اور کھڈی پر کپڑے کی بنائی ہمارے مشہور ہنر ہیں۔|ساڈے ہنراں وچ کوزہ گری، کڈھائی تے بنائی شامل نیں۔",
					example:
						"Clay pot → pottery | Needle & thread → embroidery | Loom & yarn → weaving.|مٹی ← کوزہ گری | سوئی دھاگا ← کڑھائی | کھڈی ← بنائی۔|کوزہ گری، کڈھائی تے بنائی۔",
					tip: "Respecting every region's language and craft unites our country!|ہر علاقے کی زبان اور ہنر کا احترام اتحاد بڑھاتا ہے۔|ہر علاقے دی بولی دی عزت کرو۔",
					questions: [
						{
							id: "ss4-1",
							type: "mcq",
							prompt: "Which craft uses a needle and thread to decorate cloth?|سوئی اور دھاگے سے کپڑا سجانے کے ہنر کو کیا کہتے ہیں؟|سوئی دھاگے نال کڈھن دے ہنر نوں کی کہندے نیں؟",
							options: ["Pottery", "Embroidery", "Mining", "Farming"],
							answer: "1",
							explain: "Embroidery decorates fabric using colourful needlework.|کڑھائی سوئی اور دھاگے کا خوبصورت ہنر ہے۔|کڈھائی سوئی دھاگے دا ہنر اے۔",
						},
						{
							id: "ss4-2",
							type: "tf",
							prompt: "True or False: Pottery uses clay to make pots and bowls.|درست یا غلط: کوزہ گری میں مٹی سے برتن بنائے جاتے ہیں۔|ٹھیک یا غلط: کوزہ گری وچ مٹی دے بھانڈے بندے نیں۔",
							answer: "true",
							explain: "Potters shape and bake clay into useful pots.|کوزہ گر مٹی سے برتن بناتے ہیں۔|مٹی دے برتن کوزہ گری اے۔",
						},
					],
				},
				{
					id: "social-u4-l2",
					title: "Rights & Duties|حقوق اور فرائض|حق تے فرض",
					summary:
						"Every right comes with a duty that helps the whole community.|ہر حق کے ساتھ ایک ذمہ داری بھی آتی ہے۔|ہر حق نال اک فرض جڑیا اے۔",
					body: "A right is something everyone deserves — like education, clean surroundings, and being heard. A duty is what we do in return — protecting shared books, throwing litter in bins, and letting others speak politely.|حق وہ ہے جو سب کو ملنا چاہیے جیسے تعلیم۔ فرض ہماری ذمہ داری ہے جیسے مشترکہ کتابیں سنبھالنا اور صفائی رکھنا۔|تعلیم ساڈا حق اے تے کتاباں دی حفاظت ساڈا فرض اے۔",
					example:
						"Right: Clean school | Duty: Put rubbish in the bin.|حق: صاف اسکول | فرض: کوڑا کوڑے دان میں ڈالیں۔|صاف سکول حق، صفائی فرض۔",
					tip: "Good citizens care for public property like it is their own!|اچھا شہری عوامی چیزوں کی حفاظت کرتا ہے۔|چنگا شہری سانجھی شے دی حفاظت کردا اے۔",
					questions: [
						{
							id: "ss4-3",
							type: "mcq",
							prompt: "Returning a borrowed book on time is a:|ادھار کتاب وقت پر واپس کرنا کیا ہے؟|منگی کتاب وقت تے موڑنا کی اے؟",
							options: ["Duty", "Toy", "Game", "Weather"],
							answer: "0",
							explain: "Returning borrowed items is a responsible duty.|امانت لوٹانا ہمارا فرض ہے۔|کتاب موڑنا ساڈا فرض اے۔",
						},
						{
							id: "ss4-4",
							type: "tf",
							prompt: "True or False: Access to education is a basic right.|درست یا غلط: تعلیم تک رسائی ہر بچے کا بنیادی حق ہے۔|ٹھیک یا غلط: پڑھائی ہر بچے دا حق اے۔",
							answer: "true",
							explain: "Every child has the right to learn and go to school.|ہر بچے کو تعلیم حاصل کرنے کا حق حاصل ہے۔|ہر بچے نوں پڑھن دا حق اے۔",
						},
					],
				},
				{
					id: "social-u4-l3",
					title: "How Government Works|نظام حکومت|حکومت دا نظام",
					summary:
						"Identify Pakistan's Parliament: Senate, National Assembly and President.|پاکستان کی پارلیمان کے بنیادی حصے پہچانیں۔|پارلیمان دے حصے جانو۔",
					body: "Pakistan's Parliament makes laws for the country. It has two houses: the Senate (upper house) and the National Assembly (lower house). The President is the head of state, while the Prime Minister leads the federal government.|پاکستان کی پارلیمان کے دو ایوان ہیں: سینیٹ (ایوان بالا) اور قومی اسمبلی (ایوان زیریں)۔ صدر سربراہ مملکت اور وزیراعظم حکومت کے سربراہ ہوتے ہیں۔|سینیٹ، قومی اسمبلی تے صدر پاکستان دی پارلیمان دا حصہ نیں۔",
					example:
						"Upper house → Senate | Lower house → National Assembly | Head of state → President.|ایوان بالا: سینیٹ | ایوان زیریں: قومی اسمبلی | سربراہ مملکت: صدر۔|سینیٹ، قومی اسمبلی، صدر۔",
					tip: "Laws help keep every citizen safe and treated fairly.|قوانین سب شہریوں کو محفوظ اور برابر رکھتے ہیں۔|قانون ساریاں نوں برابر رکھدا اے۔",
					questions: [
						{
							id: "ss4-5",
							type: "mcq",
							prompt: "Which is the upper house of Pakistan's Parliament?|پاکستان کی پارلیمان کا ایوان بالا کون سا ہے؟|پارلیمان دا اُتلا ایوان کیہڑا اے؟",
							options: ["Senate", "Court", "School", "Bank"],
							answer: "0",
							explain: "The Senate is the upper house of Parliament.|سینیٹ ایوان بالا ہے۔|سینیٹ اُتلا ایوان اے۔",
						},
						{
							id: "ss4-6",
							type: "mcq",
							prompt: "Which is the lower house of Parliament?|پارلیمان کا ایوان زیریں کون سا ہے؟|تھلا ایوان کیہڑا اے؟",
							options: ["National Assembly", "Museum", "Port", "Canal"],
							answer: "0",
							explain: "The National Assembly is the lower house of Parliament.|قومی اسمبلی ایوان زیریں ہے۔|قومی اسمبلی تھلا ایوان اے۔",
						},
					],
				},
			],
		},
	],
};
