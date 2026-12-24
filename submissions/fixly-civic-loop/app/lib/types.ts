import type { Status, Level } from "./rules";
export type Item = { id: string; title: string; description: string; category: string; status: Status; votes: number; upvoted: boolean; severity: Level; score: number; area: string | null; department: string | null; departmentId: number; lat: number; lng: number; createdAt: string; updatedAt: string; overdue: boolean; reopens: number; comeback: boolean; distanceKm?: number; mine: boolean };
export type Ev = { role: string; from: string | null; to: string; createdAt: string; reason?: string; by: string };
export type Detail = Item & { events: Ev[]; photos: { id: string; kind: "before" | "after" }[]; isReporter: boolean; solveNote: string | null; reviewReason: string | null; final: boolean; rejectedCount: number; redirectCount: number; answerDeadline: string | null; comebackOf: string | null; reporter?: { id: number; name: string; email: string } };
export type Dept = { id: number; name: string };
export type Area = { id: number; name_en: string; lat: number; lng: number };
