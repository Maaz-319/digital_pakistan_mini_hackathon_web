export const islamiat = {
	slug: "islamiat",
	index: 5,
	version: 1,
	title: "Islamiat|اسلامیات|اسلامیات",
	description:
		"Five pillars, faith, Holy Quran, Seerat-un-Nabi ﷺ, good manners, honesty and kindness.|پانچ ارکان، ایمان، قرآن پاک، سیرت النبی ﷺ، آداب، سچائی اور نیکی۔|پنج رکن، ایمان، قرآن پاک، سیرت النبی ﷺ، ادب، سچ تے مدد۔",
	color: "#6D28D9",
	units: [
		{
			id: "islamiat-u1",
			title: "Pillars & Faith|ارکان اسلام اور ایمان|اسلام دے رکن تے ایمان",
			summary:
				"Learn the Five Pillars of Islam and core beliefs of faith.|اسلام کے پانچ ارکان اور ایمان کے بنیادی عقائد سمجھیں۔|پنج رکن تے ایمان دے اصول سمجھو۔",
			match: [
				["Shahadah|شہادت|شہادت", "Declaration of faith|اقرار ایمان|ایمان دا اقرار"],
				["Salah|نماز|نماز", "Five daily prayers|پانچ وقت کی نماز|پنج ویلے دی نماز"],
				["Sawm|روزہ|روزہ", "Fasting in Ramadan|رمضان کے روزے|رمضان دے روزے"],
				["Hajj|حج|حج", "Pilgrimage to Makkah|مکہ کی زیارت|مکے دی زیارت"],
			],
			lessons: [
				{
					id: "islamiat-u1-l1",
					title: "The Five Pillars of Islam|اسلام کے پانچ ارکان|اسلام دے پنج رکن",
					summary:
						"Know each pillar and its meaning in simple words.|پانچوں ارکان اور ان کا مطلب آسان الفاظ میں سیکھیں۔|پنجے رکن سوکھے لفظاں وچ سکھو۔",
					body: "The five pillars of Islam are: (1) Shahadah — declaration of faith, (2) Salah — praying five times daily, (3) Zakat — obligatory charity for those able, (4) Sawm — fasting during Ramadan, and (5) Hajj — pilgrimage to Makkah for those able.|اسلام کے پانچ ارکان ہیں: کلمہ شہادت، نماز، زکوٰۃ، رمضان کے روزے اور استطاعت رکھنے والوں کے لیے حج۔|اسلام دے پنج رکن: شہادت، نماز، زکوٰۃ، روزہ تے حج۔",
					example:
						"Daily pillar → Salah | Yearly charity → Zakat | Makkah journey → Hajj.|روزانہ: نماز | مالی فرض: زکوٰۃ | سفر: حج۔|نماز روزانہ، حج مکے دا سفر۔",
					diagram: "pillars",
					tip: "Just like pillars hold up a roof, the five pillars strengthen faith.|جس طرح ستون عمارت سنبھالتے ہیں، ارکان ایمان کو مضبوط کرتے ہیں۔|پنج رکن ایمان نوں پکا کردے نیں۔",
					questions: [
						{
							id: "i1-1",
							type: "mcq",
							prompt: "Which pillar is performed five times every day?|کون سا رکن روزانہ پانچ بار ادا کیا جاتا ہے؟|کیہڑا رکن روز پنج واری ہوندا اے؟",
							options: ["Hajj", "Salah", "Zakat", "Sawm"],
							answer: "1",
							explain: "Salah (prayer) is offered five times a day.|نماز روزانہ پانچ وقت فرض ہے۔|نماز روز پنج واری۔",
						},
						{
							id: "i1-2",
							type: "mcq",
							prompt: "Which city is visited for Hajj?|حج کے لیے کس شہر کا سفر کیا جاتا ہے؟|حج لئی کیہڑے شہر جاندے نیں؟",
							options: ["Madinah", "Lahore", "Makkah", "Cairo"],
							answer: "2",
							explain: "Hajj is the pilgrimage to Makkah for those who are able.|حج مکہ مکرمہ میں ادا کیا جاتا ہے۔|حج مکہ وچ ہوندا اے۔",
						},
					],
				},
				{
					id: "islamiat-u1-l2",
					title: "Articles of Faith|ایمان کے ارکان|ایمان دے رکن",
					summary:
						"Recognise belief in Allah, angels, revealed books and messengers.|اللہ، فرشتوں، آسمانی کتابوں اور رسولوں پر ایمان۔|رب، فرشتیاں، کتاباں تے رسولاں تے ایمان۔",
					body: "As taught in the Quran (2:285), Muslims believe in Allah alone, His angels (such as Jibril), His revealed books (such as the Holy Quran), and His messengers (including Prophet Muhammad ﷺ), as well as the Day of Judgement.|قرآن (2:285) میں اللہ، فرشتوں (جیسے جبریل)، آسمانی کتابوں (قرآن پاک) اور رسولوں (محمد ﷺ) پر ایمان کا ذکر ہے۔|مسلمان اللہ، فرشتیاں، آسمانی کتاباں تے رسولاں تے ایمان رکھدے نیں۔",
					example:
						"Jibril → angel | Quran → revealed book | Muhammad ﷺ → messenger.|جبریل: فرشتہ | قرآن: آسمانی کتاب | محمد ﷺ: رسول۔|جبریل، قرآن تے محمد ﷺ۔",
					tip: "Good faith always shows in kind and truthful behaviour.|سچا ایمان اچھے اخلاق اور سچائی سے ظاہر ہوتا ہے۔|سچا ایمان چنگے اخلاق نال دسدا اے۔",
					questions: [
						{
							id: "i1-3",
							type: "mcq",
							prompt: "Who is Angel Jibril (AS)?|حضرت جبریل کون ہیں؟|حضرت جبریل کون نیں؟",
							options: ["An angel", "A king", "A city", "A book"],
							answer: "0",
							explain: "Jibril (AS) is the angel who brought revelation.|جبریل اللہ کے فرشتے ہیں۔|جبریل اللہ دے فرشتے نیں۔",
						},
						{
							id: "i1-4",
							type: "tf",
							prompt: "True or False: The Holy Quran is a revealed book.|درست یا غلط: قرآن پاک ایک آسمانی کتاب ہے۔|ٹھیک یا غلط: قرآن پاک اک الہامی کتاب اے۔",
							answer: "true",
							explain: "Yes, the Holy Quran is Allah's revealed guidance.|جی ہاں، قرآن پاک اللہ کی نازل کردہ کتاب ہے۔|ہاں جی، قرآن پاک آسمانی کتاب اے۔",
						},
					],
				},
				{
					id: "islamiat-u1-l3",
					title: "Cleanliness & Wudu|صفائی اور وضو|صفائی تے وضو",
					summary:
						"Learn cleanliness and the basic steps of wudu from Quran 5:6.|صفائی کی اہمیت اور وضو کے بنیادی اعمال جانیں۔|صفائی تے وضو دے بنیادی کم سکھو۔",
					body: "Cleanliness is a core value in Islam. Before praying, Muslims perform wudu (as described in Quran 5:6): washing the face, washing arms up to the elbows, wiping (masah) over the head, and washing feet up to the ankles.|اسلام میں صفائی نصف ایمان ہے۔ وضو میں چہرہ دھونا، کہنیوں تک بازو دھونا، سر کا مسح کرنا اور ٹخنوں تک پاؤں دھونا شامل ہے۔|وضو وچ منہ، کہنیاں تک بانہواں، سر دا مسح تے ٹخنیاں تک پیر دھوندے نیں۔",
					example:
						"Wash arms → up to elbows | Wipe → head | Wash feet → up to ankles.|بازو: کہنیوں تک | مسح: سر | پاؤں: ٹخنوں تک۔|بازو، مسح تے پیر۔",
					diagram: "wudu",
					tip: "Use water carefully during wudu and never leave the tap running!|وضو میں پانی اعتدال سے استعمال کریں۔|وضو وچ پانی ضائع نہ کرو۔",
					questions: [
						{
							id: "i1-5",
							type: "mcq",
							prompt: "In wudu, arms are washed up to the:|وضو میں بازو کہاں تک دھوئے جاتے ہیں؟|وضو وچ بانہواں کتھے تک دھوندے نیں؟",
							options: ["Wrists", "Elbows", "Shoulders", "Neck"],
							answer: "1",
							explain: "Arms are washed thoroughly up to and including the elbows.|بازو کہنیوں سمیت دھوئے جاتے ہیں۔|کہنیاں تک۔",
						},
						{
							id: "i1-6",
							type: "mcq",
							prompt: "Feet are washed up to the:|پاؤں کہاں تک دھوئے جاتے ہیں؟|پیر کتھے تک دھوندے نیں؟",
							options: ["Knees", "Ankles", "Toes only", "Heels only"],
							answer: "1",
							explain: "Feet are washed up to and including the ankles.|پاؤں ٹخنوں تک دھوئے جاتے ہیں۔|گٹیاں (ٹخنیاں) تک۔",
						},
					],
				},
			],
		},
		{
			id: "islamiat-u2",
			title: "Worship: Salah, Fasting & Zakat|عبادات: نماز، روزہ اور زکوٰۃ|عبادتاں: نماز، روزہ تے زکوٰۃ",
			summary:
				"Learn prayer times, Ramadan meals and the difference between Zakat and Sadaqah.|نماز کے اوقات، رمضان اور زکوٰۃ و صدقہ کو سمجھیں۔|نماز دے ویلے، رمضان تے زکوٰۃ سمجھو۔",
			match: [
				["Fajr|فجر|فجر", "Dawn|صبح صادق|سویر"],
				["Maghrib|مغرب|مغرب", "After sunset|غروب کے بعد|سورج ڈبن تے"],
				["Suhoor|سحری|سحری", "Before dawn meal|صبح سے پہلے کھانا|سویر توں پہلاں کھانا"],
				["Iftar|افطار|افطار", "Breaks the fast|روزہ کھولنے کا وقت|روزہ کھولن دا ویلا"],
			],
			lessons: [
				{
					id: "islamiat-u2-l1",
					title: "Salah & Prayer Times|نماز اور اس کے اوقات|نماز تے اوہناں دے ویلے",
					summary:
						"Connect daily prayers with the natural rhythm of the day.|پانچ نمازوں کو دن کے مختلف اوقات سے جوڑیں۔|نمازاں نوں دن دے ویلیاں نال جوڑو۔",
					body: "There are five daily prayers: Fajr (at dawn before sunrise), Zuhr (after noon), Asr (late afternoon), Maghrib (right after sunset), and Isha (at night). Prayer teaches patience, focus and discipline.|پانچ نمازیں ہیں: فجر (صبح صادق)، ظہر (دوپہر ڈھلنے پر)، عصر (سہ پہر)، مغرب (غروب آفتاب کے بعد) اور عشاء (رات)۔|پنج نمازاں: فجر، ظہر، عصر، مغرب تے عشاء۔",
					example:
						"Dawn → Fajr | Afternoon → Zuhr | After sunset → Maghrib.|صبح: فجر | دوپہر: ظہر | غروب: مغرب۔|فجر، ظہر، مغرب۔",
					tip: "Prayer helps build a calm, organised daily routine!|نماز وقت کی پابندی اور نظم و ضبط سکھاتی ہے۔|نماز وقت دی پابندی سکھاندی اے۔",
					questions: [
						{
							id: "i2-1",
							type: "mcq",
							prompt: "Which prayer is offered at dawn?|صبح صادق کے وقت کون سی نماز ہوتی ہے؟|سویر دی کیہڑی نماز اے؟",
							options: ["Fajr", "Zuhr", "Maghrib", "Isha"],
							answer: "0",
							explain: "Fajr is the early morning prayer at dawn.|فجر صبح صادق کے وقت ادا ہوتی ہے۔|فجر سویر نوں ہوندی اے۔",
						},
						{
							id: "i2-2",
							type: "mcq",
							prompt: "Which prayer is offered right after sunset?|غروب آفتاب کے فوراً بعد کون سی نماز ہے؟|سورج ڈبن توں بعد کیہڑی نماز اے؟",
							options: ["Fajr", "Asr", "Maghrib", "Zuhr"],
							answer: "2",
							explain: "Maghrib begins immediately after sunset.|مغرب غروب کے فوراً بعد پڑھی جاتی ہے۔|مغرب شام نوں ہوندی اے۔",
						},
					],
				},
				{
					id: "islamiat-u2-l2",
					title: "Fasting in Ramadan|رمضان اور روزہ|رمضان تے روزہ",
					summary:
						"Know the fasting month, dawn meal (suhoor) and sunset meal (iftar).|روزے کا مہینہ، سحری اور افطار کے اوقات سمجھیں۔|روزے دا مہینہ، سحری تے افطار سمجھو۔",
					body: "Ramadan is the sacred ninth month of the Islamic calendar. Each fast begins at dawn (after suhoor, the pre-dawn meal) and ends at sunset (with iftar). Fasting teaches gratitude, self-control and kindness to the hungry.|رمضان میں روزہ صبح صادق سے غروب آفتاب تک ہوتا ہے۔ صبح سے پہلے سحری اور غروب پر افطار کیا جاتا ہے۔ روزہ صبر اور ہمدردی سکھاتا ہے۔|رمضان وچ صبح توں شام تک روزہ ہوندا اے۔ سحری صبح تے افطار شام نوں۔",
					example:
						"Before dawn → Suhoor | Sunset → Iftar.|صبح سے پہلے: سحری | غروب پر: افطار۔|سحری، افطار۔",
					tip: "Share food and kind words with neighbours during Ramadan!|رمضان میں ہمسایوں کے ساتھ کھانا اور خوش اخلاقی بانٹیں۔|گوانڈھیاں نال کھانا ونڈو۔",
					questions: [
						{
							id: "i2-3",
							type: "mcq",
							prompt: "What is the meal eaten before dawn called?|صبح صادق سے پہلے کا کھانا کیا کہلاتا ہے؟|سویر توں پہلاں دا کھانا کی کہلاندا اے؟",
							options: ["Iftar", "Suhoor", "Zakat", "Tawaf"],
							answer: "1",
							explain: "Suhoor is eaten before dawn to begin the fast.|سحری صبح صادق سے پہلے کی جاتی ہے۔|سحری۔",
						},
						{
							id: "i2-4",
							type: "tf",
							prompt: "True or False: Iftar breaks the fast at sunset.|درست یا غلط: غروب آفتاب پر افطار سے روزہ کھولا جاتا ہے۔|ٹھیک یا غلط: سورج ڈبن تے افطار ہوندا اے۔",
							answer: "true",
							explain: "Yes, the fast ends at sunset with iftar.|جی ہاں، افطار غروب آفتاب پر ہوتا ہے۔|ہاں جی، افطار شام نوں۔",
						},
					],
				},
				{
					id: "islamiat-u2-l3",
					title: "Zakat & Sadaqah|زکوٰۃ اور صدقہ|زکوٰۃ تے صدقہ",
					summary:
						"Compare obligatory Zakat with voluntary everyday kindness (Sadaqah).|فرض زکوٰۃ اور نفلی صدقے میں فرق سمجھیں۔|زکوٰۃ تے صدقے دا فرق سمجھو۔",
					body: "Zakat is an obligatory pillar for Muslims who meet its wealth conditions. It helps eligible recipients like the poor, those in qualifying debt, and travellers in need. Sadaqah is any voluntary act of giving — even sharing extra food or a kind smile!|شرائط پوری کرنے والوں پر زکوٰۃ فرض ہے اور غریبوں و مستحقین کو دی جاتی ہے۔ صدقہ نفلی نیکی ہے جیسے پڑوسی کو کھانا دینا۔|زکوٰۃ فرض اے تے صدقہ نفلی مدد اے۔",
					example:
						"Obligatory pillar → Zakat | Voluntary giving → Sadaqah.|فرض رکن: زکوٰۃ | نفلی مدد: صدقہ۔|زکوٰۃ فرض، صدقہ نفلی۔",
					tip: "Even helping a classmate with a kind word counts as goodness!|کسی کی نرمی سے مدد کرنا بھی نیکی ہے۔|نرمی نال مدد وی نیکی اے۔",
					questions: [
						{
							id: "i2-5",
							type: "mcq",
							prompt: "Which is an obligatory pillar of Islam?|اسلام کا فرض مالی رکن کون سا ہے؟|کیہڑا فرض مالی رکن اے؟",
							options: ["Zakat", "Sadaqah", "Gift", "Hobby"],
							answer: "0",
							explain: "Zakat is obligatory for those who meet its conditions.|زکوٰۃ شرائط پوری کرنے والوں پر فرض ہے۔|زکوٰۃ فرض رکن اے۔",
						},
						{
							id: "i2-6",
							type: "tf",
							prompt: "True or False: Sharing extra food with a neighbour can be sadaqah.|درست یا غلط: پڑوسی کو کھانا دینا صدقہ ہو سکتا ہے۔|ٹھیک یا غلط: گوانڈھی نوں کھانا دینا صدقہ اے۔",
							answer: "true",
							explain: "Voluntary kindness and giving is sadaqah.|رضاکارانہ مدد اور سخاوت صدقہ ہے۔|اپنی خوشی نال دینا صدقہ اے۔",
						},
					],
				},
			],
		},
		{
			id: "islamiat-u3",
			title: "Holy Quran & Seerat-un-Nabi ﷺ|قرآن پاک اور سیرت النبی ﷺ|قرآن پاک تے سیرت النبی ﷺ",
			summary:
				"Learn how the Quran is structured and key moments in Seerat-un-Nabi ﷺ.|قرآن پاک کی ترتیب اور نبی پاک ﷺ کی ہجرت کا تعارف۔|قرآن پاک تے ہجرت دا سفر جانو۔",
			match: [
				["Surah|سورۃ|سورۃ", "Chapter of Quran|قرآن کا باب|قرآن دا باب"],
				["Ayah|آیت|آیت", "Verse of Quran|قرآنی آیت|قرآنی جملہ"],
				["Al-Fatihah|الفاتحہ|الفاتحہ", "Opening chapter|پہلی سورت|پہلی سورت"],
				["Hijrah destination|ہجرت کی منزل|ہجرت دی منزل", "Madinah|مدینہ|مدینہ"],
			],
			lessons: [
				{
					id: "islamiat-u3-l1",
					title: "The Holy Quran|قرآن پاک کا تعارف|قرآن پاک دی پچھان",
					summary:
						"Understand Surah, Ayah and the opening chapter Al-Fatihah.|سورۃ، آیت اور سورۃ الفاتحہ کی پہچان کریں۔|سورۃ، آیت تے الفاتحہ سمجھو۔",
					body: "The Holy Quran is Allah's guidance for all humanity. It is organised into chapters called Surahs, and each Surah contains verses called Ayahs. The very first chapter is Surah Al-Fatihah (the Opening).|قرآن پاک اللہ کی ہدایت کی کتاب ہے۔ اس کے ابواب کو سورتیں اور جملوں کو آیات کہتے ہیں۔ پہلی سورت سورۃ الفاتحہ ہے۔|قرآن دے باب نوں سورۃ تے جملے نوں آیت کہندے نیں۔",
					example:
						"Chapter = Surah | Verse = Ayah | First Surah = Al-Fatihah.|باب = سورۃ | جملہ = آیت | پہلی سورت = الفاتحہ۔|سورۃ، آیت، الفاتحہ۔",
					tip: "Read with understanding so you can practice good values daily.|سمجھ کر پڑھیں تاکہ اچھے کاموں پر عمل آسان ہو۔|سمجھ کے پڑھو۔",
					questions: [
						{
							id: "i3-1",
							type: "mcq",
							prompt: "What is a chapter of the Holy Quran called?|قرآن پاک کے باب کو کیا کہتے ہیں؟|قرآن دے باب نوں کی کہندے نیں؟",
							options: ["Ayah", "Surah", "Masjid", "Sunnah"],
							answer: "1",
							explain: "Each chapter of the Quran is called a Surah.|قرآن کے ہر باب کو سورۃ کہتے ہیں۔|ہر باب نوں سورۃ کہندے نیں۔",
						},
						{
							id: "i3-2",
							type: "mcq",
							prompt: "Which is the opening chapter of the Quran?|قرآن پاک کی پہلی سورت کون سی ہے؟|پہلی سورت کیہڑی اے؟",
							options: ["Al-Fatihah", "Al-Falaq", "Al-Nas", "Al-Ikhlas"],
							answer: "0",
							explain: "Surah Al-Fatihah opens the Holy Quran.|سورۃ الفاتحہ پہلی سورت ہے۔|الفاتحہ پہلی سورت اے۔",
						},
					],
				},
				{
					id: "islamiat-u3-l2",
					title: "The Hijrah (Seerat)|ہجرت مدینہ|ہجرت مدینہ",
					summary:
						"Follow the journey from Makkah to Madinah in 622 CE.|622 عیسوی میں مکہ سے مدینہ ہجرت کی یاد۔|622 عیسوی وچ مکے توں مدینے دی ہجرت۔",
					body: "In 622 CE, Prophet Muhammad ﷺ migrated (Hijrah) from Makkah to Madinah with Hazrat Abu Bakr (RA). The people of Madinah welcomed them warmly and built a caring community based on peace and brotherhood.|622 عیسوی میں نبی پاک ﷺ نے مکہ سے مدینہ کی طرف ہجرت فرمائی۔ مدینہ والوں نے آپ کا گرمجوشی سے استقبال کیا۔|622 عیسوی وچ مکہ توں مدینہ ہجرت ہوئی۔",
					example:
						"From: Makkah → To: Madinah | Year: 622 CE.|روانگی: مکہ → منزل: مدینہ | سال: 622 عیسوی۔|مکہ توں مدینہ (622)۔",
					tip: "The Islamic (Hijri) calendar begins from this historic journey!|اسلامی ہجری تقویم اسی ہجرت سے شروع ہوتی ہے۔|ہجری کیلنڈر ایس توں شروع ہوندا اے۔",
					questions: [
						{
							id: "i3-3",
							type: "mcq",
							prompt: "Which city was the destination of the Hijrah?|ہجرت کی منزل کون سا شہر تھا؟|ہجرت دی منزل کیہڑا شہر سی؟",
							options: ["Makkah", "Madinah", "Taif", "Lahore"],
							answer: "1",
							explain: "The Prophet ﷺ migrated from Makkah to Madinah.|آپ ﷺ مکہ سے مدینہ تشریف لے گئے۔|مکے توں مدینہ۔",
						},
						{
							id: "i3-4",
							type: "blank",
							prompt: "In which year CE did the Hijrah take place?|ہجرت کس عیسوی سال میں ہوئی؟|ہجرت کیہڑے عیسوی سال وچ ہوئی؟",
							answer: "622",
							explain: "The Hijrah took place in 622 CE.|ہجرت 622 عیسوی میں ہوئی۔|622 عیسوی وچ۔",
						},
					],
				},
				{
					id: "islamiat-u3-l3",
					title: "Hajj Terms|حج کے بنیادی الفاظ|حج دے بنیادی لفظ",
					summary:
						"Recognise Tawaf, Sa'i and the city of Makkah.|طواف، سعی اور مکہ مکرمہ کی اصطلاحات سمجھیں۔|طواف، سعی تے مکہ دے لفظ سمجھو۔",
					body: "During Hajj in Makkah, pilgrims perform Tawaf (circling the Kaaba seven times) and Sa'i (walking seven times between the hills of Safa and Marwah). Millions gather peacefully wearing simple white garments.|حج میں مکہ مکرمہ میں کعبہ کے گرد سات چکر لگانا طواف اور صفا و مروہ کے درمیان چلنا سعی کہلاتا ہے۔|کعبے دے گرد چکر طواف تے صفا مروہ وچکار چلنا سعی اے۔",
					example:
						"Tawaf → circling Kaaba | Sa'i → between Safa and Marwah.|طواف: کعبہ کے گرد | سعی: صفا اور مروہ۔|طواف تے سعی۔",
					tip: "Hajj reminds everyone that all people are equal before Allah.|حج سب انسانوں کی برابری کا سبق دیتا ہے۔|حج برابری دا سبق دیندا اے۔",
					questions: [
						{
							id: "i3-5",
							type: "mcq",
							prompt: "Circling the Kaaba during Hajj is called:|کعبہ کے گرد چکر لگانے کو کیا کہتے ہیں؟|کعبے دے گرد چکر نوں کی کہندے نیں؟",
							options: ["Tawaf", "Suhoor", "Ayah", "Wudu"],
							answer: "0",
							explain: "Tawaf means circling the Holy Kaaba.|کعبہ کے گرد سات چکر کو طواف کہتے ہیں۔|طواف۔",
						},
						{
							id: "i3-6",
							type: "mcq",
							prompt: "Sa'i is performed between which two hills?|سعی کن دو پہاڑیوں کے درمیان ہوتی ہے؟|سعی کیہڑیاں دو پہاڑیاں وچکار ہوندی اے؟",
							options: ["Safa and Marwah", "K2 and Nanga Parbat", "East and West", "Two rivers"],
							answer: "0",
							explain: "Sa'i is walking between Safa and Marwah.|سعی صفا اور مروہ کے درمیان کی جاتی ہے۔|صفا تے مروہ۔",
						},
					],
				},
			],
		},
		{
			id: "islamiat-u4",
			title: "Manners, Honesty & Kindness|اخلاق، سچائی اور مدد|ادب، سچ تے مدد",
			summary:
				"Practice honesty, respect for parents, Islamic manners and brotherhood daily.|سچائی، امانت، والدین کا احترام اور اخوت کو زندگی میں اپنائیں۔|سچ، امانت، ماپیاں دا ادب تے بھائی چارہ اپناؤ۔",
			match: [
				["Amanah|امانت|امانت", "Protect entrusted items|سونپی چیز سنبھالیں|سونپی شے سانبھو"],
				["Sidq|صدق|صدق", "Truthfulness|سچائی|سچ"],
				["Greeting|سلام|سلام", "Reply kindly|سلام کا جواب دیں|سلام دا جواب دیو"],
				["Friend left out|اکیلا ساتھی|کلا یار", "Invite to play|کھیل میں شامل کریں|کھیڈ وچ بلاؤ"],
			],
			lessons: [
				{
					id: "islamiat-u4-l1",
					title: "Trust (Amanah) & Truth (Sidq)|امانت اور سچائی|امانت تے سچ",
					summary:
						"Care for borrowed things and always tell the truth.|ادھار چیزوں کی حفاظت کریں اور ہمیشہ سچ بولیں۔|منگی شے سانبھو تے سچ بولو۔",
					body: "Amanah means taking care of whatever is entrusted to you (like a borrowed pencil or toy). Sidq means telling the truth even when it feels hard. Always return extra change and check news before sharing it.|امانت کا مطلب سونپی گئی چیز کی حفاظت ہے۔ صدق سچ بولنے کا نام ہے۔ ادھار چیز ٹوٹ جائے تو سچ بتائیں اور زائد رقم واپس کریں۔|امانت رکھوالی اے تے صدق سچ بولنا اے۔",
					example:
						"Broke a borrowed toy → tell the owner honestly. Got extra change → return it.|ادھار کھلونا ٹوٹے تو سچ بتائیں۔ زائد پیسے واپس کریں۔|ودھ پیسے موڑو تے سچ دسو۔",
					tip: "Honesty builds trust with parents, teachers and friends!|سچائی سب کے درمیان اعتماد پیدا کرتی ہے۔|سچ نال بھروسہ بندا اے۔",
					questions: [
						{
							id: "i4-1",
							type: "mcq",
							prompt: "What does 'Sidq' mean?|'صدق' کا کیا مطلب ہے؟|'صدق' دا کی مطلب اے؟",
							options: ["Truthfulness", "Anger", "Laziness", "Silence"],
							answer: "0",
							explain: "Sidq means honesty and speaking the truth.|صدق کا مطلب سچائی ہے۔|صدق دا مطلب سچ اے۔",
						},
						{
							id: "i4-2",
							type: "mcq",
							prompt: "If a shopkeeper gives you extra change, you should:|اگر دکاندار غلطی سے زائد پیسے دے تو کیا کریں؟|جے ہٹی والا ودھ پیسے دے دے تے کی کرو؟",
							options: ["Keep it secretly", "Return the extra money", "Throw it away", "Hide it"],
							answer: "1",
							explain: "Returning excess money shows honesty and amanah.|زائد رقم لوٹانا ایمانداری ہے۔|ودھ پیسے موڑنے چاہیدے نیں۔",
						},
					],
				},
				{
					id: "islamiat-u4-l2",
					title: "Manners & Respect for Parents|اسلامی آداب اور والدین کا احترام|اسلامی ادب تے ماپیاں دی عزت",
					summary:
						"Speak gently, ask permission, return greetings and honour parents.|نرم گفتگو، اجازت لینا، سلام اور والدین کا ادب۔|نرمی، اجازت، سلام تے ماپیاں دی عزت۔",
					body: "Good Islamic manners include replying to Salaam with kindness, asking permission before entering someone's home, and discouraging teasing. Speak gently to parents, listen patiently, and offer to help with heavy bags.|سلام کا جواب دیں، کسی کے گھر اجازت لے کر جائیں اور مذاق اڑانے سے روکیں۔ والدین سے ادب سے بات کریں اور ان کی مدد کریں۔|سلام دا جواب دیو، ماپیاں نال ادب نال بولو تے مدد کرو۔",
					example:
						"Parents speaking → listen patiently. Heavy bags → offer to carry.|والدین بات کریں تو غور سے سنیں۔ تھیلے اٹھانے میں مدد کریں۔|ماپیاں دی گل دھیان نال سنو۔",
					tip: "A polite word and helpful hand make your whole home happy!|نرم لہجہ اور مدد گھر کو خوشگوار بناتی ہے۔|نرم گل نال گھر خوش رہندا اے۔",
					questions: [
						{
							id: "i4-3",
							type: "mcq",
							prompt: "Before entering another person's home, you should:|دوسرے کے گھر داخل ہونے سے پہلے کیا کریں؟|دوجے دے گھر وڑن توں پہلاں کی کرو؟",
							options: ["Run straight in", "Ask permission", "Shout loudly", "Knock angrily"],
							answer: "1",
							explain: "Asking permission shows respect and good manners.|اجازت لینا اسلامی ادب اور احترام ہے۔|اجازت لینا ادب اے۔",
						},
						{
							id: "i4-4",
							type: "tf",
							prompt: "True or False: Mocking a classmate is good manners.|درست یا غلط: ساتھی کا مذاق اڑانا اچھی عادت ہے۔|ٹھیک یا غلط: ساتھی دا مخول اڈانا چنگا اے۔",
							answer: "false",
							explain: "Good manners mean stopping teasing and speaking kindly.|مذاق اڑانا منع ہے اور دوسروں کا خیال رکھنا اچھی عادت ہے۔|مخول توں روکنا چاہیدا اے۔",
						},
					],
				},
				{
					id: "islamiat-u4-l3",
					title: "Helping Others & Brotherhood|دوسروں کی مدد اور اخوت|ہوراں دی مدد تے بھائی چارہ",
					summary:
						"Cooperate in goodness, make peace and include every classmate.|نیکی میں تعاون، صلح کرانا اور سب کو کھیل میں شامل کرنا۔|نیکی وچ ساتھ، صلح تے سب نوں نال رلانا۔",
					body: "Brotherhood means caring for one another like family. Share notes with a friend who missed class, guide a new student to the classroom, help arguing friends reconcile, and invite any child left alone to play.|اخوت کا مطلب آپس میں محبت اور تعاون ہے۔ غیر حاضر ساتھی کو نوٹس دیں، جھگڑے میں صلح کرائیں اور اکیلے بچے کو کھیل میں بلائیں۔|بھائی چارہ پیار تے مدد دا ناں اے۔ صلح کراؤ تے اکلے بچے نوں بلاؤ۔",
					example:
						"New pupil lost → show the classroom. Friends arguing → help reconcile.|نیا بچہ راہ بھولے تو کمرہ دکھائیں۔ لڑائی میں صلح کرائیں۔|نواں بچہ ہووے تے راہ دسو۔",
					tip: "Kindness spreads quickly when you start with one small act!|چھوٹی سی نیکی سے بڑی خوشی پھیلتی ہے۔|چھوٹی نیکی نال بڑی خوشی ہوندی اے۔",
					questions: [
						{
							id: "i4-5",
							type: "mcq",
							prompt: "When two friends are arguing, you should:|دو دوست جھگڑ رہے ہوں تو کیا کریں؟|دو یار لڑن تے کی کرنا چاہیدا اے؟",
							options: ["Join the fight", "Help reconcile peacefully", "Laugh at them", "Spread rumours"],
							answer: "1",
							explain: "Making peace between friends strengthens brotherhood.|صلح کرانا اخوت اور نیکی کا کام ہے۔|صلح کرانا چنگا کم اے۔",
						},
						{
							id: "i4-6",
							type: "mcq",
							prompt: "If a classmate is left out during break, you should:|اگر کوئی بچہ اکیلا رہ جائے تو کیا کریں؟|جے کوئی بچہ کلا رہ جاوے تے کی کرو؟",
							options: ["Ignore them", "Invite them to play", "Tease them", "Walk away"],
							answer: "1",
							explain: "Inviting others builds a warm and caring classroom.|سب کو شامل کرنے سے پیار اور اخوت بڑھتی ہے۔|اوہنوں کھیڈ وچ بلاؤ۔",
						},
					],
				},
			],
		},
	],
};
