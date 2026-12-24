import { describe, expect, test } from "vitest";
import { isSignedInPath, splitLocale, toLocalPath } from "./paths";

const site = "https://harvestlink.example";

describe("toLocalPath", () => {
  test.each([
    ["/harvests/1?tab=matches", "/harvests/1?tab=matches"],
    [`${site}/ur/dashboard`, "/ur/dashboard"],
  ])("accepts %s", (value, expected) => {
    expect(toLocalPath(value, site)).toBe(expected);
  });

  test.each([
    "https://evil.example",
    "https://harvestlink.example.evil.example/",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    `${site}//evil.example`,
    "/.//evil.example",
    "javascript:alert(1)",
    "dashboard",
    "",
    null,
    undefined,
  ])("refuses %j", (value) => {
    expect(toLocalPath(value, site)).toBeNull();
  });
});

test.each([
  ["/ur/harvests/1", "ur", "/harvests/1"],
  ["/ur-Latn", "ur-Latn", "/"],
  ["/harvests", null, "/harvests"],
])("splits %s", (pathname, locale, path) => {
  expect(splitLocale(pathname)).toEqual({ locale, path });
});

test("knows which pages need a session", () => {
  expect(["/dashboard", "/admin/organizations"].every(isSignedInPath)).toBe(true);
  expect(["/", "/sign-in", "/nope", "/dashboards"].some(isSignedInPath)).toBe(false);
});
