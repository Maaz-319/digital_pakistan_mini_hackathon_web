import type { Campus } from "./Campus";
import { people, Data } from "./data";
export type Account = {
  primary_role?: string;
  access: { role: string; status: string }[];
  campus_id: number;
  id: number;
  name: string;
  email: string;
  university: string | null;
  role: string;
  enabled: boolean;
};
export type Snapshot = {
  support_unread: number;
  feed_unread: number;
  services: import("./extensions").Services;
  network: {
    avatar: number | null;
    revision: number | null;
    listed: boolean;
    connected: number;
    incoming: number;
    unread: number;
  } | null;
  campus: Campus;
  staff: { id: number; name: string }[];
  version: number;
  data: Data;
  account: Account;
  people: Record<number, string[]>;
};
export async function call<T = any>(path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch("/api/" + path, {
      method: body === undefined ? "GET" : "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Content-Type": "application/json", "X-Campus": "1" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw Error("Cannot reach CampusOne. Check your connection.");
  }
  if (!response.headers.get("content-type")?.includes("application/json"))
    throw Error(
      "Start the FastAPI server and open the address in your setup guide.",
    );
  const data = await response.json();
  if (!response.ok) {
    if (response.status === 401 && path !== "auth/login" && path !== "me")
      window.dispatchEvent(new Event("signedout"));
    throw Error(
      typeof data.detail === "string"
        ? data.detail
        : "Check the form and try again.",
    );
  }
  return data;
}
export function install(s: Snapshot) {
  people.length = 0;
  for (const [id, value] of Object.entries(s.people))
    people[Number(id)] = value;
  return s;
}
export const read = () => call<Snapshot>("workspace").then(install);
export async function commit(s: Snapshot, next: Data) {
  const old = s.data,
    eq = (a: any, b: any) => JSON.stringify(a) === JSON.stringify(b);
  // Send only a proposed action. The server derives actor, permissions and final values.
  const module =
    (Object.keys(old) as (keyof Data)[]).find(
      (k) => k !== "notes" && !eq(old[k], next[k]),
    ) || "notes";
  const before = old[module],
    after = next[module];
  let index = -1,
    value: any = {};
  if (module === "lessons")
    value = {
      key: Object.keys(next.lessons).find(
        (k) => next.lessons[k] !== old.lessons[k],
      ),
    };
  else if (
    module !== "notes" &&
    Array.isArray(before) &&
    Array.isArray(after)
  ) {
    if (before.length !== after.length)
      value = ["items", "topics", "issues"].includes(module)
        ? after[0]
        : after.at(-1);
    else {
      index = after.findIndex((a, j) => !eq(a, before[j]));
      value = after[index];
    }
  }
  return install(
    await call<Snapshot>("workspace", {
      module,
      index,
      value,
      version: s.version,
    }),
  );
}
