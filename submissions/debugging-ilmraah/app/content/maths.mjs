export const maths = {
	slug: "maths",
	index: 0,
	version: 1,
	title: "Mathematics|ریاضی|حساب",
	description:
		"Numbers, operations, fractions, decimals, measurement, geometry and word problems.|اعداد، جمع تفریق، کسر، اعشاریے، پیمائش، جیومیٹری اور لفظی سوالات۔|گنتی، جمع تفریق، کسر، اعشاریے، ناپ، شکلاں تے لفظی سوال۔",
	color: "#3B49DF",
	units: [
		{
			id: "maths-u1",
			title: "Numbers & Place Value|اعداد اور مقامی قیمت|گنتی تے تھاں دی قیمت",
			summary:
				"Read large numbers, compare digits by place value, and spot number patterns.|بڑے اعداد پڑھیں، مقامی قیمت سمجھیں اور عددی ترتیب پہچانیں۔|وڈے عدد پڑھو، تھاں دی قیمت سمجھو تے ترتیب پچھانو۔",
			match: [
				["7 in 742|742 میں 7|742 وچ 7", "700 (hundreds)|700 (سیکڑہ)|700 (سو)"],
				["5 in 358|358 میں 5|358 وچ 5", "50 (tens)|50 (دہائی)|50 (دہائی)"],
				["9 in 419|419 میں 9|419 وچ 9", "9 (ones)|9 (اکائی)|9 (اکائی)"],
				["4 in 4,210|4,210 میں 4|4,210 وچ 4", "4,000 (thousands)|4,000 (ہزار)|4,000 (ہزار)"],
			],
			lessons: [
				{
					id: "maths-u1-l1",
					title: "Whole Numbers & Ordering|صحیح اعداد اور ترتیب|پورے عدد تے ترتیب",
					summary:
						"Read up to 6-digit numbers and arrange them from smallest to largest.|چھ ہندسوں تک اعداد پڑھیں اور چھوٹے سے بڑے کی ترتیب دیں۔|چھ ہندسیاں تک عدد پڑھو تے نکے توں وڈے ول رکھو۔",
					body: "Whole numbers start at 0 and go up: 0, 1, 2, 3 and beyond. To compare two numbers, first count how many digits they have. If they have the same number of digits, compare from the left-most digit.|صحیح غیر منفی اعداد صفر سے شروع ہوتے ہیں۔ دو اعداد کا موازنہ کرنے کے لیے پہلے ہندسے گنیں۔ اگر ہندسے برابر ہوں تو بائیں طرف سے پہلا ہندسہ دیکھیں۔|پورے عدد صفر توں شروع ہوندے نیں۔ دو عدداں نوں پرکھن لئی پہلاں ہندسے گنو۔ جے ہندسے برابر ہون تے کھبے پاسوں ویکھو۔",
					example:
						"Compare 4,580 and 4,520: thousands (4=4), hundreds (5=5), tens (8 > 2), so 4,580 > 4,520.|4,580 اور 4,520: ہزار (4=4)، سیکڑہ (5=5)، دہائی (8 > 2)، اس لیے 4,580 بڑا ہے۔|4,580 تے 4,520: ہزار (4=4)، سو (5=5)، دہائی (8 > 2)، ایس لئی 4,580 وڈا اے۔",
					diagram: "place-value",
					tip: "Always compare from the biggest place value on the left.|ہمیشہ بائیں طرف سب سے بڑی مقامی قیمت سے موازنہ کریں۔|ہمیشہ کھبے پاسے وڈی تھاں توں موازنہ کرو۔",
					questions: [
						{
							id: "m1-1",
							type: "mcq",
							prompt: "Which number is the largest?|کون سا عدد سب سے بڑا ہے؟|کیہڑا عدد سب توں وڈا اے؟",
							options: ["3,499", "3,501", "3,409", "3,099"],
							answer: "1",
							explain: "All start with 3, and 3,501 has 5 hundreds, which is larger than 4 or 0.|سب 3 سے شروع ہوتے ہیں، اور 3,501 میں 5 سیکڑے ہیں۔|سارے 3 توں شروع ہوندے نیں، 3,501 وچ 5 سو نیں۔",
						},
						{
							id: "m1-2",
							type: "tf",
							prompt: "True or False: 8,020 is smaller than 8,200.|درست یا غلط: 8,020 عدد 8,200 سے چھوٹا ہے۔|ٹھیک یا غلط: 8,020 عدد 8,200 توں نکا اے۔",
							answer: "true",
							explain: "8,020 has 0 hundreds while 8,200 has 2 hundreds.|8,020 میں 0 سیکڑے اور 8,200 میں 2 سیکڑے ہیں۔|8,020 وچ 0 سو تے 8,200 وچ 2 سو نیں۔",
						},
					],
				},
				{
					id: "maths-u1-l2",
					title: "Place Value|مقامی قیمت|تھاں دی قیمت",
					summary:
						"Each digit's value depends on where it sits in a number.|ہر ہندسے کی قیمت اس کے مقام پر منحصر ہوتی ہے۔|ہر ہندسے دی قیمت اوہدی تھاں تے منحصر ہوندی اے۔",
					body: "From right to left, the places are Ones (×1), Tens (×10), Hundreds (×100), Thousands (×1,000), and Ten-Thousands (×10,000). A digit multiplies by its place value to give its total value.|دائیں سے بائیں مقامات یہ ہیں: اکائی، دہائی، سیکڑہ، ہزار اور دس ہزار۔ کسی ہندسے کی کل قیمت جاننے کے لیے اسے اس کے مقام سے ضرب دیں۔|سجے توں کھبے تھاواں ایہ نیں: اکائی، دہائی، سو، ہزار تے دس ہزار۔ ہندسے نوں اوہدی تھاں نال ضرب دیو۔",
					example:
						"In 5,364: 5 is 5,000, 3 is 300, 6 is 60, and 4 is 4. Expanded form: 5,000 + 300 + 60 + 4.|5,364 میں: 5,000 + 300 + 60 + 4۔|5,364 وچ: 5,000 + 300 + 60 + 4۔",
					diagram: "place-value",
					tip: "Zero is a placeholder that keeps other digits in the right place.|صفر باقی ہندسوں کو ان کے درست مقام پر رکھتا ہے۔|صفر باقی ہندسیاں نوں ٹھیک تھاں تے رکھدا اے۔",
					questions: [
						{
							id: "m1-3",
							type: "blank",
							prompt: "What is the place value of 6 in 4,629?|4,629 میں 6 کی مقامی قیمت کیا ہے؟|4,629 وچ 6 دی تھاں دی قیمت کی اے؟",
							answer: "600",
							explain: "6 is in the hundreds place, so 6 × 100 = 600.|6 سیکڑے کے مقام پر ہے، اس لیے 600۔|6 سو دی تھاں تے اے، ایس لئی 600۔",
						},
						{
							id: "m1-4",
							type: "mcq",
							prompt: "What is 3,000 + 400 + 7?|3,000 + 400 + 7 کیا بنتا ہے؟|3,000 + 400 + 7 کی بندا اے؟",
							options: ["3,470", "3,407", "347", "3,047"],
							answer: "1",
							explain: "There are 0 tens, so write 0 in the tens place: 3,407.|دہائی میں صفر ہے، اس لیے 3,407 لکھیں۔|دہائی وچ صفر اے، ایس لئی 3,407 لکھو۔",
						},
					],
				},
				{
					id: "maths-u1-l3",
					title: "Number Patterns|عددی ترتیب|گنتی دی ترتیب",
					summary:
						"Discover the hidden rule to find the next number in a sequence.|ترتیب کا اصول پہچان کر اگلا عدد معلوم کریں۔|ترتیب دا قاعدہ سمجھ کے اگلا عدد لبھو۔",
					body: "A number pattern follows a steady rule, such as adding 5, subtracting 10, or doubling. Check the gap between two pairs of neighbours to be sure of the rule.|عددی ترتیب ایک مستقل اصول پر چلتی ہے، جیسے 5 جمع کرنا یا دگنا کرنا۔ اصول کی تصدیق کے لیے دو جوڑوں کا فرق دیکھیں۔|عدداں دی ترتیب اک پکے قاعدے تے چلدی اے، جویں 5 جوڑنا یا دگنا کرنا۔ قاعدہ پکا کرن لئی دو فرق ویکھو۔",
					example:
						"12, 18, 24, 30, __ → Each step adds 6, so 30 + 6 = 36.|12, 18, 24, 30, __ → ہر بار 6 جمع کریں: 36۔|12, 18, 24, 30, __ → ہر وار 6 جوڑو: 36۔",
					diagram: "number-line",
					tip: "Always test your rule on every gap, not just the first one.|اپنا اصول ہر فرق پر آزمائیں، صرف پہلے پر نہیں۔|اپنا قاعدہ ہر فرق تے پرکھو۔",
					questions: [
						{
							id: "m1-5",
							type: "blank",
							prompt: "Next number: 15, 22, 29, 36, ___|اگلا عدد: 15, 22, 29, 36, ___|اگلا عدد: 15, 22, 29, 36, ___",
							answer: "43",
							explain: "Each number increases by 7. So 36 + 7 = 43.|ہر عدد میں 7 جمع ہوتا ہے۔ 36 + 7 = 43۔|ہر عدد وچ 7 جوڑدا اے۔ 36 + 7 = 43۔",
						},
						{
							id: "m1-6",
							type: "mcq",
							prompt: "Rule for 80, 72, 64, 56?|80, 72, 64, 56 کا اصول کیا ہے؟|80, 72, 64, 56 دا قاعدہ کی اے؟",
							options: ["Add 8|8 جمع کریں|8 جوڑو", "Subtract 8|8 تفریق کریں|8 گھٹاؤ", "Subtract 6|6 تفریق کریں|6 گھٹاؤ", "Divide by 2|2 پر تقسیم کریں|2 نال ونڈو"],
							answer: "1",
							explain: "80 − 8 = 72, 72 − 8 = 64, so we subtract 8 each time.|ہر قدم پر 8 گھٹائے جا رہے ہیں۔|ہر وار 8 گھٹائے جا رہے نیں۔",
						},
					],
				},
			],
		},
		{
			id: "maths-u2",
			title: "Four Operations|چار بنیادی اعمال|چار بنیادی کم",
			summary:
				"Build speed and accuracy with addition, subtraction, multiplication and division.|جمع، تفریق، ضرب اور تقسیم میں مہارت حاصل کریں۔|جمع، تفریق، ضرب تے ونڈ وچ مہارت بناؤ۔",
			match: [
				["28 + 15", "43"],
				["60 − 18", "42"],
				["7 × 8", "56"],
				["72 ÷ 9", "8"],
			],
			lessons: [
				{
					id: "maths-u2-l1",
					title: "Addition & Subtraction|جمع اور تفریق|جمع تے تفریق",
					summary:
						"Add and subtract numbers cleanly by lining up place values.|اکائی، دہائی اور سیکڑہ ملا کر درست جمع اور تفریق کریں۔|تھاواں ملا کے صحیح جمع تے تفریق کرو۔",
					body: "Line up ones under ones and tens under tens. When adding, regroup 10 ones into 1 ten. When subtracting, borrow 1 ten (as 10 ones) if the top digit is smaller. You can check subtraction by adding back.|اکائی کے نیچے اکائی اور دہائی کے نیچے دہائی لکھیں۔ جمع میں 10 اکائیاں 1 دہائی بن جاتی ہیں۔ تفریق جانچنے کے لیے فرق واپس جمع کریں۔|اکائی تھلے اکائی تے دہائی تھلے دہائی لکھو۔ جمع وچ 10 اکائیاں 1 دہائی بندیاں نیں۔ تفریق پرکھن لئی واپس جوڑو۔",
					example:
						"248 + 135 = 383. Check: 383 − 135 = 248.|248 + 135 = 383۔ جانچ: 383 − 135 = 248۔|248 + 135 = 383۔ پرکھ: 383 − 135 = 248۔",
					tip: "Add the rounded ten first to do quick mental maths!|ذہنی حساب کے لیے پہلے قریبی دہائی جمع کریں۔|ذہنی حساب لئی پہلاں دہائی جوڑو۔",
					questions: [
						{
							id: "m2-1",
							type: "blank",
							prompt: "Solve: 346 + 128 = ___|حل کریں: 346 + 128 = ___|حل کرو: 346 + 128 = ___",
							answer: "474",
							explain: "346 + 100 = 446, + 20 = 466, + 8 = 474.|346 + 100 = 446، + 20 = 466، + 8 = 474۔|346 + 100 = 446، + 20 = 466، + 8 = 474۔",
						},
						{
							id: "m2-2",
							type: "blank",
							prompt: "Solve: 520 − 175 = ___|حل کریں: 520 − 175 = ___|حل کرو: 520 − 175 = ___",
							answer: "345",
							explain: "520 − 100 = 420, − 70 = 350, − 5 = 345.|520 − 100 = 420، − 70 = 350، − 5 = 345۔|520 − 100 = 420، − 70 = 350، − 5 = 345۔",
						},
					],
				},
				{
					id: "maths-u2-l2",
					title: "Multiplication|ضرب|ضرب",
					summary:
						"Multiply using equal groups and split big numbers into easy parts.|برابر گروہوں سے ضرب کریں اور بڑے اعداد کو آسان حصوں میں بانٹیں۔|برابر ٹولیاں نال ضرب کرو تے وڈے عدداں نوں سوکھے حصیاں وچ ونڈو۔",
					body: "Multiplication is fast repeated addition. To multiply a 2-digit number, split it into tens and ones, multiply each part, and add the results together.|ضرب تیز بار بار جمع ہے۔ دو ہندسی عدد کو ضرب دینے کے لیے دہائی اور اکائی الگ کر کے ضرب دیں اور پھر جمع کریں۔|ضرب تیز بار بار جوڑ اے۔ دو ہندسی عدد نوں دہائی تے اکائی وکھ کر کے ضرب دیو تے جوڑ دیو۔",
					example:
						"14 × 6 = (10 × 6) + (4 × 6) = 60 + 24 = 84.|14 × 6 = (10 × 6) + (4 × 6) = 60 + 24 = 84۔|14 × 6 = (10 × 6) + (4 × 6) = 60 + 24 = 84۔",
					tip: "Switching order (6 × 4 = 4 × 6) always gives the same product.|ترتیب بدلنے سے حاصل ضرب نہیں بدلتا۔|گنتی دی تھاں بدلن نال جواب نہیں بدلدا۔",
					questions: [
						{
							id: "m2-3",
							type: "blank",
							prompt: "Solve: 16 × 5 = ___|حل کریں: 16 × 5 = ___|حل کرو: 16 × 5 = ___",
							answer: "80",
							explain: "(10 × 5) + (6 × 5) = 50 + 30 = 80.|50 + 30 = 80۔|50 + 30 = 80۔",
						},
						{
							id: "m2-4",
							type: "tf",
							prompt: "True or False: 9 × 7 gives the same answer as 7 × 9.|درست یا غلط: 9 × 7 اور 7 × 9 کا جواب برابر ہے۔|ٹھیک یا غلط: 9 × 7 تے 7 × 9 دا جواب برابر اے۔",
							answer: "true",
							explain: "Both equal 63 because multiplication order does not change the product.|دونوں کا جواب 63 ہے۔|دوہاں دا جواب 63 اے۔",
						},
					],
				},
				{
					id: "maths-u2-l3",
					title: "Division|تقسیم|ونڈ",
					summary:
						"Share equally into groups and check division with multiplication.|چیزوں کو برابر گروہوں میں تقسیم کریں اور ضرب سے جانچیں۔|شیواں نوں برابر ٹولیاں وچ ونڈو تے ضرب نال پرکھو۔",
					body: "Division means splitting a total into equal groups. It is the opposite of multiplication. Ask: what number times the divisor gives the total? If anything is left over, it is called the remainder.|تقسیم کا مطلب برابر حصے بنانا ہے۔ یہ ضرب کا الٹ ہے۔ جانچنے کے لیے جواب کو تقسیم کنندہ سے ضرب دیں۔|ونڈ دا مطلب برابر حصے بنانا اے۔ ایہ ضرب دا الٹ اے۔ پرکھن لئی ضرب دیو۔",
					example:
						"45 ÷ 5 = 9 because 9 × 5 = 45. For 26 ÷ 4 = 6 remainder 2.|45 ÷ 5 = 9 کیونکہ 9 × 5 = 45۔|45 ÷ 5 = 9 کیوں جے 9 × 5 = 45۔",
					tip: "Always multiply your answer back to check if it matches!|جواب کو واپس ضرب دے کر ہمیشہ جانچیں۔|جواب نوں واپس ضرب دے کے پرکھو۔",
					questions: [
						{
							id: "m2-5",
							type: "blank",
							prompt: "Solve: 64 ÷ 8 = ___|حل کریں: 64 ÷ 8 = ___|حل کرو: 64 ÷ 8 = ___",
							answer: "8",
							explain: "8 × 8 = 64, so 64 ÷ 8 = 8.|8 × 8 = 64، اس لیے جواب 8 ہے۔|8 × 8 = 64، ایس لئی جواب 8 اے۔",
						},
						{
							id: "m2-6",
							type: "mcq",
							prompt: "30 mangoes shared equally among 5 baskets gives how many each?|30 آم 5 ٹوکریوں میں برابر بانٹیں تو ہر ٹوکری میں کتنے ہوں گے؟|30 امب 5 ٹوکریاں وچ برابر ونڈو تے ہر ٹوکری وچ کنے ہون گے؟",
							options: ["5", "6", "7", "8"],
							answer: "1",
							explain: "30 ÷ 5 = 6 mangoes in each basket.|30 ÷ 5 = 6 آم ہر ٹوکری میں۔|30 ÷ 5 = 6 امب ہر ٹوکری وچ۔",
						},
					],
				},
			],
		},
		{
			id: "maths-u3",
			title: "Fractions & Decimals|کسر اور اعشاریے|کسر تے اعشاریے",
			summary:
				"See parts of a whole as fractions and decimals and compare them easily.|ایک مکمل کے حصوں کو کسر اور اعشاریے میں سمجھیں۔|اک پورے دے حصیاں نوں کسر تے اعشاریے وچ سمجھو۔",
			match: [
				["1/2|1/2|1/2", "0.5"],
				["1/4|1/4|1/4", "0.25"],
				["3/4|3/4|3/4", "0.75"],
				["1/10|1/10|1/10", "0.1"],
			],
			lessons: [
				{
					id: "maths-u3-l1",
					title: "Understanding Fractions|کسر کی سمجھ|کسر دی سمجھ",
					summary:
						"Learn numerator, denominator, and equal parts of a whole.|شمار کنندہ، نصب نما اور برابر حصے سمجھیں۔|اوپر والا تے تھلے والا حصہ سمجھو۔",
					body: "A fraction shows equal parts of one whole. The bottom number (denominator) tells how many equal parts the whole is cut into. The top number (numerator) tells how many parts we have.|کسر ایک مکمل کے برابر حصے دکھاتی ہے۔ نیچے کا عدد کل حصے اور اوپر کا عدد لیے گئے حصے بتاتا ہے۔|کسر اک پورے دے برابر حصے دسدی اے۔ تھلے والا کل حصے تے اُتے والا چنے ہوئے حصے دسدا اے۔",
					example:
						"If a roti is cut into 4 equal pieces and you eat 3, you ate 3/4.|اگر روٹی کے 4 برابر ٹکڑوں میں سے 3 کھائیں تو 3/4۔|جے روٹی دے 4 برابر ٹکڑیاں وچوں 3 کھاؤ تے 3/4۔",
					diagram: "fraction-bars",
					tip: "Pieces must be equal in size to make a true fraction.|کسر کے لیے تمام حصوں کا برابر ہونا ضروری ہے۔|کسر لئی سارے حصے برابر ہونے چاہیدے نیں۔",
					questions: [
						{
							id: "m3-1",
							type: "mcq",
							prompt: "In 3/5, which number tells the total equal parts?|3/5 میں کل برابر حصے کون سا عدد بتاتا ہے؟|3/5 وچ کل برابر حصے کیہڑا عدد دسدا اے؟",
							options: ["3", "5", "8", "2"],
							answer: "1",
							explain: "The denominator (bottom number) is 5, so there are 5 equal parts.|نیچے کا عدد 5 کل برابر حصے بتاتا ہے۔|تھلے والا عدد 5 کل حصے دسدا اے۔",
						},
						{
							id: "m3-2",
							type: "tf",
							prompt: "True or False: 2/4 is equal to 1/2.|درست یا غلط: 2/4 اور 1/2 برابر ہیں۔|ٹھیک یا غلط: 2/4 تے 1/2 برابر نیں۔",
							answer: "true",
							explain: "Two quarters cover the exact same half of a whole.|چار میں سے دو حصے آدھے کے برابر ہوتے ہیں۔|چار وچوں دو حصے ادھے دے برابر ہوندے نیں۔",
						},
					],
				},
				{
					id: "maths-u3-l2",
					title: "Adding Like Fractions|ہم مخرج کسروں کی جمع|اک جیہی کسراں دی جمع",
					summary:
						"Add fractions with the same denominator quickly and correctly.|ایک جیسے مخرج والی کسروں کو آسانی سے جمع کریں۔|اک جیہے تھلویں عدد والیاں کسراں جوڑو۔",
					body: "When two fractions have the same denominator (bottom number), just add the numerators (top numbers) and keep the denominator the same. Do not add the bottom numbers!|جب نیچے کا عدد ایک جیسا ہو تو صرف اوپر کے اعداد جمع کریں اور نیچے کا عدد وہی رکھیں۔|جدوں تھلے والا عدد اک جیہا ہووے تے صرف اُتے والے عدد جوڑو۔",
					example:
						"2/7 + 3/7 = (2 + 3)/7 = 5/7.|2/7 + 3/7 = 5/7۔|2/7 + 3/7 = 5/7۔",
					diagram: "fraction-bars",
					tip: "Only add the top numbers when the bottom numbers match.|نیچے کے اعداد برابر ہوں تو صرف اوپر والے جمع کریں۔|تھلویں عدد برابر ہون تے صرف اُتے والے جوڑو۔",
					questions: [
						{
							id: "m3-3",
							type: "mcq",
							prompt: "What is 1/6 + 4/6?|1/6 + 4/6 کیا ہے؟|1/6 + 4/6 کی اے؟",
							options: ["5/12", "5/6", "3/6", "6/6"],
							answer: "1",
							explain: "Keep the denominator 6 and add 1 + 4 = 5 to get 5/6.|مخرج 6 رکھیں اور 1 + 4 = 5 جمع کریں۔|تھلے 6 رکھو تے 1 + 4 = 5 جوڑو۔",
						},
						{
							id: "m3-4",
							type: "tf",
							prompt: "True or False: 2/5 + 1/5 = 3/10.|درست یا غلط: 2/5 + 1/5 = 3/10۔|ٹھیک یا غلط: 2/5 + 1/5 = 3/10۔",
							answer: "false",
							explain: "You keep the denominator 5, so the answer is 3/5, not 3/10.|مخرج نہیں جڑتا، درست جواب 3/5 ہے۔|تھلواں عدد نہیں جڑدا، ٹھیک جواب 3/5 اے۔",
						},
					],
				},
				{
					id: "maths-u3-l3",
					title: "Decimals Basics|اعشاریے کی بنیاد|اعشاریے دی بنیاد",
					summary:
						"Read tenths and hundredths and line up decimal points to add.|دسویں اور سوویں حصے پڑھیں اور اعشاریے ملا کر جمع کریں۔|دسواں تے سوواں حصہ پڑھو تے نقطے ملا کے جوڑو۔",
					body: "A decimal point separates whole numbers from parts of a whole. The first place after the point is tenths (0.1) and the second is hundredths (0.01). Always line up the decimal points when adding or subtracting.|اعشاریہ مکمل عدد اور حصے کو الگ کرتا ہے۔ نقطے کے بعد پہلا مقام دسواں اور دوسرا سوواں ہے۔ جمع کرتے وقت اعشاریے سیدھ میں رکھیں۔|اعشاریہ پورے عدد تے حصے نوں وکھ کردا اے۔ نقطے توں بعد پہلا دسواں تے دوجا سوواں ہوندا اے۔",
					example:
						"Rs 1.50 + Rs 2.25 = Rs 3.75.|1.50 + 2.25 = 3.75۔|1.50 + 2.25 = 3.75۔",
					tip: "Think of money: Rs 0.50 is half a rupee, just like 0.5!|پیسوں کی مثال لیں: 0.50 روپے آدھا روپیہ ہے۔|پیسیاں نال سمجھو: 0.50 ادھا روپیہ اے۔",
					questions: [
						{
							id: "m3-5",
							type: "blank",
							prompt: "Solve: 2.3 + 1.4 = ___|حل کریں: 2.3 + 1.4 = ___|حل کرو: 2.3 + 1.4 = ___",
							answer: "3.7",
							explain: "2 + 1 = 3 and 0.3 + 0.4 = 0.7, so the sum is 3.7.|2 + 1 = 3 اور 0.3 + 0.4 = 0.7، کل 3.7۔|2 + 1 = 3 تے 0.3 + 0.4 = 0.7، کل 3.7۔",
						},
						{
							id: "m3-6",
							type: "mcq",
							prompt: "Which decimal equals 1/2?|کون سا اعشاریہ 1/2 کے برابر ہے؟|کیہڑا اعشاریہ 1/2 دے برابر اے؟",
							options: ["0.2", "0.5", "0.25", "1.2"],
							answer: "1",
							explain: "Half of 1 is 0.5 (five tenths).|1 کا آدھا 0.5 یعنی پانچ دسویں ہے۔|1 دا ادھا 0.5 اے۔",
						},
					],
				},
			],
		},
		{
			id: "maths-u4",
			title: "Measurement, Geometry & Word Problems|پیمائش، جیومیٹری اور لفظی سوالات|ناپ، شکلاں تے لفظی سوال",
			summary:
				"Convert units, find area and perimeter, and solve everyday maths stories.|اکائیاں بدلیں، رقبہ اور محیط نکالیں اور روزمرہ سوالات حل کریں۔|اکائیاں بدلو، رقبہ تے گھیرا لبھو تے روز دے سوال حل کرو۔",
			match: [
				["1 metre|1 میٹر|1 میٹر", "100 cm|100 سینٹی میٹر|100 سینٹی میٹر"],
				["1 kilogram|1 کلوگرام|1 کلوگرام", "1,000 g|1,000 گرام|1,000 گرام"],
				["Triangle sides|مثلث کے ضلعے|تکون دے پاسے", "3"],
				["Rectangle perimeter|مستطیل کا محیط|مستطیل دا گھیرا", "2 × (L + W)"],
			],
			lessons: [
				{
					id: "maths-u4-l1",
					title: "Length, Mass & Time|لمبائی، وزن اور وقت|لمبائی، وزن تے ویلا",
					summary:
						"Convert between metres and cm, kg and g, and hours and minutes.|میٹر، کلوگرام اور وقت کی اکائیاں آسانی سے بدلیں۔|میٹر، کلوگرام تے ویلے دیاں اکائیاں بدلو۔",
					body: "1 metre = 100 centimetres. 1 kilogram = 1,000 grams. 1 hour = 60 minutes, and 1 week = 7 days. Multiply to change a bigger unit to a smaller unit.|1 میٹر = 100 سینٹی میٹر، 1 کلوگرام = 1,000 گرام، 1 گھنٹہ = 60 منٹ اور 1 ہفتہ = 7 دن۔ بڑی اکائی کو چھوٹی میں بدلنے کے لیے ضرب دیں۔|1 میٹر = 100 سینٹی میٹر، 1 کلوگرام = 1,000 گرام، 1 گھنٹہ = 60 منٹ تے 1 ہفتہ = 7 دن۔",
					example:
						"2 m + 35 cm = 200 cm + 35 cm = 235 cm.|2 میٹر + 35 سینٹی میٹر = 235 سینٹی میٹر۔|2 میٹر + 35 سینٹی میٹر = 235 سینٹی میٹر۔",
					tip: "Convert both amounts to the same unit before adding!|جمع سے پہلے دونوں مقداریں ایک اکائی میں لائیں۔|جوڑن توں پہلاں اک اکائی وچ کرو۔",
					questions: [
						{
							id: "m4-1",
							type: "blank",
							prompt: "How many centimetres are in 3 metres?|3 میٹر میں کتنے سینٹی میٹر ہوتے ہیں؟|3 میٹر وچ کنے سینٹی میٹر ہوندے نیں؟",
							answer: "300",
							explain: "3 × 100 = 300 centimetres.|3 × 100 = 300 سینٹی میٹر۔|3 × 100 = 300 سینٹی میٹر۔",
						},
						{
							id: "m4-2",
							type: "mcq",
							prompt: "How many minutes are in 2 hours?|2 گھنٹوں میں کتنے منٹ ہوتے ہیں؟|2 گھنٹیاں وچ کنے منٹ ہوندے نیں؟",
							options: ["60", "100", "120", "180"],
							answer: "2",
							explain: "Each hour has 60 minutes, so 2 × 60 = 120.|ہر گھنٹے میں 60 منٹ ہیں، اس لیے 2 × 60 = 120۔|2 × 60 = 120 منٹ۔",
						},
					],
				},
				{
					id: "maths-u4-l2",
					title: "Geometry: Area & Perimeter|جیومیٹری: رقبہ اور محیط|شکلاں: رقبہ تے گھیرا",
					summary:
						"Measure the distance around a shape and the space inside it.|شکل کے گرد کا فاصلہ اور اندر کی جگہ معلوم کریں۔|شکل دے آلے دوالے دا فاصلہ تے اندر دی تھاں لبھو۔",
					body: "Perimeter is the total length around the outside of a shape. For a rectangle: Perimeter = 2 × (length + width). Area is the space inside a shape. For a rectangle: Area = length × width (in square units).|محیط شکل کے باہر کا کل فاصلہ ہے: 2 × (لمبائی + چوڑائی)۔ رقبہ اندر کی جگہ ہے: لمبائی × چوڑائی۔|گھیرا شکل دے باہر دی کل لمبائی اے: 2 × (لمبائی + چوڑائی)۔ رقبہ اندر دی تھاں اے۔",
					example:
						"A garden is 8 m long and 5 m wide: Perimeter = 2×(8+5) = 26 m. Area = 8×5 = 40 m².|8 میٹر لمبا اور 5 میٹر چوڑا باغ: محیط 26 میٹر، رقبہ 40 مربع میٹر۔|8 میٹر لما تے 5 میٹر چوڑا باغ: گھیرا 26 میٹر، رقبہ 40 مربع میٹر۔",
					diagram: "rectangle",
					tip: "Think: Fence = Perimeter, Carpet = Area!|باڑ = محیط، قالین = رقبہ۔|واڑ = گھیرا، قالین = رقبہ۔",
					questions: [
						{
							id: "m4-3",
							type: "blank",
							prompt: "Perimeter of a 6 cm by 4 cm rectangle (in cm)?|6 × 4 سینٹی میٹر مستطیل کا محیط کیا ہے؟|6 × 4 سینٹی میٹر مستطیل دا گھیرا کی اے؟",
							answer: "20",
							explain: "2 × (6 + 4) = 2 × 10 = 20 cm.|6 + 4 + 6 + 4 = 20 سینٹی میٹر۔|6 + 4 + 6 + 4 = 20 سینٹی میٹر۔",
						},
						{
							id: "m4-4",
							type: "blank",
							prompt: "Area of a 7 cm by 3 cm rectangle (in cm²)?|7 × 3 سینٹی میٹر مستطیل کا رقبہ کیا ہے؟|7 × 3 سینٹی میٹر مستطیل دا رقبہ کی اے؟",
							answer: "21",
							explain: "Area = 7 × 3 = 21 square centimetres.|رقبہ = 7 × 3 = 21 مربع سینٹی میٹر۔|رقبہ = 7 × 3 = 21 مربع سینٹی میٹر۔",
						},
					],
				},
				{
					id: "maths-u4-l3",
					title: "Word Problems|لفظی سوالات|لفظی سوال",
					summary:
						"Read carefully, spot the numbers, choose the right step, and solve.|سوال غور سے پڑھیں، درست عمل چنیں اور حل کریں۔|سوال دھیان نال پڑھو، ٹھیک طریقہ چنو تے حل کرو۔",
					body: "Use 3 steps: (1) Read what the story asks. (2) Decide whether to add, subtract, multiply or divide. (3) Solve and check if your answer makes sense for the real-life situation.|تین قدم اپنائیں: (1) سوال کی بات سمجھیں۔ (2) درست عمل چنیں۔ (3) حل کر کے دیکھیں کہ جواب حقیقت کے مطابق ہے یا نہیں۔|تن قدم اپناؤ: (1) سوال سمجھو۔ (2) ٹھیک عمل چنو۔ (3) حل کر کے جواب پرکھو۔",
					example:
						"Ali buys 3 notebooks at Rs 40 each and 1 pen for Rs 20. Total = (3 × 40) + 20 = Rs 140.|علی نے 40 روپے والی 3 کاپیاں اور 20 روپے کا قلم لیا۔ کل = 120 + 20 = 140 روپے۔|3 کاپیاں × 40 + 20 = 140 روپے۔",
					tip: "Underline the question at the end before you start calculating.|حساب شروع کرنے سے پہلے آخری سوال پر توجہ دیں۔|حساب توں پہلاں آخری سوال سمجھو۔",
					questions: [
						{
							id: "m4-5",
							type: "blank",
							prompt: "Hina has Rs 100. She spends Rs 35 on a book. How many rupees are left?|حنا کے پاس 100 روپے ہیں۔ اس نے 35 کی کتاب لی۔ کتنے بچے؟|حنا کول 100 روپے نیں۔ 35 دی کتاب لئی۔ کنے بچے؟",
							answer: "65",
							explain: "100 − 35 = 65 rupees left.|100 − 35 = 65 روپے۔|100 − 35 = 65 روپے۔",
						},
						{
							id: "m4-6",
							type: "mcq",
							prompt: "A bus carries 42 pupils in 6 equal rows. How many pupils sit in each row?|بس میں 42 بچے 6 برابر قطاروں میں بیٹھے ہیں۔ ہر قطار میں کتنے؟|بس وچ 42 بچے 6 برابر قطاراں وچ نیں۔ ہر قطار وچ کنے؟",
							options: ["6", "7", "8", "9"],
							answer: "1",
							explain: "42 ÷ 6 = 7 pupils per row.|42 ÷ 6 = 7 بچے ہر قطار میں۔|42 ÷ 6 = 7 بچے۔",
						},
					],
				},
			],
		},
	],
};
