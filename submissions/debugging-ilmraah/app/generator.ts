export type Unit = { title: string; guide: string; pairs: string[][] };
export type Card = {
	id: string;
	subject: number;
	lesson: number;
	level: number;
	seed: number;
	type: string;
	prompt: string;
	options: string[];
	answer: string;
	hint: string;
	why: string;
	objective: string;
	fingerprint: string;
};
export const select = (s: string, n: number) => s.split("|")[n] || s;
export function random(seed: number) {
	let a = seed >>> 0;
	return (max: number) => {
		a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
		return Math.floor((a / 4294967296) * max);
	};
}
export const normalize = (s: string) =>
	s
		.trim()
		.replace(/[۰-۹٠-٩]/g, (c) => String(c.charCodeAt(0) % 16))
		.replace("٫", ".");
export function valid(q: Card, s: string) {
	return q.options.length
		? s === q.answer
		: /^\d{1,6}(\.\d{1,2})?$/.test(normalize(s)) && +normalize(s) === +q.answer;
}
export function adjust(d: number, streak: number, ok: boolean) {
	const s = ok ? Math.max(streak, 0) + 1 : Math.min(streak, 0) - 1;
	return Math.abs(s) < 2
		? [d, s]
		: [Math.min(2, Math.max(0, d + Math.sign(s))), 0];
}
export const mastery = (r: boolean[] = []) =>
	!r.length
		? 0
		: r.length < 3 || r.filter(Boolean).length / r.length < 0.5
			? 1
			: r.filter(Boolean).length / r.length < 0.8
				? 2
				: r.length < 5
					? 3
					: 4;
