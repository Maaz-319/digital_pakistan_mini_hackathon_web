import test from "node:test";
import assert from "node:assert/strict";
import {
  allowed,
  similar,
  openDuplicate,
  seed,
  combos,
  aggregate,
} from "../app/data.ts";
test("Student verification and reopening", () => {
  assert.ok(allowed(0, 1, true, false));
  assert.ok(allowed(1, 2, true, false));
  assert.ok(!allowed(2, 4, true, true));
  assert.ok(!allowed(2, 4, false, false));
  assert.ok(allowed(2, 4, false, true));
  assert.ok(allowed(2, 3, false, true));
  assert.ok(allowed(3, 1, true, false));
  assert.ok(!allowed(0, 4, false, true));
});
test("Avoid duplicate open reports, allow recurrence", () => {
  let d = seed();
  assert.equal(openDuplicate(d, "Room 12", "Projector", "")?.id, 147);
  assert.equal(openDuplicate(d, "Library", "Water supply", ""), undefined);
});
test("Only available combos within budget at the same cafe", () => {
  let d = seed();
  assert.equal(combos(d.food, 220).length, 1);
  d.food.find(
    (x) => x.name === "Lemonade" && x.cafe === "Green Café",
  ).available = false;
  assert.equal(combos(d.food, 220).length, 0);
});
test("Item matching and illustrative formula", () => {
  assert.ok(similar("Black calculator", "black scientific calculator") > 0.5);
  assert.equal(similar("Wallet", "Calculator"), 0);
  assert.equal(aggregate([95, 90, 80]), "86.00");
});
import { matches, needsReview } from "../app/data.ts";
test("Unanswered reports reach admin and verified cases leave the queue", () => {
  const issue = seed().issues[3];
  assert.equal(needsReview(issue), true);
  assert.equal(needsReview({ ...issue, stage: 4, escalated: true }), false);
  assert.equal(needsReview({ ...issue, stage: 3, created: Date.now() }), true);
});
test("Match belongings within one week at the same place", () => {
  const item = seed().items[0],
    other = { ...item, owner: 0, lost: true };
  assert.ok(matches(item, other));
  assert.ok(!matches(item, { ...other, where: "Lab 1" }));
  assert.ok(!matches(item, { ...other, day: "2022-12-02" }));
});
import { fit, merit, pairs } from "../app/extensions.ts";
test("Merit simulation validates weights and estimates a required test percentage", () => {
  assert.equal(merit([95, 90, 80], [20, 30, 50], 85).aggregate, "86.00");
  assert.equal(merit([95, 90, 80], [20, 30, 50], 85).required, 78);
  assert.equal(merit([0, 0, 80], [20, 30, 50], 80).required, null);
  assert.equal(merit([95, 90, 80], [20, 30, 45], 85), null);
});
test("Mentor fit accounts only for selected criteria and open times", () => {
  const g = {
    slots: ["time"],
    background: "Pre-medical",
    expertise: "Programming",
    languages: "English, Urdu",
    mode: "Online",
  };
  assert.equal(fit(g, "prog", "pre-medical", "urdu", "Online").score, 100);
  assert.equal(fit(g, "History", "pre-medical", "urdu", "Online").score, 70);
  assert.equal(fit({ ...g, slots: [] }, "", "", "", "").score, 0);
});
test("Marketplace pairing enforces serving availability, budget, archive and vendor", () => {
  const menu = seed().food;
  assert.equal(pairs(menu, 220).length, 1);
  assert.equal(pairs(menu, 219).length, 0);
  menu.at(-1).archived = true;
  assert.equal(pairs(menu, 220).length, 0);
});
import { csv, summarize } from "../app/insights.ts";
test("Awaiting confirmation stays open without inflating overdue counts", () => {
  const base = {
    kind: "Computer",
    created: 0,
    verified: 0,
    reopens: 0,
    followers: [1],
  };
  const result = summarize(
    [
      { ...base, stage: 2 },
      { ...base, stage: 4 },
      { ...base, stage: 3, reopens: 2, followers: [1, 2] },
    ],
    90000000,
  );
  assert.deepEqual(result, {
    open: 2,
    closed: 1,
    awaiting: 1,
    overdue: 1,
    reopens: 2,
    joins: 1,
    rate: 33,
  });
  assert.equal(summarize([]).rate, 0);
});
test("CSV preserves Urdu, escapes quotes and neutralizes formula prefixes", () => {
  assert.equal(
    csv([["کام", 'He said "yes"', 3]]),
    '"کام","He said ""yes""","3"',
  );
  assert.equal(csv([["=2+3"]]), '"\'=2+3"');
});
