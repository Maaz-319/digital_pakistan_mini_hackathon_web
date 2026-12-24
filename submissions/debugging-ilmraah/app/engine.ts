export type Q = {
	id: number;
	t: number;
	d: number;
	p: string;
	a: string;
	e: string;
	choices?: string[];
};
export type Attempt = { id: number; t: number; ok: boolean; date: string };
export type Session = {
	ids: number[];
	answers: string[];
	draft: string;
	topic: number;
	size: number;
};

export type LessonQuestion = {
	id: string;
	type: "mcq" | "tf" | "blank";
	prompt: string;
	options?: string[];
	answer: string;
	explain: string;
};
export type LessonData = {
	id: string;
	title: string;
	summary: string;
	body: string;
	example: string;
	diagram?: string;
	tip: string;
	questions: LessonQuestion[];
};
export type UnitData = {
	id: string;
	title: string;
	summary: string;
	match?: [string, string][];
	lessons: LessonData[];
};
export type SubjectPack = {
	slug: string;
	index: number;
	version: number;
	title: string;
	description: string;
	color: string;
	units: UnitData[];
};
export type SubjectSummary = {
	slug: string;
	index: number;
	version: number;
	title: string;
	description: string;
	color: string;
	bytes: number;
	unitCount: number;
	lessonCount: number;
	questionCount: number;
	units: {
		id: string;
		title: string;
		summary: string;
		lessons: { id: string; title: string; summary: string }[];
	}[];
};
export type PackManifest = { version: number; subjects: SubjectSummary[] };

export type MistakeItem = {
	id: string;
	slug: string;
	unitId: string;
	lessonId: string;
	prompt: string;
	type: "mcq" | "tf" | "blank";
	options?: string[];
	answer: string;
	explain: string;
	date: string;
};

export type RecentLesson = {
	slug: string;
	lessonId: string;
	title: string;
	date: string;
};

export type PackQuizResult = {
	uid: string;
	slug: string;
	unitId?: string;
	title: string;
	score: number;
	total: number;
	date: string;
};

export type Profile = {
	exams?: Record<number, { ids: number[]; pos: number; answers: number[] }>;
	read?: number[];
	marks?: number[];
	lastUnit?: number;
	responses?: Record<number, boolean>;
	drills?: Record<
		number,
		{ order: number[]; flip: boolean; picks: number[]; pos: number }
	>;
	id: string;
	name: string;
	face: number;
	lang: number;
	done: number[];
	lesson: number;
	h: Attempt[];
	results: { uid: string; date: string; score: number; size: number }[];
	quiz?: Session;
	steps: Record<number, number>;
	// Rich Grade 5 curriculum fields (optional for backwards compatibility)
	completedLessons?: string[];
	savedLessons?: string[];
	recentLessons?: RecentLesson[];
	unitScores?: Record<
		string,
		{ score: number; total: number; date: string; missed: string[] }
	>;
	lessonChecks?: Record<string, boolean>;
	mistakes?: MistakeItem[];
	packResults?: PackQuizResult[];
};

export const day = (n = 0) => {
	const d = new Date();
	d.setDate(d.getDate() - n);
	return [
		d.getFullYear(),
		String(d.getMonth() + 1).padStart(2, "0"),
		String(d.getDate()).padStart(2, "0"),
	].join("-");
};

export const tr = (s: string, lng: number) => {
	if (!s) return "";
	const parts = s.split("|");
	return parts[lng] || parts[0] || s;
};

export const normalizeDigits = (s: string) =>
	s
		.trim()
		.replace(/[۰-۹٠-٩]/g, (c) => String(c.charCodeAt(0) % 16))
		.replace("٫", ".");

export function cleanName(raw: string) {
	let out = "";
	for (const ch of raw) {
		const code = ch.charCodeAt(0);
		if (code < 32 || code === 127 || ch === "<" || ch === ">") continue;
		out += ch;
	}
	return out.replace(/\s+/g, " ").trim().slice(0, 24);
}

