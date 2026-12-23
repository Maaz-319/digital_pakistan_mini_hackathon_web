/**
 * Civic rules shared by the server (which enforces them) and the client (which explains them).
 * Keep this file free of Node and browser APIs.
 */

export const ROLES = ['CITIZEN', 'OFFICER', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

export const STATUSES = [
  'PENDING',
  'VERIFIED',
  'ACCEPTED',
  'ASSIGNED',
  'IN_PROGRESS',
  'AWAITING_CONFIRMATION',
  'DISPUTED',
  'REOPENED',
  'RESOLVED',
  'RESOLVED_UNCONFIRMED',
  'REJECTED',
] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<Status, string> = {
  PENDING: 'Pending verification',
  VERIFIED: 'Community verified',
  ACCEPTED: 'Accepted',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In progress',
  AWAITING_CONFIRMATION: 'Awaiting confirmation',
  DISPUTED: 'Disputed',
  REOPENED: 'Reopened',
  RESOLVED: 'Resolved',
  RESOLVED_UNCONFIRMED: 'Resolved — Unconfirmed',
  REJECTED: 'Rejected',
};

/** Closed statuses do not count as unresolved in any statistic. */
export const CLOSED: Status[] = ['RESOLVED', 'RESOLVED_UNCONFIRMED', 'REJECTED'];
export const RESOLVED: Status[] = ['RESOLVED', 'RESOLVED_UNCONFIRMED'];
/** An officer has taken the complaint on and work is under way. */
export const WORKING: Status[] = ['ACCEPTED', 'ASSIGNED', 'IN_PROGRESS', 'REOPENED'];

/** The filter tabs citizens use. Every status belongs to exactly one group. */
export const STATUS_GROUPS = {
  pending: ['PENDING'],
  verified: ['VERIFIED'],
  progress: ['ACCEPTED', 'ASSIGNED', 'IN_PROGRESS', 'AWAITING_CONFIRMATION', 'DISPUTED', 'REOPENED'],
  resolved: ['RESOLVED', 'RESOLVED_UNCONFIRMED'],
  rejected: ['REJECTED'],
} satisfies Record<string, Status[]>;
export type StatusGroup = keyof typeof STATUS_GROUPS;
export const GROUP_LABEL: Record<StatusGroup, string> = {
  pending: 'Pending',
  verified: 'Verified',
  progress: 'In progress',
  resolved: 'Resolved',
  rejected: 'Rejected',
};
export const groupOf = (s: Status): StatusGroup =>
  (Object.keys(STATUS_GROUPS) as StatusGroup[]).find((g) => (STATUS_GROUPS[g] as Status[]).includes(s))!;

/* ---------- Thresholds ---------- */

export const VERIFICATIONS_NEEDED = 3;
export const DUPLICATE_RADIUS_M = 30;
export const CONFIRMATION_WINDOW_DAYS = 7;
export const REJECTIONS_TO_REOPEN = 2;
export const MIN_ACTIVE_USERS = 10;
export const ACTIVE_WINDOW_DAYS = 90;
export const POINTS = { REPORT_VERIFIED: 10, HELPED_VERIFY: 3 } as const;
export const MAX_UPLOAD_MB = 5;
export const MAX_FILES = 3;

export const DAY = 86_400_000;
export const HOUR = 3_600_000;

/* ---------- Severity, impact, priority ---------- */

export const SEVERITIES = [
  { value: 1, label: 'Minor', hint: 'Untidy or inconvenient', score: 25 },
  { value: 2, label: 'Moderate', hint: 'Disrupts daily life', score: 50 },
  { value: 3, label: 'Serious', hint: 'Blocks access or damages property', score: 75 },
  { value: 4, label: 'Severe', hint: 'Could injure someone or spread illness', score: 100 },
] as const;

/** `people` is a reporting band chosen by the citizen, not a measured count. */
export const IMPACTS = [
  { value: 1, label: 'A few homes', people: 20, score: 25 },
  { value: 2, label: 'A whole street', people: 150, score: 50 },
  { value: 3, label: 'Several streets', people: 600, score: 75 },
  { value: 4, label: 'The neighbourhood', people: 2500, score: 100 },
] as const;

export const HAZARDS = [
  { value: 'OPEN_MANHOLE', label: 'Open manhole' },
  { value: 'LIVE_WIRE', label: 'Fallen or exposed live wire' },
  { value: 'PUBLIC_DANGER', label: 'Other immediate danger to the public' },
] as const;
export type Hazard = (typeof HAZARDS)[number]['value'];

export const PRIORITIES = ['CRITICAL', 'HIGH', 'NORMAL', 'LOW'] as const;
export type Priority = (typeof PRIORITIES)[number];
export const PRIORITY_LABEL: Record<Priority, string> = {
  CRITICAL: 'Critical',
  HIGH: 'High',
  NORMAL: 'Normal',
  LOW: 'Low',
};
/** Target time to fix, counted from the moment the complaint becomes actionable. */
export const SLA_HOURS: Record<Priority, number> = { CRITICAL: 24, HIGH: 72, NORMAL: 168, LOW: 720 };

const WEIGHTS = { severity: 0.4, impact: 0.3, verification: 0.2, age: 0.1 } as const;
export const AGE_FULL_DAYS = 30;

export interface PriorityInput {
  severity: number;
  impact: number;
  confirmations: number;
  createdAt: number;
  hazard: string | null;
  /** Ageing stops when the complaint closes. */
  closedAt?: number | null;
}
export interface PriorityFactor {
  key: keyof typeof WEIGHTS;
  label: string;
  weight: number;
  raw: number;
  points: number;
  detail: string;
}
export interface PriorityResult {
  score: number;
  level: Priority;
  override: boolean;
  factors: PriorityFactor[];
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export function computePriority(p: PriorityInput, now: number): PriorityResult {
  const sev = SEVERITIES[p.severity - 1] ?? SEVERITIES[0];
  const imp = IMPACTS[p.impact - 1] ?? IMPACTS[0];
  const days = Math.max(0, ((p.closedAt ?? now) - p.createdAt) / DAY);
  const verified = Math.min(p.confirmations, VERIFICATIONS_NEEDED);
  const raw = {
    severity: sev.score,
    impact: imp.score,
    verification: (verified / VERIFICATIONS_NEEDED) * 100,
    age: Math.min(days / AGE_FULL_DAYS, 1) * 100,
  };
  const wholeDays = Math.floor(days);
  const factors: PriorityFactor[] = [
    { key: 'severity', label: 'Severity', detail: sev.label },
    { key: 'impact', label: 'Public impact', detail: imp.label },
    {
      key: 'verification',
      label: 'Community verification',
      detail: `${p.confirmations} of ${VERIFICATIONS_NEEDED} confirmations`,
    },
    { key: 'age', label: 'Complaint age', detail: wholeDays === 1 ? '1 day' : `${wholeDays} days` },
  ].map((f) => {
    const key = f.key as keyof typeof WEIGHTS;
    return { ...f, key, weight: WEIGHTS[key], raw: round1(raw[key]), points: round1(raw[key] * WEIGHTS[key]) };
  });
  const score = Math.round(factors.reduce((s, f) => s + raw[f.key] * f.weight, 0));
  const override = Boolean(p.hazard);
  const level: Priority = override || score >= 75 ? 'CRITICAL' : score >= 55 ? 'HIGH' : score >= 35 ? 'NORMAL' : 'LOW';
  return { score, level, override, factors };
}

/** Suggests a safety hazard from free text. The citizen always makes the final choice. */
export function suggestHazard(text: string): Hazard | null {
  const t = text.toLowerCase();
  if (/(open|missing|uncovered|broken|khula|khuli)[\w\s]{0,20}(manhole|man hole|gutter|gattar)|(manhole|gutter)[\w\s]{0,20}(open|missing|uncovered|khula)|کھلا (مین ہول|گٹر)|گٹر کھلا/.test(t))
    return 'OPEN_MANHOLE';
  if (/(live|fallen|exposed|hanging|naked|nangi|bijli)[\w\s]{0,20}(wire|cable|taar)|(wire|cable|taar)[\w\s]{0,20}(fallen|fell|exposed|hanging|sparking|giri)|بجلی کی تار|ننگی تار/.test(t))
    return 'LIVE_WIRE';
  if (/(electrocut|gas leak|collaps|sinkhole|کرنٹ|گیس لیک)/.test(t)) return 'PUBLIC_DANGER';
  return null;
}

/* ---------- Civic Health Score ---------- */

export const HEALTH_CAPS = {
  /** Unresolved complaints per 1,000 residents at which the full 30 points are lost. */
  unresolvedPer1000: 0.2,
  /** Share of residents affected at which the full 15 points are lost. */
  affectedShare: 0.1,
  /** Average age of open complaints, in days, at which the full 15 points are lost. */
  openAgeDays: 30,
} as const;

export interface HealthInput {
  population: number | null;
  activeUsers: number;
  total: number;
  unresolved: { severity: number; impact: number; createdAt: number }[];
}
export interface HealthFactor {
  key: string;
  label: string;
  penalty: number;
  max: number;
  detail: string;
}
export type HealthResult =
  | { state: 'INSUFFICIENT'; reason: string; activeUsers: number }
  | { state: 'OK'; score: number; band: HealthBand; penalty: number; factors: HealthFactor[]; activeUsers: number };
export type HealthBand = 'HEALTHY' | 'MINOR' | 'MODERATE' | 'CRITICAL';
export const BAND_LABEL: Record<HealthBand, string> = {
  HEALTHY: 'Healthy',
  MINOR: 'Minor issues',
  MODERATE: 'Moderate issues',
  CRITICAL: 'Critical',
};
export const bandOf = (score: number): HealthBand =>
  score >= 80 ? 'HEALTHY' : score >= 60 ? 'MINOR' : score >= 40 ? 'MODERATE' : 'CRITICAL';

export function computeHealth(h: HealthInput, now: number): HealthResult {
  if (h.activeUsers < MIN_ACTIVE_USERS)
    return { state: 'INSUFFICIENT', reason: `Fewer than ${MIN_ACTIVE_USERS} active users`, activeUsers: h.activeUsers };
  if (!h.population) return { state: 'INSUFFICIENT', reason: 'No resident figure recorded', activeUsers: h.activeUsers };

  const n = h.unresolved.length;
  const mean = (f: (c: HealthInput['unresolved'][number]) => number) => (n ? h.unresolved.reduce((s, c) => s + f(c), 0) / n : 0);
  const per1000 = (n / h.population) * 1000;
  const sevShare = mean((c) => SEVERITIES[c.severity - 1].score) / 100;
  const people = h.unresolved.reduce((s, c) => s + IMPACTS[c.impact - 1].people, 0);
  const affected = Math.min(people / h.population, 1);
  const openShare = h.total ? n / h.total : 0;
  const age = mean((c) => Math.max(0, now - c.createdAt) / DAY);

  const factor = (key: string, label: string, max: number, ratio: number, detail: string): HealthFactor => ({
    key,
    label,
    max,
    penalty: round1(Math.min(Math.max(ratio, 0), 1) * max),
    detail,
  });
  const factors = [
    factor('unresolved', 'Unresolved per 1,000 residents', 30, per1000 / HEALTH_CAPS.unresolvedPer1000, `${per1000.toFixed(2)} per 1,000`),
    factor('severity', 'Average severity', 25, sevShare, n ? `${Math.round(sevShare * 100)} out of 100` : 'Nothing open'),
    factor('affected', 'Affected people share', 15, affected / HEALTH_CAPS.affectedShare, `${(affected * 100).toFixed(1)}% of residents`),
    factor('open', 'Unresolved share', 15, openShare, `${n} of ${h.total} reports`),
    factor('age', 'Age of open complaints', 15, age / HEALTH_CAPS.openAgeDays, n ? `${Math.round(age)} days on average` : 'Nothing open'),
  ];
  const penalty = round1(factors.reduce((s, f) => s + f.penalty, 0));
  const score = Math.round(Math.min(100, Math.max(0, 100 - penalty)));
  return { state: 'OK', score, band: bandOf(score), penalty, factors, activeUsers: h.activeUsers };
}

/* ---------- Geography ---------- */

export function distanceM(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const rad = Math.PI / 180;
  const dLat = (bLat - aLat) * rad;
  const dLng = (bLng - aLng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}
/** Generous bounding box for Pakistan; used only to reject obviously wrong coordinates. */
export const inPakistan = (lat: number, lng: number) => lat >= 23.4 && lat <= 37.2 && lng >= 60.8 && lng <= 77.9;
