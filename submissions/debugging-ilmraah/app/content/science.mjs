export const science = {
	slug: "science",
	index: 3,
	version: 1,
	title: "Science|سائنس|سائنس",
	description:
		"Plants, animals, human body, matter, energy, water cycle, weather and environment.|پودے، جانور، انسانی جسم، مادہ، توانائی، پانی کا چکر، موسم اور ماحول۔|بوٹے، جانور، انسانی جسم، مادہ، توانائی، پانی دا چکر، موسم تے ماحول۔",
	color: "#0284C7",
	units: [
		{
			id: "science-u1",
			title: "Living Things & Human Body|جاندار اور انسانی جسم|جیوندے تے انسانی جسم",
			summary:
				"Explore plants, animal groups, food chains and major organs of the body.|پودے، جانور، غذائی زنجیر اور انسانی جسم کے اعضا سمجھیں۔|بوٹے، جانور، خوراک دی زنجیر تے انسانی جسم دے حصے سمجھو۔",
			match: [
				["Heart|دل|دل", "Pumps blood|خون پمپ کرتا ہے|لہو بھیجدا اے"],
				["Lungs|پھیپھڑے|پھیپھڑے", "Gas exchange|سانس کا عمل|ساہ دا کم"],
				["Brain|دماغ|دماغ", "Controls thinking|سوچ اور کنٹرول|سوچ دا مرکز"],
				["Roots|جڑیں|جڑاں", "Absorb water|پانی جذب کرتی ہیں|پانی کھچدیاں نیں"],
			],
			lessons: [
				{
					id: "science-u1-l1",
					title: "Plants & Their Parts|پودے اور ان کے حصے|بوٹے تے اوہناں دے حصے",
					summary:
						"Discover how roots, stems and leaves keep a plant alive and growing.|جڑیں، تنا اور پتے مل کر پودے کو کیسے زندہ رکھتے ہیں۔|جڑاں، تنا تے پتے بوٹے نوں کیویں زندہ رکھدے نیں۔",
					body: "Roots hold the plant in soil and absorb water and minerals. The stem supports the plant and carries water upward. Leaves use sunlight, water, and carbon dioxide to make food.|جڑیں مٹی سے پانی اور معدنیات لیتی ہیں۔ تنا پودے کو سہارا دیتا ہے اور پانی اوپر پہنچاتا ہے۔ پتے دھوپ، پانی اور ہوا سے غذا بناتے ہیں۔|جڑاں مٹی توں پانی لیندیاں نیں۔ تنا بوٹے نوں سنبھالدا اے۔ پتے دھپ، پانی تے ہوا نال خوراک بناندے نیں۔",
					example:
						"Sunlight + water + carbon dioxide → food inside green leaves.|دھوپ + پانی + کاربن ڈائی آکسائیڈ ← پتوں میں غذا۔|دھپ + پانی + ہوا ← پتیاں وچ خوراک۔",
					diagram: "plant-parts",
					tip: "Green leaves are the 'kitchen' of the plant!|سبز پتے پودے کا باورچی خانہ ہوتے ہیں۔|ہرے پتے بوٹے دا باورچی خانہ نیں۔",
					questions: [
						{
							id: "s1-1",
							type: "mcq",
							prompt: "Which part of a plant absorbs water from the soil?|پودے کا کون سا حصہ مٹی سے پانی لیتا ہے؟|بوٹے دا کیہڑا حصہ مٹی توں پانی لیندا اے؟",
							options: ["Flower", "Leaf", "Root", "Seed"],
							answer: "2",
							explain: "Roots grow underground to absorb water and minerals.|جڑیں زمین کے اندر سے پانی جذب کرتی ہیں۔|جڑاں مٹی توں پانی کھچدیاں نیں۔",
						},
						{
							id: "s1-2",
							type: "tf",
							prompt: "True or False: Leaves make most of the plant's food.|درست یا غلط: زیادہ تر غذا پتے بناتے ہیں۔|ٹھیک یا غلط: بوہتی خوراک پتے بناندے نیں۔",
							answer: "true",
							explain: "Leaves use sunlight, water, and carbon dioxide to make food.|پتے سورج کی روشنی سے غذا بناتے ہیں۔|پتے دھپ نال خوراک بناندے نیں۔",
						},
					],
				},
				{
					id: "science-u1-l2",
					title: "Animals & Food Chains|جانور اور غذائی زنجیر|جانور تے خوراک دی زنجیر",
					summary:
						"Classify animals by body features and follow energy in a food chain.|جانوروں کے گروہ اور غذائی زنجیر میں توانائی کا راستہ سمجھیں۔|جانوراں دیاں ٹولیاں تے خوراک دی زنجیر سمجھو۔",
					body: "Birds have feathers and beaks. Mammals feed their young milk. Insects have six legs. A food chain shows how energy moves: Grass (producer) → Rabbit (first consumer) → Fox (second consumer).|پرندوں کے پر ہوتے ہیں، دودھ پلانے والے بچوں کو دودھ پلاتے ہیں اور حشرات کی 6 ٹانگیں ہوتی ہیں۔ غذائی زنجیر: گھاس ← خرگوش ← لومڑی۔|پنچھی دے پر ہوندے نیں، کیڑیاں دیاں 6 لتاں۔ خوراک دی زنجیر: گھاہ ← خرگوش ← لومڑی۔",
					example:
						"Sun → Grass (producer) → Rabbit → Fox.|سورج ← گھاس ← خرگوش ← لومڑی۔|سورج ← گھاہ ← خرگوش ← لومڑی۔",
					diagram: "food-chain",
					tip: "Every food chain starts with a green plant that makes its own food.|ہر غذائی زنجیر سبز پودے سے شروع ہوتی ہے۔|ہر خوراک دی زنجیر ہرے بوٹے توں شروع ہوندی اے۔",
					questions: [
						{
							id: "s1-3",
							type: "mcq",
							prompt: "How many legs does an insect have?|ایک حشرے (کیڑے) کی کتنی ٹانگیں ہوتی ہیں؟|اک کیڑے دیاں کنیاں لتاں ہوندیاں نیں؟",
							options: ["4", "6", "8", "10"],
							answer: "1",
							explain: "All insects have 6 legs.|تمام حشرات کی 6 ٹانگیں ہوتی ہیں۔|سارے کیڑیاں دیاں 6 لتاں ہوندیاں نیں۔",
						},
						{
							id: "s1-4",
							type: "mcq",
							prompt: "In Grass → Rabbit → Fox, which is the producer?|گھاس ← خرگوش ← لومڑی میں پیدا کنندہ کون ہے؟|گھاہ ← خرگوش ← لومڑی وچ خوراک بناؤن والا کون اے؟",
							options: ["Rabbit", "Fox", "Grass", "Water"],
							answer: "2",
							explain: "Grass is a green plant that makes food using sunlight.|گھاس سورج کی روشنی سے خود غذا بناتی ہے۔|گھاہ خود خوراک بناندی اے۔",
						},
					],
				},
				{
					id: "science-u1-l3",
					title: "Human Body Organs|انسانی جسم کے اعضا|انسانی جسم دے حصے",
					summary:
						"Learn the main job of the brain, heart, lungs and kidneys.|دماغ، دل، پھیپھڑوں اور گردوں کا بنیادی کام جانیں۔|دماغ، دل، پھیپھڑیاں تے گردیاں دا کم جانو۔",
					body: "The brain controls thinking and movement. The heart pumps blood around the body. The lungs handle gas exchange when you breathe. The kidneys filter blood to remove waste and form urine.|دماغ سوچنے اور حرکت کا مرکز ہے۔ دل خون پمپ کرتا ہے۔ پھیپھڑے سانس کے ذریعے گیسوں کا تبادلہ کرتے ہیں۔ گردے خون صاف کرتے ہیں۔|دماغ سوچ دا مرکز اے۔ دل لہو بھیجدا اے۔ پھیپھڑے ساہ چلاؤندے نیں۔ گردے لہو صاف کردے نیں۔",
					example:
						"Heart beats steadily to deliver oxygen carried in blood.|دل لگاتار دھڑک کر خون پورے جسم میں پہنچاتا ہے۔|دل سارے جسم نوں لہو پہنچاؤندا اے۔",
					diagram: "human-body",
					tip: "Drink clean water and exercise daily to keep your organs healthy!|اعضا کو صحت مند رکھنے کے لیے صاف پانی پیئیں اور ورزش کریں۔|صحت لئی صاف پانی پیو تے روز ورزش کرو۔",
					questions: [
						{
							id: "s1-5",
							type: "mcq",
							prompt: "Which organ pumps blood through your body?|کون سا عضو پورے جسم میں خون پمپ کرتا ہے؟|کیہڑا حصہ جسم وچ لہو بھیجدا اے؟",
							options: ["Lungs", "Heart", "Kidney", "Stomach"],
							answer: "1",
							explain: "The heart is a strong muscle that pumps blood.|دل خون کو پورے جسم میں پمپ کرتا ہے۔|دل لہو نوں پمپ کردا اے۔",
						},
						{
							id: "s1-6",
							type: "tf",
							prompt: "True or False: Kidneys filter blood to form urine.|درست یا غلط: گردے خون چھان کر پیشاب بناتے ہیں۔|ٹھیک یا غلط: گردے لہو چھان کے پیشاب بناندے نیں۔",
							answer: "true",
							explain: "Kidneys clean waste out of our blood.|گردے خون سے فاضل مادے الگ کرتے ہیں۔|گردے لہو وچوں گند کڈھدے نیں۔",
						},
					],
				},
			],
		},
		{
			id: "science-u2",
			title: "Matter & Energy|مادہ اور توانائی|مادہ تے توانائی",
			summary:
				"Compare solids, liquids and gases and learn forms of energy.|ٹھوس، مائع اور گیس کا فرق اور توانائی کی شکلیں جانیں۔|ٹھوس، مائع، گیس تے توانائی دیاں قسماں سمجھو۔",
			match: [
				["Solid|ٹھوس|ٹھوس", "Ice|برف|برف"],
				["Liquid|مائع|مائع", "Water|پانی|پانی"],
				["Gas|گیس|گیس", "Water vapour|بخارات|بھاپ"],
				["Stored in food|غذا میں محفوظ|خوراک وچ جمع", "Chemical energy|کیمیائی توانائی|کیمیائی توانائی"],
			],
			lessons: [
				{
					id: "science-u2-l1",
					title: "States of Matter|مادے کی حالتیں|مادے دیاں حالتاں",
					summary:
						"See how heating and cooling change matter between solid, liquid and gas.|گرمی اور ٹھنڈک سے مادے کی حالت کیسے بدلتی ہے۔|گرمی تے ٹھنڈک نال مادہ کیویں بدلدا اے۔",
					body: "A solid (like ice or wood) keeps its own shape. A liquid (like water) flows and takes the shape of its cup. A gas (like air or steam) spreads to fill any space. Heating melts ice into water and boils water into vapour.|ٹھوس اپنی شکل برقرار رکھتا ہے، مائع برتن کی شکل لیتا ہے اور گیس ہر طرف پھیل جاتی ہے۔ گرمی سے برف پانی اور پانی بخارات بنتا ہے۔|ٹھوس دی اپنی شکل ہوندی اے، مائع برتن ورگا بندا اے تے گیس کھلر جاندی اے۔",
					example:
						"Ice (solid) —heat→ Water (liquid) —heat→ Steam (gas).|برف (ٹھوس) ← پانی (مائع) ← بھاپ (گیس)۔|برف ← پانی ← بھاپ۔",
					diagram: "states-of-matter",
					tip: "Cooling reverses the change: vapour cools back into liquid drops!|ٹھنڈک سے بخارات واپس پانی کے قطرے بن جاتے ہیں۔|ٹھنڈ نال بھاپ فیر پانی بن جاندی اے۔",
					questions: [
						{
							id: "s2-1",
							type: "mcq",
							prompt: "Which of these is a liquid at room temperature?|ان میں سے عام درجہ حرارت پر مائع کیا ہے؟|ایہناں وچوں عام موسم وچ مائع کی اے؟",
							options: ["Stone", "Water", "Air", "Brick"],
							answer: "1",
							explain: "Water flows and takes the shape of its container.|پانی بہتا ہے اور برتن کی شکل اختیار کرتا ہے۔|پانی وگدا اے تے برتن دی شکل لیندا اے۔",
						},
						{
							id: "s2-2",
							type: "tf",
							prompt: "True or False: Gases keep one fixed shape.|درست یا غلط: گیس کی ایک مقررہ شکل ہوتی ہے۔|ٹھیک یا غلط: گیس دی اک پکی شکل ہوندی اے۔",
							answer: "false",
							explain: "Gases spread out to fill whatever space holds them.|گیس پھیل کر دستیاب جگہ بھر دیتی ہے۔|گیس کھلر کے ساری تھاں بھر دیندی اے۔",
						},
					],
				},
				{
					id: "science-u2-l2",
					title: "Forms of Energy|توانائی کی اقسام|توانائی دیاں قسماں",
					summary:
						"Recognise kinetic, chemical, light, sound and heat energy around you.|حرکی، کیمیائی، روشنی، آواز اور حرارت کی توانائی پہچانیں۔|حرکی، کیمیائی، چانن، آواز تے گرمی دی توانائی سمجھو۔",
					body: "Energy makes things move or change. Moving objects have kinetic energy. Food and batteries store chemical energy. Lamps give light energy, drums give sound energy, and the Sun gives both light and heat energy.|توانائی کام کرنے اور تبدیلی لانے کی طاقت ہے۔ حرکت میں حرکی توانائی اور غذا یا بیٹری میں کیمیائی توانائی ہوتی ہے۔ سورج روشنی اور حرارت دیتا ہے۔|توانائی کم کرن دی طاقت اے۔ خوراک وچ کیمیائی تے حرکت وچ حرکی توانائی ہوندی اے۔",
					example:
						"A rolling cricket ball has kinetic energy; a mango stores chemical energy.|لڑھکتی گیند میں حرکی اور آم میں کیمیائی توانائی ہوتی ہے۔|رڑھدی گیند وچ حرکی توانائی ہوندی اے۔",
					tip: "Energy cannot vanish — it changes from one form into another!|توانائی ختم نہیں ہوتی، ایک شکل سے دوسری میں بدلتی ہے۔|توانائی مُکدی نہیں، اک شکل توں دوجی وچ بدلدی اے۔",
					questions: [
						{
							id: "s2-3",
							type: "mcq",
							prompt: "Which energy is stored in food?|غذا میں کون سی توانائی محفوظ ہوتی ہے؟|خوراک وچ کیہڑی توانائی ہوندی اے؟",
							options: ["Sound", "Chemical", "Wind", "Shadow"],
							answer: "1",
							explain: "Food stores chemical energy that our body uses to move and grow.|غذا میں کیمیائی توانائی ہوتی ہے۔|خوراک وچ کیمیائی توانائی ہوندی اے۔",
						},
						{
							id: "s2-4",
							type: "mcq",
							prompt: "A moving bicycle has which type of energy?|چلتی ہوئی سائیکل میں کون سی توانائی ہے؟|چلدی سائیکل وچ کیہڑی توانائی اے؟",
							options: ["Kinetic energy", "Frozen energy", "Static shadow", "None"],
							answer: "0",
							explain: "Anything in motion has kinetic energy.|حرکت کرتی ہر چیز میں حرکی توانائی ہوتی ہے۔|حرکت کردی ہر شے وچ حرکی توانائی ہوندی اے۔",
						},
					],
				},
				{
					id: "science-u2-l3",
					title: "Electricity & Simple Circuits|بجلی اور سادہ سرکٹ|بجلی تے سوکھا سرکٹ",
					summary:
						"See why a bulb lights up only when the circuit path is closed.|سمجھیں کہ بلب صرف مکمل راستہ ہونے پر ہی کیوں جلتا ہے۔|بلب صرف پورے راہ نال ای کیوں بلدا اے۔",
					body: "A simple circuit has a cell (energy source), wires (copper conducts electricity well), a bulb, and a switch. Electricity flows only in a closed loop. A switch opens or closes the loop safely.|سادہ سرکٹ میں سیل، تانبے کی تار، بلب اور سوئچ ہوتا ہے۔ بجلی صرف بند اور مکمل راستے میں بہتی ہے۔ سوئچ راستہ کھولتا یا بند کرتا ہے۔|سرکٹ وچ سیل، تار، بلب تے سوئچ ہوندا اے۔ بجلی صرف پورے راہ وچ وگدی اے۔",
					example:
						"Cell → Wire → Switch (closed) → Bulb → Back to cell = Light!|سیل ← تار ← بند سوئچ ← بلب ← سیل = روشنی۔|سیل ← تار ← بند سوئچ ← بلب = چانن۔",
					diagram: "circuit",
					tip: "Safety first: Never touch bare wires or wall sockets with wet hands!|حفاظت: گیلے ہاتھوں سے سوئچ یا تار کو کبھی مت چھوئیں۔|بچاؤ: گلے ہتھاں نال بجلی دی تار نوں ہتھ نہ لاؤ۔",
					questions: [
						{
							id: "s2-5",
							type: "mcq",
							prompt: "Which material is a good conductor of electricity?|بجلی کا اچھا موصل کون سا مادہ ہے؟|بجلی دی چنگی موصل کیہڑی شے اے؟",
							options: ["Rubber", "Copper wire", "Dry wood", "Plastic"],
							answer: "1",
							explain: "Metals like copper let electricity pass easily.|تانبے جیسی دھات سے بجلی آسانی سے گزرتی ہے۔|تانبے وچوں بجلی سوکھی لنگھدی اے۔",
						},
						{
							id: "s2-6",
							type: "tf",
							prompt: "True or False: A bulb stays lit when the switch is open.|درست یا غلط: سوئچ کھلا ہو تب بھی بلب جلتا رہتا ہے۔|ٹھیک یا غلط: سوئچ کھلا ہووے تے وی بلب بلدا رہندا اے۔",
							answer: "false",
							explain: "An open switch breaks the path, so electricity stops flowing.|کھلا سوئچ راستہ توڑ دیتا ہے اور بلب بند ہو جاتا ہے۔|کھلا سوئچ راہ توڑ دیندا اے۔",
						},
					],
				},
			],
		},
		{
			id: "science-u3",
			title: "Forces, Light & Sound|قوت، روشنی اور آواز|زور، چانن تے آواز",
			summary:
				"Explore gravity, friction, shadows, mirrors and echoes.|کشش ثقل، رگڑ، سائے، آئینے اور گونج کے بارے میں سیکھیں۔|کشش، رگڑ، پرچھاویں، شیشے تے گونج بارے جانو۔",
			match: [
				["Pulls ball down|گیند نیچے کھینچے|گیند تھلے کھچے", "Gravity|کشش ثقل|کشش"],
				["Slows rolling ball|رڑکتی گیند روکے|رڑھدی گیند روکے", "Friction|رگڑ|رگڑ"],
				["Blocked light|رکی روشنی|رکیا چانن", "Shadow|سایہ|پرچھاواں"],
				["Reflected sound|پلٹتی آواز|مڑدی آواز", "Echo|گونج|گونج"],
			],
			lessons: [
				{
					id: "science-u3-l1",
					title: "Forces & Motion|قوت اور حرکت|زور تے حرکت",
					summary:
						"See how gravity pulls down, friction slows motion, and magnets attract iron.|کشش ثقل، رگڑ اور مقناطیس کے کام سمجھیں۔|کشش، رگڑ تے مقناطیس دا کم سمجھو۔",
					body: "A force is a push or pull that changes speed or direction. Gravity pulls everything toward Earth. Friction between surfaces slows sliding or rolling. Magnets attract iron and steel without touching.|قوت دھکا یا کھنچاؤ ہے۔ کشش ثقل چیزوں کو زمین کی طرف کھینچتی ہے۔ رگڑ حرکت کم کرتی ہے۔ مقناطیس لوہے کو کھینچتا ہے۔|زور دھکا یا کھچ اے۔ کشش زمین ول کھچدی اے، رگڑ رفتار گھٹاندی اے تے مقناطیس لوہا کھچدا اے۔",
					example:
						"A cricket ball rolls slower on thick grass than on a smooth floor because grass adds more friction.|گھاس پر گیند جلدی رکتی ہے کیونکہ رگڑ زیادہ ہوتی ہے۔|گھاہ تے گیند چھیتی رکدی اے۔",
					tip: "Rough surfaces create more friction than smooth surfaces!|کھردری سطح پر ہموار سطح سے زیادہ رگڑ ہوتی ہے۔|کھردری تھاں تے رگڑ زیادہ ہوندی اے۔",
					questions: [
						{
							id: "s3-1",
							type: "mcq",
							prompt: "Which force brings a high cricket catch back down?|اونچی گیند کو نیچے کون سی قوت لاتی ہے؟|اچی گیند نوں تھلے کیہڑا زور لیاؤندا اے؟",
							options: ["Friction", "Gravity", "Light", "Sound"],
							answer: "1",
							explain: "Gravity pulls objects toward the Earth.|کشش ثقل ہر چیز کو زمین کی طرف کھینچتی ہے۔|کشش ہر شے نوں زمین ول کھچدی اے۔",
						},
						{
							id: "s3-2",
							type: "tf",
							prompt: "True or False: Friction helps a rolling ball speed up forever.|درست یا غلط: رگڑ گیند کی رفتار ہمیشہ بڑھاتی ہے۔|ٹھیک یا غلط: رگڑ گیند دی رفتار ہمیشہ ودھاندی اے۔",
							answer: "false",
							explain: "Friction resists movement and slows objects down.|رگڑ حرکت کی مخالفت کر کے چیزوں کو آہستہ کرتی ہے۔|رگڑ حرکت نوں گھٹاؤندی اے۔",
						},
					],
				},
				{
					id: "science-u3-l2",
					title: "Light & Shadows|روشنی اور سائے|چانن تے پرچھاویں",
					summary:
						"Learn why opaque objects cast shadows and how mirrors reflect light.|روشنی کے سیدھے سفر اور سایوں کے بننے کا عمل دیکھیں۔|چانن دی سدھی چال تے پرچھاویں دی وجہ سمجھو۔",
					body: "Light travels in straight lines. Transparent materials (clear glass) let most light pass through. Opaque materials (wood, stone) block light and create a dark shadow behind them. Smooth mirrors reflect a clear image.|روشنی سیدھی لکیر میں چلتی ہے۔ شفاف شیشے سے گزر جاتی ہے اور غیر شفاف چیز (لکڑی) سے رک کر سایہ بناتی ہے۔ آئینہ صاف عکس دکھاتا ہے۔|چانن سدھا چلدا اے۔ ٹھوس شے چانن روک کے پرچھاواں بناندی اے۔",
					example:
						"Wooden book → blocks light → dark shadow. Clear glass → lets light pass.|لکڑی ← گہرا سایہ۔ صاف شیشہ ← روشنی گزر جائے۔|لکڑی ← پرچھاواں۔ صاف شیشہ ← چانن لنگھے۔",
					tip: "Shadows are longest in the morning and late afternoon!|صبح اور شام کے وقت سائے سب سے لمبے ہوتے ہیں۔|سویر تے شام پرچھاویں لمبے ہوندے نیں۔",
					questions: [
						{
							id: "s3-3",
							type: "mcq",
							prompt: "Which object casts the darkest shadow?|ان میں سے کس کا سایہ سب سے گہرا ہوگا؟|کیہدی شے دا پرچھاواں سب توں گہرا ہووے گا؟",
							options: ["Clear glass", "Clean water", "Wooden board", "Air"],
							answer: "2",
							explain: "Wood is opaque and blocks light completely.|لکڑی غیر شفاف ہے اور روشنی روک لیتی ہے۔|لکڑی چانن نوں پورا روک لیندی اے۔",
						},
						{
							id: "s3-4",
							type: "tf",
							prompt: "True or False: Light travels in straight lines through air.|درست یا غلط: روشنی ہوا میں سیدھی چلتی ہے۔|ٹھیک یا غلط: چانن ہوا وچ سدھا چلدا اے۔",
							answer: "true",
							explain: "Yes! That is why shadows match the shape of the object blocking the light.|جی ہاں، اسی لیے سایہ چیز کی شکل جیسا بنتا ہے۔|ہاں جی، چانن سدھا چلدا اے۔",
						},
					],
				},
				{
					id: "science-u3-l3",
					title: "Sound & Echoes|آواز اور گونج|آواز تے گونج",
					summary:
						"Understand vibrations, how sound travels, and why empty halls echo.|تھرتھراہٹ، آواز کے سفر اور گونج کو سمجھیں۔|تھرتھراہٹ، آواز تے گونج سمجھو۔",
					body: "All sounds are made by vibrations — like a plucked guitar string or a beating drum. Sound travels through air, water, and solids. When sound hits a hard wall far away and bounces back, we hear an echo.|آواز تھرتھراہٹ سے پیدا ہوتی ہے، جیسے ڈھول بجانے سے۔ جب آواز کسی سخت دیوار سے ٹکرا کر واپس لوٹے تو گونج سنائی دیتی ہے۔|آواز کمبن نال بندی اے۔ جدوں آواز کندھ نال وج کے مڑے تے گونج سندی اے۔",
					example:
						"Clap in an empty hall → sound bounces back → echo!|خالی کمرے میں تالی بجانا ← آواز کا پلٹنا ← گونج۔|خالی کمرے وچ تاڑی ← گونج۔",
					tip: "Protect your ears by keeping music and headphones at a safe volume.|اپنے کانوں کی حفاظت کے لیے آواز مناسب رکھیں۔|کناں لئی اچی آواز توں بچو۔",
					questions: [
						{
							id: "s3-5",
							type: "mcq",
							prompt: "What is a reflected sound called?|پلٹتی ہوئی آواز کو کیا کہتے ہیں؟|مڑدی ہوئی آواز نوں کی کہندے نیں؟",
							options: ["Shadow", "Echo", "Circuit", "Vapour"],
							answer: "1",
							explain: "When sound bounces back from a hard surface, it creates an echo.|سخت سطح سے لوٹتی آواز کو گونج کہتے ہیں۔|مڑدی آواز نوں گونج کہندے نیں۔",
						},
						{
							id: "s3-6",
							type: "tf",
							prompt: "True or False: Sounds are produced by vibrations.|درست یا غلط: آواز تھرتھراہٹ سے پیدا ہوتی ہے۔|ٹھیک یا غلط: آواز کمبن نال بندی اے۔",
							answer: "true",
							explain: "Touch your throat while humming — you can feel the vibration!|گنگناتے وقت گلے پر ہاتھ رکھ کر تھرتھراہٹ محسوس کریں۔|گلہ چھو کے کمبن محسوس کرو۔",
						},
					],
				},
			],
		},
		{
			id: "science-u4",
			title: "Water, Weather & Environment|پانی، موسم اور ماحول|پانی، موسم تے ماحول",
			summary:
				"Follow the water cycle, weather tools, space neighbours and the 3 Rs.|پانی کا چکر، موسم کے آلات، زمین و خلا اور ماحول کی صفائی سیکھیں۔|پانی دا چکر، موسم دے اوزار، دھرتی تے 3 Rs سکھو۔",
			match: [
				["Water turns to vapour|پانی بخارات بنے|پانی بھاپ بنے", "Evaporation|تبخیر|تبخیر"],
				["Vapour cools to drops|بخارات قطرے بنیں|بھاپ قطرے بنے", "Condensation|تکثیف|تکثیف"],
				["Measures temperature|درجہ حرارت ناپے|گرمی ناپے", "Thermometer|تھرمامیٹر|تھرمامیٹر"],
				["Refill a glass jar|برتن دوبارہ بھریں|بھانڈا فیر بھرو", "Reuse|دوبارہ استعمال|فیر ورتنا"],
			],
			lessons: [
				{
					id: "science-u4-l1",
					title: "The Water Cycle|پانی کا چکر|پانی دا چکر",
					summary:
						"Trace evaporation, condensation and precipitation from puddles to rain.|تبخیر، تکثیف اور بارش کا قدرتی چکر سمجھیں۔|تبخیر، تکثیف تے مینہ دا چکر سمجھو۔",
					body: "Sunlight heats water in puddles, rivers and seas, turning it into vapour (evaporation). High in the cool sky, vapour turns into tiny droplets forming clouds (condensation). Heavy droplets fall back as rain or snow (precipitation).|سورج کی گرمی سے پانی بخارات بن کر اوپر اٹھتا ہے (تبخیر)۔ ٹھنڈک سے قطرے اور بادل بنتے ہیں (تکثیف)۔ بھاری قطرے بارش بن کر گرتے ہیں۔|دھپ نال پانی بھاپ بندا اے۔ ٹھنڈ نال بدل بندے نیں۔ فیر مینہ پیندا اے۔",
					example:
						"Wet clothes drying = evaporation. Drops on a cold glass = condensation.|کپڑے سوکھنا = تبخیر۔ ٹھنڈے گلاس پر قطرے = تکثیف۔|کپڑے سکنا = بھاپ۔ ٹھنڈے گلاس تے قطرے = تکثیف۔",
					diagram: "water-cycle",
					tip: "Water keeps recycling — save every drop at home and school!|پانی بار بار گھومتا ہے، اس کا ایک قطرہ بھی ضائع نہ کریں۔|پانی ضائع نہ کرو، ہر قطرہ قیمتی اے۔",
					questions: [
						{
							id: "s4-1",
							type: "mcq",
							prompt: "Why do wet clothes dry in the sun?|دھوپ میں گیلے کپڑے کیوں سوکھتے ہیں؟|دھپ وچ گلے کپڑے کیوں سکدے نیں؟",
							options: ["Evaporation", "Friction", "Gravity", "Echo"],
							answer: "0",
							explain: "Sunlight warms the water so it evaporates into water vapour.|پانی گرمی سے بخارات بن کر اڑ جاتا ہے۔|گرمی نال پانی بھاپ بن کے اڈ جاندا اے۔",
						},
						{
							id: "s4-2",
							type: "mcq",
							prompt: "What turns water vapour back into cloud droplets?|بخارات کو واپس قطروں میں کیا بدلتا ہے؟|بھاپ نوں فیر قطرے کیہڑا عمل بناندا اے؟",
							options: ["Condensation", "Evaporation", "Magnetism", "Melting"],
							answer: "0",
							explain: "Cooling causes condensation, forming clouds and dew.|ٹھنڈک سے تکثیف ہوتی ہے جس سے بادل بنتے ہیں۔|ٹھنڈ نال تکثیف ہوندی اے۔",
						},
					],
				},
				{
					id: "science-u4-l2",
					title: "Weather, Climate & Space|موسم، آب و ہوا اور خلا|موسم، آب و ہوا تے خلا",
					summary:
						"Compare daily weather with long-term climate and know Sun, Earth and Moon.|موسم اور آب و ہوا کا فرق اور سورج، زمین اور چاند کی گردش۔|موسم تے آب و ہوا دا فرق تے سورج دھرتی چن۔",
					body: "Weather is today's condition (hot, rainy, windy). Climate is the average pattern over many years. Tools: thermometer (temperature), rain gauge (rainfall), wind vane (wind direction). In space, Earth orbits our star (the Sun), and the Moon orbits Earth.|موسم روز کا حال ہے جبکہ آب و ہوا برسوں کا رجحان ہے۔ تھرمامیٹر درجہ حرارت ناپتا ہے۔ زمین سورج کے گرد اور چاند زمین کے گرد گھومتا ہے۔|موسم اج دا حال اے تے آب و ہوا کئی سالاں دا۔ دھرتی سورج دے گرد گھمدی اے۔",
					example:
						"Thermometer → temperature | Rain gauge → rainfall | Wind vane → direction.|تھرمامیٹر ← درجہ حرارت | بارش پیما ← بارش | باد نما ← ہوا کی سمت۔|تھرمامیٹر، بارش پیما تے باد نما۔",
					diagram: "weather-tools",
					tip: "Weather changes daily; climate describes decades!|موسم روز بدل سکتا ہے، آب و ہوا برسوں کا ریکارڈ ہے۔|موسم روز بدل سکدا اے۔",
					questions: [
						{
							id: "s4-3",
							type: "mcq",
							prompt: "Which tool measures temperature?|درجہ حرارت ناپنے کا آلہ کون سا ہے؟|گرمی ناپن دا اوزار کیہڑا اے؟",
							options: ["Rain gauge", "Thermometer", "Wind vane", "Compass"],
							answer: "1",
							explain: "A thermometer measures how hot or cold something is.|تھرمامیٹر درجہ حرارت ناپتا ہے۔|تھرمامیٹر گرمی سردی ناپدا اے۔",
						},
						{
							id: "s4-4",
							type: "mcq",
							prompt: "What is Earth's natural satellite?|زمین کا قدرتی سیارچہ کون سا ہے؟|دھرتی دا قدرتی ساتھی کون اے؟",
							options: ["Sun", "Mars", "Moon", "Cloud"],
							answer: "2",
							explain: "The Moon orbits around Earth as its natural satellite.|چاند زمین کے گرد گھومتا ہے۔|چن دھرتی دے گرد گھمدا اے۔",
						},
					],
				},
				{
					id: "science-u4-l3",
					title: "Protecting Our Environment|ماحول کی حفاظت|ماحول دی حفاظت",
					summary:
						"Practice Reduce, Reuse and Recycle to keep Pakistan clean and green.|کم استعمال، دوبارہ استعمال اور ری سائیکلنگ سے ماحول بچائیں۔|گھٹ ورتو، فیر ورتو تے نواں بناؤ۔",
					body: "We protect nature with the 3 Rs: Reduce (buy less plastic and save electricity), Reuse (refill glass jars and cloth bags), and Recycle (turn old paper or bottles into new items). Planting trees keeps our air cool and clean.|ماحول کے تحفظ کے 3 اصول ہیں: کم استعمال (Reduce)، دوبارہ استعمال (Reuse)، اور نئی چیز بنانا (Recycle)۔ درخت ہوا کو صاف رکھتے ہیں۔|3 اصول: گھٹ ورتنا، فیر ورتنا تے نواں بنانا۔ رکھ ہوا صاف رکھدے نیں۔",
					example:
						"Carry a cloth bag to the shop = Reduce plastic waste!|دکان جاتے وقت کپڑے کا تھیلا ساتھ رکھیں۔|ہٹی تے کپڑے دا تھیلا لے جاؤ۔",
					tip: "Switch off fans and lights when leaving a room.|کمرے سے نکلتے وقت پنکھے اور بلب بند کریں۔|کمرہ چھڈن لگے پنکھا بلب بند کرو۔",
					questions: [
						{
							id: "s4-5",
							type: "mcq",
							prompt: "Making new paper from old newspapers is called:|پرانے کاغذ سے نیا کاغذ بنانا کیا کہلاتا ہے؟|پرانے کاغذ توں نواں کاغذ بنانا کی کہلاندا اے؟",
							options: ["Reduce", "Reuse", "Recycle", "Evaporate"],
							answer: "2",
							explain: "Recycling turns waste material into brand-new useful items.|ری سائیکلنگ پرانے مادے سے نئی چیز بناتی ہے۔|ری سائیکلنگ نال نویں شے بندی اے۔",
						},
						{
							id: "s4-6",
							type: "tf",
							prompt: "True or False: Turning off unused lights saves energy.|درست یا غلط: فالتو بلب بند کرنے سے توانائی بچتی ہے۔|ٹھیک یا غلط: فالتو بلب بند کرن نال بجلی بچدی اے۔",
							answer: "true",
							explain: "Saving electricity reduces waste and helps our planet.|بجلی کی بچت ماحول اور خاندان دونوں کے لیے اچھی ہے۔|بجلی بچانا سب لئی چنگا اے۔",
						},
					],
				},
			],
		},
	],
};
