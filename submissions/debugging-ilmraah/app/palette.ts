const subjects: Record<string, string> = {
	maths: "#593222",
	english: "#994d2a",
	urdu: "#84572f",
	science: "#754128",
	social: "#95532f",
	islamiat: "#402419",
};

export function courseColor(slug: string) {
	return subjects[slug] ?? "#502d1f";
}