function arithmetic(j: number, d: number, r: (n: number) => number) {
	const a = 10 + r([70, 400, 4000][d]),
		b = 2 + r(Math.min(a - 1, [9, 70, 600][d])),
		x = 2 + r([8, 19, 48][d]),
		y = 2 + r(5 + d * 4),
		z = 1 + r(9),
		m = 10 ** (1 + r(d + 1)),
		n = 10 * m * x + z * m + r(m),
		w = 1 + r(6),
		h = 2 + r(8),
		c = 1 + r(9),
		f = (v: number) => (v / 100).toFixed(2);
	const who = ["Ali", "Sara", "Hina", "Bilal", "Noor", "Amir"][r(6)];
	const cash = b * 2 + a;
	const set: [string, number | string, string][] = [
		[`${a}, ${a + 1}, ?`, a + 2, `${a + 1} + 1`],
		[`${a} + ${b}`, a + b, `${a} + ${b - (b % 10)} + ${b % 10}`],
		[`${a} − ${b}`, a - b, `${a} − ${b - (b % 10)} − ${b % 10}`],
		[`${x} × ${y}`, x * y, `${x} × ${y - 1} + ${x}`],
		[
			`${x * y} ÷ ${y}`,
			x,
			`${y} × ? = ${x * y}   →   ${y} × ${x} = ${x * y}   →   ?`,
		],
		[
			`${n} • value of digit in place ×${m}|‌${n} میں ${m} کے مقام پر عدد کی قیمت|‌${n} وچ ${m} دی تھاں دے ہندسے دا مُل`,
			z * m,
			`${z} × ${m}`,
		],
		[
			`${a}, ${a + c}, ${a + 2 * c}, ?`,
			a + 3 * c,
			`${a + c} − ${a} = ${c}   →   ${a + 2 * c} + ${c}`,
		],
		[`${x} × ? = ${x * y}`, y, `${x * y} ÷ ${x}`],
		[`${f(a)} + ${f(b)}`, f(a + b), `(${a} + ${b}) ÷ 100`],
		[
			`${who} spends Rs ${b} from Rs ${cash}. Rupees left?|‌${cash} روپے میں سے ${b} خرچ کیے۔ کتنے بچے؟|‌${cash} روپیاں وچوں ${b} خرچے۔ کنے بچے؟`,
			cash - b,
			`${cash} − ${b}`,
		],
		[
			`${w} weeks + ${h} days in days|‌${w} ہفتے اور ${h} دن کتنے دن ہیں؟|‌${w} ہفتے تے ${h} دن کنے دن نیں؟`,
			7 * w + h,
			`${w} × 7 + ${h}`,
		],
		[`${x} m + ${y} cm → ? cm`, 100 * x + y, `${x} × 100 + ${y}`],
		[
			`${x} triangles • total sides?|‌${x} مثلثوں کی کل ضلعیں؟|‌${x} تکوناں دے کل پاسے؟`,
			3 * x,
			`${x} × 3`,
		],
		r(2)
			? [
					`Area • ${x} × ${y} cm (cm²)|رقبہ ${x} × ${y} (cm²)|رقبہ ${x} × ${y} (cm²)`,
					x * y,
					`${x} × ${y}`,
				]
			: [
					`Perimeter • ${x} × ${y} cm|محیط ${x} × ${y} cm|گھیرا ${x} × ${y} cm`,
					2 * (x + y),
					`2 × (${x} + ${y})`,
				],
		[
			`${who} has ${x} bags of ${y} pens and ${z} loose pens. Total?|‌${x} تھیلوں میں ${y} قلم فی تھیلا اور ${z} الگ ہیں۔ کل؟|‌${x} تھیلیاں وچ ${y} قلم فی تھیلی تے ${z} وکھرے نیں۔ کل؟`,
			x * y + z,
			`${x} × ${y} + ${z}`,
		],
	];
	return set[j];
}
export function generate(
	unit: Unit,
	subject: number,
	lesson: number,
	level: number,
	seed: number,
	recent: string[] = [],
): Card {
	const rng = random(Math.imul(seed ^ 0x83adc39, 2654435761)),
		queue = recent.slice(-30);
	let best: Card | undefined,
		old = Infinity;
	for (let attempt = 0; attempt < 160; attempt++) {
		let prompt = "",
			answer = "",
			why = "",
			options: string[] = [],
			type = "input",
			hint = unit.guide;
		if (subject === 0) {
			const [p, v, step] = arithmetic(lesson, level, rng);
			prompt = p;
			answer = String(v);
			why = step + " = " + answer;
			if (rng(3) === 0) {
				type = "choice";
				options = [answer];
				const scale = lesson === 8 ? 100 : 1;
				for (const offset of [-1, 1, 2, 10]) {
					const value = Math.round(+answer * scale) + offset;
					if (value >= 0)
						options.push(
							scale === 1 ? String(value) : (value / scale).toFixed(2),
						);
					if (options.length === 4) break;
				}
			}
		} else {
			const rows = unit.pairs;
			const ix = rng(rows.length),
				other = (ix + 1 + rng(rows.length - 1)) % rows.length;
			const [clue, value] = rows[ix],
				mode = rng(4);
			const tr = (fn: (l: (v: string) => string) => string) =>
				[0, 1, 2].map((i) => fn((v) => select(v, i))).join("|");
			const name = [
				"Mina",
				"Hassan",
				"Noor",
				"Zara",
				"Hamza",
				"Ali",
				"Anum",
				"Musa",
			][rng(8)];
			const fill = (v: string) => v.replaceAll("@", name);
			hint = fill(hint);
			const yes = "True|درست|ٹھیک",
				no = "False|غلط|غلط";
			why = tr((l) => fill(l(clue)) + " → " + fill(l(value)));
			if (mode === 0) {
				type = "verify";
				const ok = rng(2);
				prompt = tr(
					(l) => fill(l(clue)) + " → " + fill(l(ok ? value : rows[other][1])),
				);
				answer = ok ? yes : no;
				options = [yes, no];
			} else {
				const flip = mode === 1;
				type = flip ? "reverse" : mode === 2 ? "match" : "blank";
				prompt = tr(
					(l) =>
						l(
							flip
								? "Which clue fits?|درست اشارہ چنیں|ٹھیک اشارہ چنو"
								: mode === 2
									? "Find the match|جوڑا ملائیں|جوڑا ملاؤ"
									: "Complete the pair|جوڑا مکمل کریں|جوڑا پورا کرو",
						) +
						"\n" +
						fill(l(flip ? value : clue)) +
						(mode === 3 ? " → ___" : ""),
				);
				answer = fill(flip ? clue : value);
				options = [
					answer,
					...Array.from(
						{ length: Math.min(rows.length - 1, level + 1) },
						(_, k) => fill(rows[(ix + k + 1) % rows.length][flip ? 0 : 1]),
					),
				];
			}
		}
		if ((subject === 1 && lesson === 13) || (subject === 2 && lesson === 12)) {
			prompt = [0, 1, 2]
				.map((i) => select(hint, i) + "\n" + select(prompt, i))
				.join("|");
		}
		for (let k = options.length - 1; k > 0; k--) {
			const j = rng(k + 1);
			[options[k], options[j]] = [options[j], options[k]];
		}
		const fingerprint = subject + "." + lesson + ":" + prompt.split("|")[0],
			age = queue.lastIndexOf(fingerprint);
		const card = {
			id: [subject, lesson, seed, attempt].join("-"),
			subject,
			lesson,
			level,
			seed,
			type,
			prompt,
			options,
			answer,
			hint,
			why,
			objective: unit.title,
			fingerprint,
		};
		if (age < 0) return card;
		if (age < old) {
			old = age;
			best = card;
		}
	}
	return best!;
}
