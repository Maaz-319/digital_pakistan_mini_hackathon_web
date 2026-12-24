/** Pure rules shared by server and tests. Mirrors docs/SPEC.md. No other transition exists. */
export type Status = "submitted" | "processing" | "marked_solved" | "confirmed" | "reopened" | "rejected" | "withdrawn" | "discarded" | "admin_review" | "closed_by_admin";
export type Actor = "reporter" | "department" | "admin" | "system";
export type Role = Actor;
export const OPEN: Status[] = ["submitted", "processing", "reopened"];

const T: { from: Status[]; to: Status; by: Actor }[] = [
  { from: ["submitted"], to: "withdrawn", by: "reporter" },
  { from: ["submitted", "reopened"], to: "processing", by: "department" },
  { from: ["processing"], to: "marked_solved", by: "department" },
  { from: ["submitted", "processing", "reopened"], to: "rejected", by: "department" },
  { from: ["marked_solved"], to: "confirmed", by: "reporter" },
  { from: ["marked_solved"], to: "reopened", by: "reporter" },
  { from: ["marked_solved"], to: "admin_review", by: "system" },
  { from: ["admin_review"], to: "closed_by_admin", by: "admin" },
  { from: ["admin_review"], to: "reopened", by: "admin" },
  { from: ["closed_by_admin"], to: "reopened", by: "reporter" },
  { from: ["rejected"], to: "reopened", by: "reporter" },
  { from: ["rejected", "reopened"], to: "admin_review", by: "system" },
  { from: ["discarded"], to: "admin_review", by: "reporter" },
  { from: ["admin_review"], to: "submitted", by: "admin" },
  { from: ["admin_review"], to: "rejected", by: "admin" },
  { from: ["admin_review"], to: "discarded", by: "admin" },
];
export const canTransition = (from: Status, to: Status, by: Actor) => T.some((t) => t.to === to && t.by === by && t.from.includes(from));
export type Ctx = { note?: string; afterPhoto?: boolean; reason?: string };
export function transition(from: Status, to: Status, by: Actor, ctx: Ctx = {}): { ok: true } | { ok: false; error: string } {
  if (!canTransition(from, to, by)) return { ok: false, error: "That change is not allowed from here." };
  if (to === "marked_solved" && !ctx.note?.trim()) return { ok: false, error: "Solving needs a note for the reporter. An after-photo is optional." };
  if ((to === "rejected" || (to === "reopened" && by === "admin")) && !ctx.reason?.trim()) return { ok: false, error: "A reason is required." };
  return { ok: true };
}
const BASE = { Low: 10, Medium: 25, High: 40, Urgent: 55 } as const;
export type Level = keyof typeof BASE;
export const severityScore = (level: Level, upvotes: number, daysOpen: number) => BASE[level] + Math.min(upvotes, 25) + Math.min(Math.floor(daysOpen) * 2, 20);
export const severityLevel = (score: number): Level => (score >= 55 ? "Urgent" : score >= 40 ? "High" : score >= 25 ? "Medium" : "Low");
/** Asia/Karachi (UTC+5) day start, as a Date. */
export function karachiDayStart(at = new Date()) { const o = 5 * 3600_000; return new Date(Math.floor((at.getTime() + o) / 86400_000) * 86400_000 - o); }
export const roundCoord = (n: number) => Math.round(n / 0.0005) * 0.0005; // about 50 m

export function haversineKm(a: number, b: number, c: number, d: number) { const r = (x: number) => (x * Math.PI) / 180; const h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); }
