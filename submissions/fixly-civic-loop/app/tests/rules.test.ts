import { describe, it, expect } from "vitest";
import { canTransition, transition, severityScore, severityLevel, karachiDayStart, type Status, type Actor } from "../lib/rules";

const ST: Status[] = ["submitted", "processing", "marked_solved", "confirmed", "reopened", "rejected", "withdrawn", "discarded", "admin_review", "closed_by_admin"];
const AC: Actor[] = ["reporter", "department", "admin", "system"];
const ALLOWED = ["submitted>withdrawn:reporter", "submitted>processing:department", "reopened>processing:department", "processing>marked_solved:department", "submitted>rejected:department", "processing>rejected:department", "reopened>rejected:department", "marked_solved>confirmed:reporter", "marked_solved>reopened:reporter", "marked_solved>admin_review:system", "admin_review>closed_by_admin:admin", "admin_review>reopened:admin", "closed_by_admin>reopened:reporter", "rejected>reopened:reporter", "rejected>admin_review:system", "reopened>admin_review:system", "discarded>admin_review:reporter", "admin_review>submitted:admin", "admin_review>rejected:admin", "admin_review>discarded:admin"];
describe("S1 transitions", () => {
  it("allows exactly the table and refuses every other (from,to,actor)", () => {
    const got: string[] = [];
    for (const f of ST) for (const t of ST) for (const a of AC) if (canTransition(f, t, a)) got.push(`${f}>${t}:${a}`);
    expect(got.sort()).toEqual([...ALLOWED].sort());
  });
});
describe("S2 required inputs", () => {
  it("solve needs a note; the after-photo is optional", () => {
    expect(transition("processing", "marked_solved", "department", {}).ok).toBe(false);
    expect(transition("processing", "marked_solved", "department", { note: "done" }).ok).toBe(true);
    expect(transition("processing", "marked_solved", "department", { note: "done", afterPhoto: true }).ok).toBe(true);
  });
  it("reject needs a reason", () => {
    expect(transition("submitted", "rejected", "department", {}).ok).toBe(false);
    expect(transition("submitted", "rejected", "department", { reason: "Not ours" }).ok).toBe(true);
  });
});
describe("S4 severity", () => {
  it("High, 26 upvotes, 4 days = 73 Urgent", () => { const s = severityScore("High", 26, 4); expect(s).toBe(73); expect(severityLevel(s)).toBe("Urgent"); });
  it("Medium, 8, 1 day = 35", () => expect(severityScore("Medium", 8, 1)).toBe(35));
  it("caps", () => expect(severityScore("Low", 99, 99)).toBe(10 + 25 + 20));
});
describe("S5 day boundary", () => {
  it("uses Asia/Karachi", () => { const d = karachiDayStart(new Date("2026-12-23T20:30:00Z")); expect(d.toISOString()).toBe("2026-12-23T19:00:00.000Z"); });
});
