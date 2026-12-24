export const english = {
	slug: "english",
	index: 1,
	version: 1,
	title: "English|انگریزی|انگریزی",
	description:
		"Grammar, vocabulary, tenses, sentence building, reading comprehension and paragraph writing.|گرائمر، ذخیرہ الفاظ، زمانے، جملہ سازی، فہم عبارت اور پیراگراف نویسی۔|گرائمر، لفظ، ویلے، جملہ بنانا، لکھت دی سمجھ تے پیراگراف لکھنا۔",
	color: "#7C5CFA",
	units: [
		{
			id: "english-u1",
			title: "Parts of Speech|اجزائے کلام|لفظاں دیاں قسماں",
			summary:
				"Identify nouns, pronouns, verbs and adjectives in everyday sentences.|روزمرہ جملوں میں اسم، ضمیر، فعل اور صفت پہچانیں۔|روز دے جملیاں وچ ناں، پڑناں، فعل تے صفت پچھانو۔",
			match: [
				["Noun (name)|اسم (نام)|ناں", "school|اسکول|سکول"],
				["Verb (action)|فعل (کام)|فعل (کم)", "runs|دوڑتا ہے|دوڑدا اے"],
				["Adjective (describes)|صفت (خوبی)|صفت", "bright|روشن|چمکدار"],
				["Pronoun (replaces noun)|ضمیر|پڑناں", "she|وہ|اوہ"],
			],
			lessons: [
				{
					id: "english-u1-l1",
					title: "Nouns & Pronouns|اسم اور ضمیر|ناں تے پڑناں",
					summary:
						"Name people, places, and things, and avoid repeating names using pronouns.|شخص، جگہ اور چیز کا نام جانیں اور ضمیر سے تکرار کم کریں۔|بندے، تھاں تے شے دا ناں جانو تے پڑناں ورتو۔",
					body: "A noun names a person, place, animal, or thing (e.g., teacher, Lahore, book). A pronoun takes the place of a noun so we don't repeat it (he, she, it, we, they).|اسم کسی شخص، جگہ یا چیز کا نام ہے (مثلاً استاد، لاہور، کتاب)۔ ضمیر اسم کی جگہ آتا ہے جیسے he، she، it، we، they۔|ناں کسے بندے، تھاں یا شے دا ناں اے۔ پڑناں ناں دی تھاں آؤندا اے۔",
					example:
						"Sara loves reading. She visits the library every Friday. ('Sara' = noun, 'She' = pronoun)|Sara loves reading. She visits... (Sara اسم ہے اور She ضمیر)|Sara ناں اے تے She پڑناں۔",
					diagram: "sentence-parts",
					tip: "Use 'it' for one thing or place, and 'they' for more than one.|ایک چیز کے لیے it اور زیادہ کے لیے they استعمال کریں۔|اک شے لئی it تے بوہتیاں لئی they ورتو۔",
					questions: [
						{
							id: "e1-1",
							type: "mcq",
							prompt: "Which word is a noun in: 'The boy plays cricket.'?|جملے 'The boy plays cricket.' میں اسم کون سا ہے؟|جملے 'The boy plays cricket.' وچ ناں کیہڑا اے؟",
							options: ["The", "plays", "boy", "quickly"],
							answer: "2",
							explain: "'boy' names a person (and 'cricket' names a game).|'boy' ایک شخص کا نام ہے۔|'boy' اک بندے دا ناں اے۔",
						},
						{
							id: "e1-2",
							type: "mcq",
							prompt: "Replace 'Ali and I' with the right pronoun.|'Ali and I' کی جگہ درست ضمیر چنیں۔|'Ali and I' دی تھاں ٹھیک پڑناں چنو۔",
							options: ["he", "she", "we", "it"],
							answer: "2",
							explain: "When you include yourself ('I') with someone else, use 'we'.|جب آپ خود بھی شامل ہوں تو 'we' لگتا ہے۔|جدوں تسیں وی شامل ہوؤ تے 'we' لگدا اے۔",
						},
					],
				},
				{
					id: "english-u1-l2",
					title: "Verbs & Adjectives|فعل اور صفت|فعل تے صفت",
					summary:
						"Spot action words (verbs) and describing words (adjectives).|کام کے الفاظ (فعل) اور خوبی بتانے والے الفاظ (صفت) پہچانیں۔|کم دے لفظ (فعل) تے خوبی دے لفظ (صفت) پچھانو۔",
					body: "A verb tells what someone or something does (sing, jump, write). An adjective describes a noun — its colour, size, shape, or feeling (green leaf, tall tree, kind friend).|فعل کام بتاتا ہے جیسے لکھنا یا کودنا۔ صفت اسم کی خوبی یا حالت بتاتی ہے جیسے سبز پتا یا اونچا درخت۔|فعل کم دسدا اے۔ صفت ناں دی خوبی یا رنگ روپ دسدی اے۔",
					example:
						"A bright kite flies high. ('bright' = adjective, 'flies' = verb)|A bright kite flies high. (bright صفت، flies فعل)|bright صفت اے تے flies فعل۔",
					tip: "Ask 'What is happening?' to find the verb!|فعل ڈھونڈنے کے لیے پوچھیں: کیا کام ہو رہا ہے؟|فعل لبھن لئی پچھو: کی کم ہو ریا اے؟",
					questions: [
						{
							id: "e1-3",
							type: "mcq",
							prompt: "Find the adjective: 'Noor carried a heavy bag.'|'Noor carried a heavy bag.' میں صفت چنیں۔|'Noor carried a heavy bag.' وچ صفت چنو۔",
							options: ["Noor", "carried", "heavy", "bag"],
							answer: "2",
							explain: "'heavy' describes the bag, so it is an adjective.|'heavy' بستے کی خاصیت بتاتا ہے۔|'heavy' بستے دی خوبی دسدا اے۔",
						},
						{
							id: "e1-4",
							type: "tf",
							prompt: "True or False: In 'Birds sing loudly', the verb is 'sing'.|درست یا غلط: 'Birds sing loudly' میں فعل 'sing' ہے۔|ٹھیک یا غلط: 'Birds sing loudly' وچ فعل 'sing' اے۔",
							answer: "true",
							explain: "'sing' is the action the birds do.|'sing' وہ کام ہے جو پرندے کر رہے ہیں۔|'sing' اوہ کم اے جو پنچھی کردے نیں۔",
						},
					],
				},
				{
					id: "english-u1-l3",
					title: "Articles & Prepositions|حروف تعریف اور حروف جار|حرف تعریف تے جار",
					summary:
						"Use a, an, the correctly and show position with in, on, under, between.|a، an، the کا درست استعمال اور جگہ بتانے والے الفاظ سیکھیں۔|a، an، the تے تھاں دسن والے لفظ سکھو۔",
					body: "Use 'a' before consonant sounds (a book) and 'an' before vowel sounds (an apple, an hour). Use 'the' for a specific or unique thing (the sun). Prepositions show place or time: in, on, under, beside, between.|حرف صحیح کی آواز سے پہلے a اور حرف علت کی آواز سے پہلے an لگائیں۔ مخصوص چیز کے لیے the لگائیں۔ حروف جار (in, on, under) جگہ بتاتے ہیں۔|آواز ویکھ کے a یا an تے خاص شے لئی the لاؤ۔ in, on, under تھاں دسدے نیں۔",
					example:
						"I ate an orange sitting under the big tree.|I ate an orange sitting under the big tree.|I ate an orange sitting under the big tree.",
					tip: "Listen to the starting SOUND, not just the letter (an honest boy).|حرف نہیں، شروع کی آواز سن کر a یا an چنیں۔|اکھر نہیں، شروع دی آواز سن کے a یا an چنو۔",
					questions: [
						{
							id: "e1-5",
							type: "blank",
							prompt: "Fill in a or an: She bought ___ umbrella.|a یا an بھریں: She bought ___ umbrella.|a یا an بھرو: She bought ___ umbrella.",
							answer: "an",
							explain: "'umbrella' starts with a vowel sound (/u/), so use 'an'.|'umbrella' کی پہلی آواز vowel ہے، اس لیے an۔|'umbrella' دی آواز واول اے، ایس لئی an۔",
						},
						{
							id: "e1-6",
							type: "mcq",
							prompt: "Choose the preposition: 'The cat is sleeping ___ the table.'|درست حرف چنیں: 'The cat is sleeping ___ the table.'|ٹھیک لفظ چنو: 'The cat is sleeping ___ the table.'",
							options: ["under", "happy", "fast", "cat"],
							answer: "0",
							explain: "'under' shows the position of the cat relative to the table.|'under' بلی کی جگہ بتاتا ہے۔|'under' بلی دی تھاں دسدا اے۔",
						},
					],
				},
			],
		},
		{
			id: "english-u2",
			title: "Vocabulary & Spelling|ذخیرہ الفاظ اور املا|لفظ تے ہجے",
			summary:
				"Grow your word bank with synonyms, antonyms and tricky spellings.|مترادف، متضاد اور مشکل الفاظ کی املا سیکھیں۔|ہم معنی، الٹ تے اوکھے لفظاں دے ہجے سکھو۔",
			match: [
				["Synonym of 'happy'|happy کا مترادف|happy دا ہم معنی", "glad"],
				["Antonym of 'hot'|hot کا متضاد|hot دا الٹ", "cold"],
				["Grows crops|فصلیں اگاتا ہے|فصلاں اگاندا اے", "farmer"],
				["Treats illness|علاج کرتا ہے|علاج کردا اے", "doctor"],
			],
			lessons: [
				{
					id: "english-u2-l1",
					title: "Synonyms|مترادف الفاظ|ہم معنی لفظ",
					summary:
						"Choose words with similar meanings to make writing lively.|ایک جیسے معنی والے الفاظ سے اپنی تحریر بہتر بنائیں۔|اک جیہے معنی والے لفظ ورتو۔",
					body: "Synonyms are different words that have almost the same meaning. Using synonyms stops your writing from sounding boring or repetitive.|مترادف وہ الفاظ ہیں جن کے معنی ملتے جلتے ہیں۔ ان کے استعمال سے تحریر دلچسپ بنتی ہے۔|ہم معنی لفظ اوہ نیں جنہاں دے معنی رلدے ہون۔",
					example:
						"big → large, fast → quick, silent → quiet, begin → start, clever → smart.|big → large، fast → quick، begin → start۔|big → large، fast → quick، begin → start۔",
					tip: "Replace the word in the sentence to check if the meaning stays the same.|معنی جانچنے کے لیے لفظ کو جملے میں بدل کر پڑھیں۔|جملے وچ بدل کے پڑھ کے ویکھو۔",
					questions: [
						{
							id: "e2-1",
							type: "mcq",
							prompt: "Which word is a synonym for 'quick'?|'quick' کا مترادف کون سا ہے؟|'quick' دا ہم معنی کیہڑا اے؟",
							options: ["slow", "fast", "loud", "small"],
							answer: "1",
							explain: "'fast' and 'quick' both mean moving at high speed.|'fast' اور 'quick' دونوں کا مطلب تیز ہے۔|دوہاں دا مطلب تیز اے۔",
						},
						{
							id: "e2-2",
							type: "tf",
							prompt: "True or False: 'finish' and 'end' are synonyms.|درست یا غلط: 'finish' اور 'end' مترادف ہیں۔|ٹھیک یا غلط: 'finish' تے 'end' ہم معنی نیں۔",
							answer: "true",
							explain: "Both words mean to complete or stop something.|دونوں الفاظ کا مطلب ختم کرنا ہے۔|دوہاں دا مطلب مکنا اے۔",
						},
					],
				},
				{
					id: "english-u2-l2",
					title: "Antonyms|متضاد الفاظ|الٹ لفظ",
					summary:
						"Match words with their exact opposite meanings.|الٹ معنی رکھنے والے الفاظ پہچانیں۔|الٹ معنی والے لفظ پچھانو۔",
					body: "Antonyms are words that have opposite meanings. Learning pairs of opposites helps you understand stories and explain differences clearly.|متضاد وہ الفاظ ہیں جن کے معنی ایک دوسرے کے الٹ ہوتے ہیں۔|الٹ لفظاں دے معنی وکھرے تے الٹ ہوندے نیں۔",
					example:
						"early ↔ late, open ↔ closed, strong ↔ weak, empty ↔ full, wide ↔ narrow.|early ↔ late، open ↔ closed، empty ↔ full۔|early ↔ late، open ↔ closed، empty ↔ full۔",
					tip: "Think of a pair like day and night whenever you hear 'antonym'.|متضاد کے لیے دن اور رات کی مثال یاد رکھیں۔|الٹ لئی دن تے رات دی مثال یاد رکھو۔",
					questions: [
						{
							id: "e2-3",
							type: "mcq",
							prompt: "Choose the antonym of 'strong'.|'strong' کا متضاد چنیں۔|'strong' دا الٹ چنو۔",
							options: ["brave", "weak", "heavy", "tall"],
							answer: "1",
							explain: "'weak' is the opposite of 'strong'.|'weak' کا مطلب کمزور ہے جو مضبوط کا الٹ ہے۔|'weak' دا مطلب کمزور اے۔",
						},
						{
							id: "e2-4",
							type: "blank",
							prompt: "Opposite of 'open': ___|'open' کا الٹ: ___|'open' دا الٹ: ___",
							answer: "closed",
							explain: "The opposite of open is closed.|'open' کا الٹ 'closed' ہے۔|'open' دا الٹ 'closed' اے۔",
						},
					],
				},
				{
					id: "english-u2-l3",
					title: "Spelling & Word Families|املا اور ذخیرہ الفاظ|ہجے تے لفظ",
					summary:
						"Fix common Grade 5 spelling mistakes and read carefully by syllables.|عام املا کی غلطیاں درست کریں اور ہجے سمجھیں۔|عام ہجے دیاں غلطیاں ٹھیک کرو۔",
					body: "Break long words into smaller chunks (syllables) to remember their spelling: be-cause, beau-ti-ful, li-bra-ry, friend. Look carefully for silent letters too, like in 'school' and 'know'.|لمبے الفاظ کو حصوں میں توڑ کر یاد کریں جیسے li-bra-ry اور be-cause۔ خاموش حروف پر بھی نظر رکھیں۔|لمبے لفظاں نوں ٹوٹیاں وچ توڑ کے یاد کرو۔",
					example:
						"becuase → because, freind → friend, scool → school, libary → library.|becuase → because، freind → friend، libary → library۔|becuase → because، freind → friend۔",
					tip: "Say 'I'll be your friend to the END' to spell 'friend' right!|'friend' یاد رکھنے کے لیے آخر میں 'end' یاد رکھیں۔|'friend' دے آخر وچ 'end' یاد رکھو۔",
					questions: [
						{
							id: "e2-5",
							type: "mcq",
							prompt: "Choose the correct spelling.|درست املا چنیں۔|ٹھیک ہجے چنو۔",
							options: ["becuase", "because", "beacuse", "becaus"],
							answer: "1",
							explain: "The right spelling is b-e-c-a-u-s-e.|درست املا because ہے۔|ٹھیک ہجے because اے۔",
						},
						{
							id: "e2-6",
							type: "mcq",
							prompt: "Choose the correct spelling.|درست املا چنیں۔|ٹھیک ہجے چنو۔",
							options: ["libary", "librery", "library", "libery"],
							answer: "2",
							explain: "Remember the middle 'r': li-bra-ry.|درمیان میں 'r' آتا ہے: li-bra-ry۔|وچکار 'r' آؤندا اے: library۔",
						},
					],
				},
			],
		},
		{
			id: "english-u3",
			title: "Tenses & Sentences|زمانے اور جملہ سازی|ویلے تے جملہ بنانا",
			summary:
				"Talk about past, present and future clearly with proper punctuation.|ماضی، حال اور مستقبل کے جملے اور رموز اوقاف سیکھیں۔|گزرے، ہن دے تے آؤن والے ویلے دے جملے سکھو۔",
			match: [
				["Past tense|زمانہ ماضی|لنگھیا ویلا", "walked"],
				["Present tense|زمانہ حال|ہن دا ویلا", "walks"],
				["Future tense|زمانہ مستقبل|آؤن والا ویلا", "will walk"],
				["Question mark|سوالیہ نشان|سوالیہ نشان", "?"],
			],
			lessons: [
				{
					id: "english-u3-l1",
					title: "Present & Past Tense|حال اور ماضی|ہن تے لنگھیا ویلا",
					summary:
						"Use time clues like 'every day' and 'yesterday' to pick the verb form.|وقت کے اشاروں سے درست فعل کی شکل چنیں۔|ویلے دے اشاریاں نال ٹھیک فعل چنو۔",
					body: "Present simple talks about habits (I play every day; he plays). Past simple talks about finished actions (I played yesterday). Some irregular verbs change shape: go → went, eat → ate, see → saw.|حال سادہ عادت بتاتا ہے اور ماضی سادہ ختم ہوئے کام کو۔ کچھ فعل بدل جاتے ہیں جیسے go → went اور eat → ate۔|حال عادت دسدا اے تے ماضی لنگھیا کم۔ کجھ فعل بدل جاندے نیں جویں go → went۔",
					example:
						"Every morning Ali walks to school. Yesterday Ali walked to school.|Every morning → walks | Yesterday → walked.|Every morning → walks | Yesterday → walked۔",
					diagram: "tenses",
					tip: "Words like 'yesterday' and 'last week' point to past tense!|'yesterday' اور 'last week' ہمیشہ ماضی کی نشانی ہیں۔|ایہ لفظ لنگھے ویلے دی نشانی نیں۔",
					questions: [
						{
							id: "e3-1",
							type: "blank",
							prompt: "Yesterday I ___ to school. (go)|Yesterday I ___ to school. (go)|Yesterday I ___ to school. (go)",
							answer: "went",
							explain: "The past tense of 'go' is 'went'.|'go' کی ماضی شکل 'went' ہے۔|'go' دی ماضی شکل 'went' اے۔",
						},
						{
							id: "e3-2",
							type: "mcq",
							prompt: "Choose the right verb: 'Every day Mina ___ books.'|درست فعل چنیں: 'Every day Mina ___ books.'|ٹھیک فعل چنو: 'Every day Mina ___ books.'",
							options: ["readed", "reads", "will reading", "reading"],
							answer: "1",
							explain: "For 'he/she/it' in present simple habits, add -s: 'reads'.|واحد کے لیے حال سادہ میں s لگتا ہے۔|اک بندے لئی s لگدا اے۔",
						},
					],
				},
				{
					id: "english-u3-l2",
					title: "Future Tense|زمانہ مستقبل|آؤن والا ویلا",
					summary:
						"Describe plans and predictions with 'will' plus the base verb.|آنے والے کاموں کے لیے will کا استعمال سیکھیں۔|آؤن والے کماں لئی will ورتنا سکھو۔",
					body: "To talk about what will happen later, tomorrow, or next week, put 'will' before the base verb (without -s or -ed). Example: I will study tonight. We will visit Lahore tomorrow.|آنے والے وقت کے لیے فعل کی پہلی شکل سے پہلے 'will' لگائیں، جیسے will study یا will visit۔|آؤن والے ویلے لئی فعل توں پہلاں will لاؤ۔",
					example:
						"Tomorrow the school will plant five trees.|Tomorrow the school will plant five trees.|Tomorrow the school will plant five trees.",
					diagram: "tenses",
					tip: "After 'will', always use the plain verb: 'will go', never 'will went'.|'will' کے بعد ہمیشہ فعل کی پہلی شکل لگائیں۔|'will' توں بعد ہمیشہ پہلی شکل لاؤ۔",
					questions: [
						{
							id: "e3-3",
							type: "mcq",
							prompt: "Complete: 'Tomorrow we ___ our grandparents.'|مکمل کریں: 'Tomorrow we ___ our grandparents.'|پورا کرو: 'Tomorrow we ___ our grandparents.'",
							options: ["visited", "will visit", "visits", "will visited"],
							answer: "1",
							explain: "'Tomorrow' shows future time, so use 'will visit'.|'Tomorrow' مستقبل بتاتا ہے، اس لیے will visit۔|'Tomorrow' آؤن والا ویلا دسدا اے۔",
						},
						{
							id: "e3-4",
							type: "tf",
							prompt: "True or False: 'She will goes home' is correct English.|درست یا غلط: 'She will goes home' درست جملہ ہے۔|ٹھیک یا غلط: 'She will goes home' ٹھیک جملہ اے۔",
							answer: "false",
							explain: "After 'will', use the base verb 'go': 'She will go home'.|درست جملہ She will go home ہے۔|ٹھیک جملہ She will go home اے۔",
						},
					],
				},
				{
					id: "english-u3-l3",
					title: "Sentence Order & Punctuation|جملے کی ترتیب اور رموز اوقاف|جملہ ترتیب تے نشان",
					summary:
						"Start with a capital letter, keep Subject-Verb-Object order, and end cleanly.|بڑے حرف سے شروع کریں، ترتیب درست رکھیں اور آخر میں درست علامت لگائیں۔|وڈے اکھر نال شروع کرو تے ٹھیک نشان لاؤ۔",
					body: "A clear English sentence begins with a capital letter and follows Subject + Verb + Object order. End statements with a full stop (.), questions with (?), and strong feelings with (!). Use commas (,) in lists.|انگریزی جملہ بڑے حرف سے شروع ہوتا ہے اور فاعل + فعل + مفعول کی ترتیب رکھتا ہے۔ آخر میں (.)، (?) یا (!) لگائیں۔|جملہ وڈے اکھر نال شروع کرو تے آخر وچ نشان لاؤ۔",
					example:
						"Red, blue, and green are bright colours. Where is my book? Wow, we won!|Red, blue, and green are bright. Where is my book?|Red, blue, and green are bright. Where is my book?",
					diagram: "sentence-parts",
					tip: "Read your sentence aloud — pause where a comma or full stop belongs.|جملہ بلند آواز میں پڑھیں تاکہ درست وقفہ معلوم ہو۔|جملہ اچی پڑھ کے وقفہ ویکھو۔",
					questions: [
						{
							id: "e3-5",
							type: "blank",
							prompt: "Add the end mark: Where is your bag ___|آخری علامت لکھیں: Where is your bag ___|آخری نشان لکھو: Where is your bag ___",
							answer: "?",
							explain: "It asks a question, so it needs a question mark (?).|یہ سوال ہے، اس لیے سوالیہ نشان (?)۔|ایہ سوال اے، ایس لئی (?)۔",
						},
						{
							id: "e3-6",
							type: "mcq",
							prompt: "Which sentence is in the correct order?|کون سا جملہ درست ترتیب میں ہے؟|کیہڑا جملہ ٹھیک ترتیب وچ اے؟",
							options: ["Books reads Ali.", "Reads Ali books.", "Ali reads books.", "Ali books reads."],
							answer: "2",
							explain: "Subject (Ali) + Verb (reads) + Object (books).|فاعل + فعل + مفعول: Ali reads books.۔|Ali reads books. ٹھیک اے۔",
						},
					],
				},
			],
		},
		{
			id: "english-u4",
			title: "Reading & Paragraph Writing|فہم عبارت اور پیراگراف نویسی|لکھت دی سمجھ تے پیراگراف",
			summary:
				"Read short stories for clues and write clear, organised paragraphs.|عبارت سے اشارے تلاش کریں اور صاف پیراگراف لکھیں۔|عبارت وچوں اشارے لبھو تے صاف پیراگراف لکھو۔",
			match: [
				["Topic sentence|مرکزی جملہ|وڈا جملہ", "states main idea|مرکزی خیال بتاتا ہے|مکھ گل دسدا اے"],
				["Supporting details|تفصیلی جملے|تفصیلی جملے", "give examples|مثالیں دیتے ہیں|مثالاں دیندے نیں"],
				["Closing sentence|آخری جملہ|آخری جملہ", "wraps up|بات مکمل کرتا ہے|گل مکاؤندا اے"],
				["Clue in story|کہانی کا اشارہ|کہانی دا اشارہ", "helps infer|سمجھنے میں مدد|سمجھن وچ مدد"],
			],
			lessons: [
				{
					id: "english-u4-l1",
					title: "Reading for Facts|حقائق تلاش کرنا|معلومات لبھنا",
					summary:
						"Answer Who, What, When and Where questions using the passage.|عبارت پڑھ کر کون، کیا، کب اور کہاں کے جواب ڈھونڈیں۔|عبارت پڑھ کے کون، کی، کدوں تے کتھے دے جواب لبھو۔",
					body: "Passage: 'On Friday morning, Hamza took a blue bus to Lahore to visit his cousin. He packed a storybook and two apples.' Good readers look back inside the passage to verify every fact.|عبارت: جمعہ کی صبح حمزہ نیلی بس میں کزن سے ملنے لاہور گیا۔ اس نے کہانی کی کتاب اور دو سیب رکھے۔ درست جواب کے لیے عبارت دوبارہ دیکھیں۔|لکھت: جمعے دی سویر حمزہ نیلی بس وچ لاہور گیا۔ جواب لکھن لئی فیر پڑھو۔",
					example:
						"When? Friday morning. Where? Lahore. Vehicle? Blue bus.|کب؟ جمعہ کی صبح۔ کہاں؟ لاہور۔ سواری؟ نیلی بس۔|کدوں؟ جمعہ سویر۔ کتھے؟ لاہور۔",
					tip: "Look for question words: Who (person), When (time), Where (place).|سوالیہ الفاظ دیکھیں: کون، کب، کہاں۔|سوال دے لفظ ویکھو: کون، کدوں، کتھے۔",
					questions: [
						{
							id: "e4-1",
							type: "mcq",
							prompt: "Which city did Hamza visit?|حمزہ کس شہر گیا؟|حمزہ کیہڑے شہر گیا؟",
							options: ["Karachi", "Multan", "Lahore", "Quetta"],
							answer: "2",
							explain: "The passage clearly says he took a blue bus to Lahore.|عبارت میں لاہور لکھا ہے۔|عبارت وچ لاہور لکھیا اے۔",
						},
						{
							id: "e4-2",
							type: "mcq",
							prompt: "What colour was the bus?|بس کا رنگ کیا تھا؟|بس دا رنگ کی سی؟",
							options: ["Red", "Blue", "Green", "Yellow"],
							answer: "1",
							explain: "The story says 'a blue bus'.|کہانی میں نیلی بس لکھا ہے۔|کہانی وچ نیلی بس لکھیا اے۔",
						},
					],
				},
				{
					id: "english-u4-l2",
					title: "Making Inferences|اشاروں سے نتیجہ|اشاریاں توں سمجھ",
					summary:
						"Use clues from the text plus what you know to predict what happens.|متن کے اشاروں سے چھپی ہوئی بات سمجھیں۔|لکھت دے اشاریاں توں گل سمجھو۔",
					body: "Passage: 'Sana looked up at dark clouds, grabbed her umbrella, and hurried toward the library to return a book.' Writers don't always state everything directly. Clouds + umbrella tell us Sana expects rain.|ثنا نے کالے بادل دیکھے، چھتری لی اور کتاب لوٹانے کتب خانے چلی گئی۔ بادل اور چھتری اشارہ ہیں کہ بارش متوقع ہے۔|ثنا نے کالے بدل ویکھے تے چھتری لئی۔ ایہ اشارہ اے کہ مینہ پے سکدا اے۔",
					example:
						"Clue: dark clouds + umbrella → Inference: It might rain soon.|اشارہ: بادل + چھتری → نتیجہ: بارش ہونے والی ہے۔|اشارہ: بدل + چھتری → نتیجہ: مینہ آؤن والا اے۔",
					tip: "Clue in the text + your own knowledge = smart guess (inference).|عبارت کا اشارہ + آپ کا علم = درست اندازہ۔|اشارہ + تہاڈی سمجھ = ٹھیک اندازہ۔",
					questions: [
						{
							id: "e4-3",
							type: "mcq",
							prompt: "Why did Sana take an umbrella?|ثنا نے چھتری کیوں لی؟|ثنا نے چھتری کیوں لئی؟",
							options: ["To play cricket", "She expected rain", "To feed birds", "To draw"],
							answer: "1",
							explain: "Dark clouds and an umbrella are strong clues for rain.|گہرے بادل اور چھتری بارش کا اشارہ ہیں۔|کالے بدل تے چھتری مینہ دا اشارہ نیں۔",
						},
						{
							id: "e4-4",
							type: "tf",
							prompt: "True or False: Sana went to the library to borrow a bicycle.|درست یا غلط: ثنا سائیکل لینے کتب خانے گئی۔|ٹھیک یا غلط: ثنا سائیکل لین لائبریری گئی۔",
							answer: "false",
							explain: "She went to return a book to the library.|وہ کتاب واپس کرنے کتب خانے گئی تھی۔|اوہ کتاب موڑن گئی سی۔",
						},
					],
				},
				{
					id: "english-u4-l3",
					title: "Paragraph Writing|پیراگراف نویسی|پیراگراف لکھنا",
					summary:
						"Build a strong paragraph with a topic sentence, details, and a closing.|مرکزی جملے، تفصیل اور اختتامی جملے سے اچھا پیراگراف لکھیں۔|وڈے جملے، تفصیل تے آخری جملے نال پیراگراف لکھو۔",
					body: "A good Grade 5 paragraph has three parts: (1) Topic sentence — states the main idea. (2) 2–3 Supporting sentences — share facts or examples. (3) Closing sentence — sums up your thought clearly.|اچھے پیراگراف کے تین حصے ہوتے ہیں: (1) مرکزی جملہ، (2) تفصیلی جملے، اور (3) اختتامی جملہ۔|چنگے پیراگراف دے تن حصے ہوندے نیں: وڈا جملہ، تفصیل تے آخری جملہ۔",
					example:
						"My school garden is wonderful. (Topic) It has roses, shade trees, and a clean path. (Detail) I love reading there at break time. (Closing)|My school garden is wonderful... (مرکزی، تفصیل، اختتام)|مرکزی، تفصیل تے اختتام۔",
					diagram: "story-steps",
					tip: "Keep every sentence in a paragraph about the same main topic.|پیراگراف کے تمام جملے ایک ہی موضوع پر رکھیں۔|سارے جملے اک ای موضوع تے رکھو۔",
					questions: [
						{
							id: "e4-5",
							type: "mcq",
							prompt: "What does a topic sentence do?|مرکزی جملہ کیا کام کرتا ہے؟|وڈا جملہ کی کردا اے؟",
							options: ["Ends the story", "States the main idea", "Lists page numbers", "Asks a riddle"],
							answer: "1",
							explain: "The topic sentence introduces what the whole paragraph is about.|مرکزی جملہ پورے پیراگراف کا خیال بتاتا ہے۔|وڈا جملہ سارے پیراگراف دا خیال دسدا اے۔",
						},
						{
							id: "e4-6",
							type: "tf",
							prompt: "True or False: A good paragraph stays on one main idea.|درست یا غلط: اچھا پیراگراف ایک ہی مرکزی خیال پر رہتا ہے۔|ٹھیک یا غلط: چنگا پیراگراف اک ای موضوع تے رہندا اے۔",
							answer: "true",
							explain: "Staying on one topic makes your writing easy to follow.|ایک خیال پر رہنے سے تحریر صاف اور سمجھنے میں آسان ہوتی ہے۔|اک خیال نال لکھت صاف ہوندی اے۔",
						},
					],
				},
			],
		},
	],
};
