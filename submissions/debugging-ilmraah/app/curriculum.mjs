import { writeFileSync } from "node:fs";
const lessons = [
	[
		"Addition|جمع|جمع",
		"Find the total|کل معلوم کریں|کل لبھو",
		"Add the ones first, then the tens. Carry ten ones as one ten.|پہلے اکائیاں پھر دہائیاں جمع کریں۔ دس اکائیوں کی ایک دہائی بنائیں۔|پہلاں اکائیاں فیر دہائیاں جوڑو۔ دس اکائیاں دی اک دہائی بناؤ۔",
		"28 + 15 = 28 + 10 + 5 = 43",
		"Check by subtracting one part.|ایک عدد منفی کر کے جانچیں۔|اک عدد گھٹا کے ویکھو۔",
	],
	[
		"Subtraction|تفریق|تفریق",
		"Find the difference|فرق معلوم کریں|فرق لبھو",
		"Take away the tens, then the ones. Count up to check.|پہلے دہائیاں پھر اکائیاں گھٹائیں۔ جمع کر کے جانچیں۔|پہلاں دہائیاں فیر اکائیاں گھٹاؤ۔ جوڑ کے ویکھو۔",
		"52 − 14 = 52 − 10 − 4 = 38",
		"Add the difference back to check.|فرق واپس جمع کریں۔|فرق واپس جوڑو۔",
	],
	[
		"Multiplication|ضرب|ضرب",
		"Count equal groups|برابر گروہ گنیں|برابر ٹولیاں گنو",
		"Four boxes each hold six pencils. Add six four times.|چار ڈبوں میں چھ چھ پنسلیں ہیں۔ چھ کو چار بار جمع کریں۔|چار ڈبیاں وچ چھ چھ پنسلاں نیں۔ چھ نوں چار واری جوڑو۔",
		"4 × 6 = 6 + 6 + 6 + 6 = 24",
		"Switching the numbers gives the same product.|ترتیب بدلنے سے حاصل ضرب وہی رہتا ہے۔|گنتی اگے پچھے کرن نال جواب اوہی رہندا اے۔",
	],
	[
		"Division|تقسیم|ونڈ",
		"Make equal groups|برابر گروہ بنائیں|برابر ٹولیاں بناؤ",
		"Put 24 books equally on four shelves. Which number times four makes 24?|چوبیس کتابیں چار خانوں میں برابر رکھیں۔ چار کو کس عدد سے ضرب دیں کہ چوبیس بنے؟|چوبی کتاباں چار خانیاں وچ برابر رکھو۔ چار نوں کیہدے نال ضرب دیئے کہ چوبی بنے؟",
		"24 ÷ 4 = 6     ·     6 × 4 = 24",
		"Use multiplication to check.|ضرب سے جانچیں۔|ضرب دے کے ویکھو۔",
	],
	[
		"Number patterns|عددی ترتیب|عدداں دی ترتیب",
		"Find the next number|اگلا عدد بتائیں|اگلا عدد دسو",
		"Look at the gap between neighbours. If each step adds five, add five again.|ساتھ والے اعداد کا فرق دیکھیں۔ ہر قدم پر پانچ بڑھیں تو پھر پانچ جمع کریں۔|نال دے عدداں دا فرق ویکھو۔ ہر وار پنج ودھن تے فیر پنج جوڑو۔",
		"10, 15, 20, 25 → 30",
		"Check every gap.|ہر فرق جانچیں۔|ہر فرق ویکھو۔",
	],
	[
		"Perimeter|محیط|گھیرا",
		"Measure around a rectangle|مستطیل کا محیط نکالیں|مستطیل دا گھیرا لبھو",
		"Add all four sides. A rectangle has two equal lengths and two equal widths.|چاروں اطراف جمع کریں۔ مستطیل کی دو لمبائیاں اور دو چوڑائیاں برابر ہوتی ہیں۔|چارے پاسے جوڑو۔ مستطیل دیاں دو لمبائیاں تے دو چوڑائیاں برابر ہوندیاں نیں۔",
		"8 + 5 + 8 + 5 = 26 cm",
		"Double the sum of length and width.|لمبائی اور چوڑائی کا مجموعہ دگنا کریں۔|لمبائی تے چوڑائی جوڑ کے دگنی کرو۔",
	],
];
const bank = [];
for (let i = 0; i < 12; i++) {
	const d = Math.floor(i / 4),
		a = [8, 14, 25, 39, 46, 57, 68, 79, 125, 246, 358, 479][i],
		b = 3 + i * 2,
		x = i + 3,
		y = (i % 4) + 2 + d * 3;
	function add(expr, answer, e, p = "Solve|حل کریں|حل کرو") {
		bank.push({
			id: bank.length,
			t: bank.length % 6,
			d,
			p: p + "\n" + expr,
			a: String(answer),
			e,
		});
	}
	add(
		a + " + " + b,
		a + b,
		a + " + " + (b - (b % 10)) + " + " + (b % 10) + " = " + (a + b),
	);
	add(a + " − " + b, a - b, a - b + " + " + b + " = " + a);
	add(x + " × " + y, x * y, Array(y).fill(x).join(" + ") + " = " + x * y);
	add(x * y + " ÷ " + y, x, x + " × " + y + " = " + x * y);
	add(
		[x, x + y, x + 2 * y, "?"].join(", "),
		x + 3 * y,
		x + 2 * y + " + " + y + " = " + (x + 3 * y),
		"What comes next?|اگلا عدد کیا ہے؟|اگلا عدد کی اے؟",
	);
	add(
		x + " cm × " + y + " cm",
		2 * (x + y),
		[x, y, x, y].join(" + ") + " = " + 2 * (x + y) + " cm",
		"Rectangle perimeter in cm?|مستطیل کا محیط کتنے سینٹی میٹر ہے؟|مستطیل دا گھیرا کنے سینٹی میٹر اے؟",
	);
}
writeFileSync(
	"public/pack.json",
	JSON.stringify({ version: 2, lessons, bank }),
);
