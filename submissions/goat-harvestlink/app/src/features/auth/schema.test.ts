import { describe, expect, test } from "vitest";
import { validationError } from "@/lib/errors";
import { signInSchema, signUpSchema, updatePasswordSchema } from "./schema";

const valid = {
  role: "buyer",
  fullName: " Sana Tariq ",
  organizationName: "Lyall Foods",
  townCode: "faisalabad",
  phone: "0300 1234567",
  email: "Sana@Example.com",
  password: "long enough",
  locale: "ur",
};

function problems(changes: Record<string, unknown>) {
  const { error } = signUpSchema.safeParse({ ...valid, ...changes });
  return error && validationError(error).fieldErrors;
}

describe("signUpSchema", () => {
  test("cleans the values and drops unknown keys", () => {
    expect(signUpSchema.parse({ ...valid, status: "approved" })).toEqual({
      ...valid,
      fullName: "Sana Tariq",
      phone: "+923001234567",
      email: "sana@example.com",
    });
  });

  test.each([
    [{ role: undefined }, { role: "required" }],
    [{ role: "admin" }, { role: "required" }],
    [{ fullName: "  " }, { fullName: "required" }],
    [{ fullName: "S" }, { fullName: "nameLength" }],
    [{ organizationName: "x".repeat(121) }, { organizationName: "nameLength" }],
    [{ townCode: undefined }, { townCode: "required" }],
    [{ phone: "" }, { phone: "required" }],
    [{ phone: "12345" }, { phone: "phone" }],
    [{ email: "" }, { email: "required" }],
    [{ email: "sana@" }, { email: "email" }],
    [{ password: "" }, { password: "required" }],
    [{ password: "nine char" }, { password: "passwordLength" }],
    [{ password: "پاس".repeat(13) }, { password: "passwordTooLong" }],
    [{ locale: "fr" }, { locale: "invalid" }],
  ])("refuses %j", (changes, expected) => {
    expect(problems(changes)).toEqual(expected);
  });
});

test("signing in does not reveal the password rules", () => {
  expect(signInSchema.safeParse({ email: "a@b.pk", password: "x" }).success).toBe(true);
  expect(signInSchema.safeParse({ email: "a@b.pk", password: "" }).success).toBe(false);
});

test("a new password follows the same rule as sign-up", () => {
  expect(updatePasswordSchema.safeParse({ password: "short" }).success).toBe(false);
});
