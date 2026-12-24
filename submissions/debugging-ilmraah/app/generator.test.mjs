import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generate, select, valid, adjust, mastery } from "./generator.ts";
const courses = Array.from({ length: 6 }, (_, i) =>
	JSON.parse(readFileSync("public/course" + i + ".json")),
);
function verify(q) {
	assert.ok(valid(q, q.answer));
	for (let i = 0; i < 3; i++) {
		const opts = q.options.map((o) => select(o, i));
		assert.equal(new Set(opts).size, opts.length, q.prompt);
		if (opts.length)
			assert.equal(opts.filter((o) => o === select(q.answer, i)).length, 1);
		for (const v of [q.prompt, q.answer, q.hint, q.why, ...q.options])
			assert.ok(select(v, i) && !/@|undefined|NaN/.test(v), v);
	}
}
test("11250 maths solutions across 15 topics and 3 levels", () => {
	for (let j = 0; j < 15; j++)
		for (let d = 0; d < 3; d++) {
			const recent = [];
			for (let s = 0; s < 250; s++) {
				const q = generate(courses[0][j], 0, j, d, s, recent);
				verify(q);
				const [a, b, c] = q.prompt.match(/\d+(?:\.\d+)?/g).map(Number);
				const expected = [
					a + 2,
					a + b,
					a - b,
					a * b,
					a / b,
					(Math.floor(a / b) % 10) * b,
					c + b - a,
					b / a,
					Math.round((a + b) * 100) / 100,
					b - a,
					a * 7 + b,
					a * 100 + b,
					a * 3,
					q.prompt.startsWith("Area") ? a * b : 2 * (a + b),
					a * b + c,
				][j];
				assert.equal(+q.answer, expected, q.prompt);
				assert.ok(q.why.endsWith("= " + q.answer));
				assert.ok(expected >= 0 && Number.isFinite(expected));
				if (j !== 12 || d !== 0) {
					if (j !== 7 && j !== 3 && j !== 4 && j !== 12)
						assert.ok(!recent.includes(q.fingerprint), q.prompt);
				}
				recent.push(q.fingerprint);
				if (recent.length > 30) recent.shift();
			}
		}
});
test("all packs and localised options", () => {
	for (const [i, units] of courses.entries()) {
		assert.ok(units.length >= 12);
		if (i)
			for (const [j, u] of units.entries()) {
				assert.ok(u.pairs.length >= 3);
				for (let l = 0; l < 3; l++)
					for (let side = 0; side < 2; side++)
						assert.equal(
							new Set(u.pairs.map((row) => select(row[side], l))).size,
							u.pairs.length,
							u.title,
						);
				for (let seed = 0; seed < 90; seed++)
					verify(generate(u, i, j, seed % 3, seed));
			}
	}
});
test("seed, exhaustion, mastery and adaptive bounds", () => {
	const seen = [];
	for (let i = 0; i < 40; i++) {
		const args = [courses[4][3], 4, 3, 1, i, seen];
		const q = generate(...args);
		assert.deepEqual(q, generate(...args));
		seen.push(q.fingerprint);
	}
	assert.equal(new Set(seen).size, 18);
	assert.deepEqual(adjust(1, 1, true), [2, 0]);
	assert.deepEqual(adjust(1, -1, false), [0, 0]);
	assert.equal(mastery([true, true, true, true, true]), 4);
});
