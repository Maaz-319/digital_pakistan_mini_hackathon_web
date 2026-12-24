import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { isSignedInPath } from "@/lib/auth/paths";
import { hasPage, navigationByRole } from "./navigation";

const items = Object.values(navigationByRole).flat();

test("an item is planned exactly while its page does not exist", () => {
  for (const [role, roleItems] of Object.entries(navigationByRole)) {
    for (const { href, planned = false } of roleItems) {
      const exists = existsSync(`src/app/[locale]/(app)${href}/page.tsx`);
      expect(exists, `${role} ${href}`).toBe(!planned);
    }
  }
});

test("every signed-in page needs a session", () => {
  expect(items.every(({ href }) => isSignedInPath(href))).toBe(true);
});

test("records are linked only when their page exists", () => {
  expect(hasPage("/dashboard")).toBe(true);
  expect(hasPage("/admin/organizations")).toBe(true);
  expect(hasPage("/dashboards")).toBe(false);
  expect(hasPage("/unknown/1")).toBe(false);
});
