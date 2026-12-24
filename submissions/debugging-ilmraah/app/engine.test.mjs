import { test } from "node:test";
import assert from "node:assert/strict";
import { check, pick, stats } from "./engine.ts";
import data from "./public/pack.json" with { type: "json" };
const { bank } = data;
test("72 maths questions", () => {
	assert.equal(new Set(bank.map((q) => q.p)).size, 72);
	for (const q of bank) {
		const [a, b, c] = q.p.split("\n")[1].match(/\d+/g).map(Number);
		assert.equal(
			Number(q.a),
			[a + b, a - b, a * b, a / b, c + b - a, 2 * (a + b)][q.t],
		);
	}
});
test("whole numbers", () => {
	for (const s of ["5/2", "1.2", "", "abc"])
		assert.equal(check(bank[0], s), null);
	assert.ok(check(bank[0], "۱۱"));
});
test("adaptation and recovery", () => {
	const s = { ids: [], answers: [], topic: 2 },
		h = [];
	for (const d of [1, 1, 2, 2, 1, 1, 2, 2, 0]) {
		const q = bank[pick(bank, s, h)];
		assert.equal(q.d, d);
		const ok = ![2, 3].includes(h.length);
		s.ids.push(q.id);
		s.answers.push(ok ? q.a : "0");
		h.push({ t: 2, id: q.id, ok });
		if (h.length === 4) assert.ok(stats(h, 2).weak);
	}
	assert.equal(stats(h, 2).rank, 3);
	assert.equal(new Set(s.ids).size, 9);
});
