/** Reverse geocoding with OpenStreetMap Nominatim: cached, and never faster than one request per second. */
import { config } from '../config.ts';
import { get, run } from '../db.ts';

type Lang = 'en' | 'ur';
const keyOf = (lat: number, lng: number, lang: Lang) => `${lang}:${lat.toFixed(4)},${lng.toFixed(4)}`;
let nextSlot = 0;

/** Returns a readable address, or null when none can be found within `maxWaitMs`. It never throws. */
export async function reverseGeocode(lat: number, lng: number, lang: Lang = 'en', maxWaitMs = 5000): Promise<string | null> {
  const key = keyOf(lat, lng, lang);
  const hit = get('SELECT address FROM geocode_cache WHERE key = ?', key);
  if (hit) return hit.address;
  if (!config.geocoderUrl) return null;
  const wait = Math.max(0, nextSlot - Date.now());
  if (wait > maxWaitMs) return null;
  nextSlot = Date.now() + wait + 1100;
  await new Promise((r) => setTimeout(r, wait));
  try {
    const u = new URL('/reverse', config.geocoderUrl);
    u.search = new URLSearchParams({ format: 'jsonv2', lat: lat.toFixed(5), lon: lng.toFixed(5), zoom: '18', 'accept-language': lang }).toString();
    const r = await fetch(u, { headers: { 'User-Agent': config.geocoderAgent }, signal: AbortSignal.timeout(8000) });
    const j: any = r.ok ? await r.json() : null;
    const a = j?.address ?? {};
    const parts = [a.road ?? a.pedestrian ?? j?.name, a.neighbourhood ?? a.quarter, a.suburb ?? a.residential, a.city ?? a.town ?? a.village ?? a.county].filter(Boolean);
    const address: string | null = [...new Set(parts)].join(', ') || j?.display_name || null;
    if (address) run('INSERT OR REPLACE INTO geocode_cache VALUES (?,?,?)', key, address, Date.now());
    return address;
  } catch {
    return null;
  }
}

/**
 * Fills in the address of a report that was sent without one, because the citizen was offline or
 * quicker than the lookup. Runs after the response, so a slow map service never delays a report.
 */
export async function fillAddress(id: number, lat: number, lng: number) {
  const address = await reverseGeocode(lat, lng, 'en', 30_000);
  if (address) run("UPDATE complaints SET address = ? WHERE id = ? AND address = ''", address.slice(0, 300), id);
}
