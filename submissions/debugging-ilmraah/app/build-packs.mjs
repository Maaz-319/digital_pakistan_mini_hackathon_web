import { mkdirSync, writeFileSync } from "node:fs";
import { maths } from "./content/maths.mjs";
import { english } from "./content/english.mjs";
import { urdu } from "./content/urdu.mjs";
import { science } from "./content/science.mjs";
import { social } from "./content/social.mjs";
import { islamiat } from "./content/islamiat.mjs";

const packs = [maths, english, urdu, science, social, islamiat];
mkdirSync("public/packs", { recursive: true });

const manifest = packs.map((pack) => {
	const json = JSON.stringify(pack);
	const file = `public/packs/${pack.slug}.json`;
	writeFileSync(file, json);
	const bytes = Buffer.byteLength(json, "utf8");
	const lessonCount = pack.units.reduce((sum, u) => sum + u.lessons.length, 0);
	const questionCount = pack.units.reduce(
		(sum, u) =>
			sum +
			u.lessons.reduce((s, l) => s + l.questions.length, 0) +
			(u.match ? 1 : 0),
		0,
	);
	return {
		slug: pack.slug,
		index: pack.index,
		version: pack.version,
		title: pack.title,
		description: pack.description,
		color: pack.color,
		bytes,
		unitCount: pack.units.length,
		lessonCount,
		questionCount,
		units: pack.units.map((u) => ({
			id: u.id,
			title: u.title,
			summary: u.summary,
			lessons: u.lessons.map((l) => ({
				id: l.id,
				title: l.title,
				summary: l.summary,
			})),
		})),
	};
});

writeFileSync(
	"public/packs/index.json",
	JSON.stringify({ version: 1, subjects: manifest }),
);

console.log(
	"Built packs:",
	manifest
		.map((m) => `${m.slug}(${m.lessonCount}L/${m.questionCount}Q/${m.bytes}B)`)
		.join(", "),
);
