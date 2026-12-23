/**
 * Holds reports that could not be sent because the connection dropped, then sends them later.
 * Each one carries a unique key, so a retry can never create the same complaint twice.
 */
import { ApiError, api } from './api.ts';

export interface QueuedReport { key: string; userId: number; fields: Record<string, string>; photos: File[]; savedAt: number }

const open = () =>
  new Promise<IDBDatabase>((ok, fail) => {
    const r = indexedDB.open('hamara-shehr', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('outbox', { keyPath: 'key' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });
async function store<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((ok, fail) => {
      const t = db.transaction('outbox', mode);
      const r = fn(t.objectStore('outbox'));
      t.oncomplete = () => ok(r.result);
      t.onerror = () => fail(t.error);
    });
  } finally {
    db.close();
  }
}
export const queueReport = (r: QueuedReport) => store('readwrite', (s) => s.put(r));
export const queued = async (userId: number) => ((await store('readonly', (s) => s.getAll())) as QueuedReport[]).filter((r) => r.userId === userId);

export function toForm(fields: Record<string, string>, photos: File[]) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  for (const p of photos) f.append('photos', p, 'photo.jpg');
  return f;
}

let busy = false;
/** Sends everything waiting for this user. Returns the new tracking IDs and any the server refused. */
export async function flush(userId: number): Promise<{ sent: string[]; refused: string[] }> {
  const out = { sent: [] as string[], refused: [] as string[] };
  if (busy) return out;
  busy = true;
  try {
    for (const r of await queued(userId)) {
      try {
        const res = await api<{ ref: string }>('/complaints', { method: 'POST', body: toForm(r.fields, r.photos) });
        out.sent.push(res.ref);
      } catch (e) {
        const err = e as ApiError;
        // Still offline, signed out or rate limited: keep it and try again later.
        if (err.offline || err.status === 401 || err.status === 429 || err.status >= 500) break;
        out.refused.push(err.message);
      }
      await store('readwrite', (s) => s.delete(r.key));
    }
  } finally {
    busy = false;
  }
  return out;
}