export function formatBytes(bytes: number) {
	if (bytes <= 0) return "0 KB";
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function readProfiles(key: string): {
	profiles: Profile[];
	error?: "corrupt" | "blocked";
} {
	try {
		const raw = localStorage.getItem(key);
		if (!raw) return { profiles: [] };
		const parsed = JSON.parse(raw);
		if (!Array.isArray(parsed)) return { profiles: [], error: "corrupt" };
		const valid = parsed.filter(
			(r): r is Profile =>
				!!r &&
				typeof r === "object" &&
				typeof r.id === "string" &&
				typeof r.name === "string",
		);
		return { profiles: valid };
	} catch {
		return { profiles: [], error: "corrupt" };
	}
}

export function writeProfiles(
	key: string,
	rows: Profile[],
): { ok: boolean; error?: "quota" | "blocked" } {
	try {
		localStorage.setItem(key, JSON.stringify(rows));
		return { ok: true };
	} catch (err) {
		if (err instanceof DOMException && err.name === "QuotaExceededError") {
			return { ok: false, error: "quota" };
		}
		return { ok: false, error: "blocked" };
	}
}

export function check(q: Q, input: string) {
	const s = normalizeDigits(input);
	return /^\d{1,6}$/.test(s) ? Number(s) === Number(q.a) : null;
}

export function checkLessonAnswer(
	q: LessonQuestion,
	input: string,
): boolean | null {
	const cleaned = normalizeDigits(input);
	if (!cleaned) return null;
	if (q.type === "mcq") {
		return cleaned === q.answer;
	}
	if (q.type === "tf") {
		const lower = cleaned.toLowerCase();
		if (lower !== "true" && lower !== "false") return null;
		return lower === q.answer.toLowerCase();
	}
	const norm = (v: string) => normalizeDigits(v).toLowerCase().replace(/\s+/g, " ");
	const user = norm(cleaned);
	const accepted = q.answer.split("|").map(norm).filter(Boolean);
	if (accepted.includes(user)) return true;
	if (
		/^-?\d+(\.\d+)?$/.test(user) &&
		accepted.some((a) => /^-?\d+(\.\d+)?$/.test(a) && Number(a) === Number(user))
	) {
		return true;
	}
	return false;
}

export function stats(h: Attempt[], t = -1) {
	const rows = h.filter((r) => t < 0 || r.t === t),
		n = rows.length,
		correct = rows.filter((r) => r.ok).length,
		rate = n ? Math.round((correct * 100) / n) : 0;
	const recent = rows.slice(-5),
		hits = recent.filter((r) => r.ok).length,
		score = hits / (recent.length || 1);
	return {
		n,
		correct,
		rate,
		hits,
		last: rows.at(-1)?.date,
		weak: recent.length - hits >= 2 && score < 0.8,
		rank: n < 3 ? 0 : score < 0.5 ? 1 : score < 0.8 ? 2 : 3,
	};
}

export function pick(bank: Q[], s: Session, h: Attempt[]) {
	const used = s.ids.map((i) => bank[i]),
		last = used.at(-1);
	let d = 1,
		streak = 0;
	used.forEach((q, i) => {
		const ok = check(q, s.answers[i]);
		streak = ok ? Math.max(0, streak) + 1 : Math.min(0, streak) - 1;
		if (Math.abs(streak) === 2) {
			d = Math.max(0, Math.min(2, q.d + Math.sign(streak)));
			streak = 0;
		}
	});
	const pool = bank.filter((q) => s.topic < 0 || q.t === s.topic);
	const cost = (q: Q) =>
		Number(s.ids.includes(q.id)) * 1000 +
		Math.abs(q.d - d) * 100 +
		Number(h.slice(-8).some((r) => r.id === q.id)) * 10 +
		used.filter((x) => x.t === q.t).length * 3 +
		Number(q.t === last?.t) -
		Number(stats(h, q.t).weak) * 2;
	return pool.sort((a, b) => cost(a) - cost(b))[0].id;
}
