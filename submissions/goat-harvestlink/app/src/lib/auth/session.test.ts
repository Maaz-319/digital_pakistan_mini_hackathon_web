import { AuthRetryableFetchError } from "@supabase/supabase-js";
import { beforeEach, expect, test, vi } from "vitest";
import { requireRole, requireUser } from "./session";

const { getClaims, maybeSingle } = vi.hoisted(() => ({
  getClaims: vi.fn(),
  maybeSingle: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getClaims },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle }) }) }),
  }),
}));

function signInAs(role: string, status: string): void {
  // Users can edit user_metadata, so a role found there must be ignored.
  const claims = { sub: "user-1", user_metadata: { role: "admin" } };
  getClaims.mockResolvedValue({ data: { claims } });
  maybeSingle.mockResolvedValue({
    data: {
      id: "user-1",
      full_name: "Test",
      role,
      preferred_locale: "ur",
      organization: { id: "org-1", name: "Test", status },
    },
    error: null,
  });
}

beforeEach(() => getClaims.mockResolvedValue({ data: null }));

test("a signed-out visitor is not allowed", async () => {
  expect(await requireUser()).toEqual({ ok: false, code: "UNAUTHENTICATED" });
  expect(await requireRole("agent")).toEqual({ ok: false, code: "UNAUTHENTICATED" });
});

test("the role comes from the profile, not from the token", async () => {
  signInAs("agent", "approved");
  expect(await requireRole("agent", "buyer")).toMatchObject({
    ok: true,
    session: { userId: "user-1", role: "agent", organization: { id: "org-1" } },
  });
  expect(await requireRole("admin")).toEqual({ ok: false, code: "FORBIDDEN" });
});

test.each(["pending", "suspended"])("a %s organization cannot act", async (status) => {
  signInAs("agent", status);
  expect(await requireRole("agent")).toEqual({ ok: false, code: "FORBIDDEN" });
  expect(await requireUser()).toMatchObject({ ok: true });
});

test("no answer from Supabase is not treated as signed out", async () => {
  const error = new AuthRetryableFetchError("fetch failed", 0);
  getClaims.mockResolvedValue({ data: null, error });
  await expect(requireUser()).rejects.toBe(error);
});

test("a failed profile request is not treated as signed out", async () => {
  signInAs("agent", "approved");
  maybeSingle.mockResolvedValue({ data: null, error: { code: "57014" } });
  await expect(requireUser()).rejects.toThrow("57014");
});
