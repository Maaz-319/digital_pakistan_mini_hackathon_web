import { useCallback, useEffect, useRef, useState } from 'react';

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public fields: Record<string, string> = {},
  ) {
    super(message);
  }
  /** The request never reached the server. */
  get offline() {
    return this.status === 0;
  }
}

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  const form = opts.body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method: opts.method ?? (opts.body === undefined ? 'GET' : 'POST'),
      headers: opts.body !== undefined && !form ? { 'Content-Type': 'application/json' } : undefined,
      body: form ? (opts.body as FormData) : opts.body === undefined ? undefined : JSON.stringify(opts.body),
      signal: opts.signal,
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new ApiError('No connection. Check your internet and try again.', 0);
  }
  const data = await res.json().catch(() => null);
  if (!data && res.status >= 500) throw new ApiError('The server could not be reached. Please try again.', 0);
  if (!res.ok) throw new ApiError(data?.error ?? 'Something went wrong. Please try again.', res.status, data?.fields);
  return data as T;
}
export const post = <T = any>(path: string, body: unknown = {}) => api<T>(path, { method: 'POST', body });

export function qs(params: Record<string, string | number | undefined | null>) {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') u.set(k, String(v));
  const s = u.toString();
  return s ? `?${s}` : '';
}

/** The last answers, so going back to a page shows it at once while fresh data loads. Emptied when the account changes. */
const seen = new Map<string, unknown>();
export const forgetResponses = () => seen.clear();

/**
 * Loads `path` and keeps the previous data on screen while a new query loads. With `every`, it also
 * refreshes on that interval, but only while the tab is visible.
 */
export function useApi<T = any>(path: string | null, every = 0) {
  const [data, setData] = useState<T | null>(() => (path ? ((seen.get(path) as T) ?? null) : null));
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(Boolean(path));
  const [tick, setTick] = useState(0);
  const base = useRef<string | null>(null);
  useEffect(() => {
    if (!path) return;
    const c = new AbortController();
    const resource = path.split('?')[0];
    if (base.current !== null && base.current !== resource) setData((seen.get(path) as T) ?? null);
    base.current = resource;
    setLoading(true);
    api<T>(path, { signal: c.signal })
      .then((d) => {
        if (seen.size > 40) seen.delete(seen.keys().next().value!);
        seen.set(path, d);
        setData(d);
        setError(null);
        setLoading(false);
      })
      .catch((e) => {
        if (e.name === 'AbortError') return;
        setError(e);
        setLoading(false);
      });
    return () => c.abort();
  }, [path, tick]);
  const reload = useCallback(() => setTick((n) => n + 1), []);
  useEffect(() => {
    if (!every) return;
    const again = () => document.visibilityState === 'visible' && reload();
    const h = setInterval(again, every);
    document.addEventListener('visibilitychange', again);
    return () => {
      clearInterval(h);
      document.removeEventListener('visibilitychange', again);
    };
  }, [every, reload]);
  return { data, error, loading, reload, setData };
}

/* ---------- Types returned by the API ---------- */
import type { HealthResult, Priority, PriorityResult, Role, Status, StatusGroup } from '../../../shared/rules.ts';

export interface Named { id: number; name: string; nameUr?: string }
export interface User { id: number; name: string; email: string; role: Role; isDemo: boolean; tutorialDone: boolean; createdAt: number; department: Named | null; area: Named | null;
  /** A home area that is not on the list, as this person described it. */
  ownArea: { name: string; lat: number; lng: number; status: 'OPEN' | 'DECLINED'; note: string } | null;
}
export interface Category { id: number; key: string; label: string; labelUr: string; departmentId: number }
export interface AreaInfo extends Named { lat: number; lng: number; radiusM: number; city: string | null }
export interface Meta { demoMode: boolean; samples: boolean; categories: Category[]; departments: Named[]; areas: AreaInfo[] }
export interface MapItem {
  id: number; ref: string; title: string; category: { id: number; key: string; label: string; labelUr: string }; area: Named | null; city: string | null;
  lat: number; lng: number; address: string; status: Status; hazard: string | null; confirmations: number; communityVerified: boolean;
  priority: { score: number; level: Priority; override: boolean }; photo: string | null; isDemo: boolean; createdAt: number; excerpt?: string; repairDays: number | null;
}
export interface Complaint extends MapItem { description: string; department: Named; worker: string | null; after: string | null; closedAt: number | null; updatedAt: number; dueAt: number | null; overdue: boolean }
export interface Evidence { id: number; kind: 'REPORT' | 'SUPPORT' | 'PROGRESS' | 'RESOLUTION' | 'DISPUTE'; url: string; round: number; createdAt: number }
export interface LedgerEvent { id: number; type: string; from: Status | null; to: Status | null; note: string; createdAt: number; hash: string; actor: string }
export interface Detail extends Omit<Complaint, 'priority'> {
  priority: PriorityResult; severity: number; impact: number; accuracyM: number | null; locationSource: 'GPS' | 'MANUAL' | 'DEMO';
  rejectReason: string | null; resolutionAt: number | null; resolutionRound: number; reporter: string; evidence: Evidence[];
  verifications: { id: number; note: string; createdAt: number; name: string }[];
  votes: { id: number; vote: 'CONFIRM' | 'REJECT'; comment: string; round: number; createdAt: number; name: string; byReporter: boolean }[];
  events: LedgerEvent[]; ledger: { intact: boolean; entries: number };
  duplicates: { id: number; ref: string; distanceM: number; status: string }[];
  viewer: { isReporter: boolean; verified: boolean; flagged: boolean; canVerify: boolean; canFlag: boolean; canVote: boolean; canManage: boolean };
}
export interface Paged<T> { items: T[]; total: number; page: number; pageSize: number }
export interface AreaHealth extends AreaInfo { population: number | null; populationSource: string; total: number; unresolved: number; health: HealthResult; previous: number | null }
export interface CityHealth { key: string; areas: number; health: HealthResult; previous: number | null; population: number | null; total: number; unresolved: number; resolved: number; demoRecords: number }
export interface Department extends Named { total: number; resolved: number; open: number; overdue: number; onTime: number; late: number; onTimePct: number | null; avgDays: number | null; takenDays: number | null; allowedDays: number | null }
export interface TrendPoint { start: number; reported: number; resolved: number; pending: number }
export type Interval = 'day' | 'week' | 'month';
export type Trend = Record<Interval, TrendPoint[]>;
export interface LevelCount { level: Priority; open: number; closed: number }
export interface Analytics {
  generatedAt: number; demoRecords: number; trendDays: number;
  totals: { total: number; pending: number; verified: number; open: number; overdue: number; resolved: number; confirmed: number; rejected: number; avgResolutionDays: number | null; onTimePct: number | null };
  groups: Record<StatusGroup | 'all', number>; departments: Department[];
  categories: { key: string; label: string; labelUr: string; count: number; open: number }[];
  priorities: LevelCount[];
  verification: { reported: number; confirmedOnce: number; verified: number; rejected: number; confirmations: number };
  trend: Trend; areas: AreaHealth[]; city: CityHealth | null; cities: CityHealth[];
}
