import { useCallback, useState } from 'react';
import { cityByKey, cityFor } from '../../../shared/cities.ts';
import { useSession } from './session.tsx';

const KEY = 'hs-city';
/** The city this person last looked at. Falls back to the city of their home area, and otherwise to nothing. */
export function useSavedCity() {
  const { user, meta } = useSession();
  const [picked, setPicked] = useState(() => localStorage.getItem(KEY));
  const own = user?.ownArea;
  const home = own ? cityFor(own.lat, own.lng)?.key ?? null : meta?.areas.find((a) => a.id === user?.area?.id)?.city ?? null;
  const save = useCallback((key: string) => {
    localStorage.setItem(KEY, key);
    setPicked(key);
  }, []);
  // 'all' is a real choice, so it is kept apart from never having chosen.
  return { city: picked === 'all' ? null : (cityByKey(picked)?.key ?? home), chosen: Boolean(picked), home, save };
}

/* ---------- Periods ---------- */

/** Calendar days in Pakistan, as YYYY-MM-DD. */
export const dayKey = (t = Date.now()) => new Date(t + 5 * 3_600_000).toISOString().slice(0, 10);
export const PERIODS = [['', 'All time'], ['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['custom', 'Choose dates']] as const;
const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
/** Turns the address-bar values into the two dates the API expects. */
export function periodRange(get: (k: string) => string): { from: string; to: string } {
  const p = get('period');
  if (/^\d{1,3}$/.test(p) && Number(p) > 0) return { from: dayKey(Date.now() - (Number(p) - 1) * 86_400_000), to: '' };
  if (p === 'custom') return { from: isDay(get('from')) ? get('from') : '', to: isDay(get('to')) ? get('to') : '' };
  return { from: '', to: '' };
}
