/** Home areas that are not on the list: a citizen names one at sign-up, uses it at once, and the administrator decides. */
import { z } from 'zod';
import { inPakistan } from '../../../shared/rules.ts';
import { get, insert, run, type Row } from '../db.ts';
import { bad } from '../lib/errors.ts';
import { text } from '../lib/http.ts';

const PIN = 'Put the pin on your area.';
export const newArea = z.object({ name: text(2, 60, 'Area name'), lat: z.number({ error: PIN }), lng: z.number({ error: PIN }) });
type NewArea = z.infer<typeof newArea>;

/** Three decimals are about 100 metres: enough to find a neighbourhood, too coarse to point at a home. */
const coarse = (n: number) => Math.round(n * 1000) / 1000;
export function checkNewArea(b: NewArea): NewArea {
  if (!inPakistan(b.lat, b.lng)) throw bad('This place is outside Pakistan. Please move the pin.', { 'newArea.lat': 'This place is outside Pakistan. Please move the pin.' });
  return { name: b.name.replace(/\s+/g, ' '), lat: coarse(b.lat), lng: coarse(b.lng) };
}

/** Saves or replaces this person's request. Sending the same one again changes nothing, so a decision is not reopened by accident. */
export function requestArea(userId: number, b: NewArea, at = Date.now()) {
  const old = get('SELECT * FROM area_requests WHERE user_id = ?', userId);
  if (old && ['OPEN', 'DECLINED'].includes(old.status) && old.name === b.name && old.lat === b.lat && old.lng === b.lng) return;
  dropRequest(userId);
  insert('area_requests', { user_id: userId, name: b.name, lat: b.lat, lng: b.lng, created_at: at });
}
export const dropRequest = (userId: number) => run('DELETE FROM area_requests WHERE user_id = ?', userId);

/** The unlisted area this person uses as home, if any. Only they and an administrator ever see it. */
export function ownArea(u: Row) {
  if (u.area_id || u.role !== 'CITIZEN') return null;
  return get("SELECT name, lat, lng, status, note FROM area_requests WHERE user_id = ? AND status IN ('OPEN','DECLINED')", u.id) ?? null;
}

const NOTE = {
  ADDED: (a: string) => `Your area was added to the list. ${a} is now your home area.`,
  LINKED: (a: string) => `Your home area is now ${a}, which covers the place you marked.`,
  DECLINED: () => 'Your area was not added to the list. Open settings to read the reason.',
};
export function settle(r: Row, admin: number, to: { status: 'ADDED' | 'LINKED'; area: Row } | { status: 'DECLINED' }, note: string, at = Date.now()) {
  run('UPDATE area_requests SET status = ?, note = ?, decided_by = ?, decided_at = ? WHERE id = ?', to.status, note, admin, at, r.id);
  if (to.status !== 'DECLINED') run('UPDATE users SET area_id = ? WHERE id = ?', to.area.id, r.user_id);
  insert('notifications', { user_id: r.user_id, complaint_id: null, type: `AREA_${to.status}`, body: to.status === 'DECLINED' ? NOTE.DECLINED() : NOTE[to.status](to.area.name), created_at: at });
}
