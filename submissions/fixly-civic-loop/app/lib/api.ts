export type Res<T> = { ok: boolean; status: number; data: T; error?: string };
export async function api<T = Record<string, unknown>>(path: string, body?: unknown, method?: string): Promise<Res<T>> {
  const isForm = body instanceof FormData;
  const r = await fetch(path, { method: method ?? (body === undefined ? "GET" : "POST"), headers: body === undefined || isForm ? undefined : { "Content-Type": "application/json" }, body: body === undefined ? undefined : isForm ? body : JSON.stringify(body) }).catch(() => null);
  if (!r) return { ok: false, status: 0, data: {} as T, error: "You look offline. Your draft is saved. Try again when you are back." };
  const data = (await r.json().catch(() => ({}))) as T & { error?: string };
  return { ok: r.ok, status: r.status, data, error: r.ok ? undefined : (data as { error?: string }).error ?? "Something went wrong." };
}
export type Me = { id: number; email: string; name: string; role: "citizen" | "department" | "admin"; departmentId: number | null; isGeneral: boolean; branchId: number | null; isHead: boolean; verified: boolean } | null;
export const ago = (iso: string) => { const m = Math.max(0, (Date.now() - Date.parse(iso)) / 60000); return m < 60 ? `${Math.floor(m)} min` : m < 1440 ? `${Math.floor(m / 60)} h` : `${Math.floor(m / 1440)} d`; };
