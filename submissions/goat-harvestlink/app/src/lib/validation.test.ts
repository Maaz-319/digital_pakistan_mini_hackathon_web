import { expect, test } from "vitest";
import { validationError } from "./errors";
import { checkboxSchema, numberSchema, optionalPhoneSchema } from "./validation";
import { z } from "zod";

const percent = numberSchema({ min: 0, max: 100, problem: "percent" });

function problem(schema: z.ZodType, field: unknown) {
  const { error } = z.object({ field: schema }).safeParse({ field });
  return error && validationError(error).fieldErrors?.field;
}

test.each([
  ["2.5", 2.5],
  [" 0 ", 0],
  ["100", 100],
])("reads %j as %d", (input, expected) => {
  expect(percent.parse(input)).toBe(expected);
});

test.each([
  ["", "required"],
  [undefined, "required"],
  ["abc", "number"],
  ["1e3", "number"],
  ["1,5", "number"],
  ["Infinity", "number"],
  ["-0.1", "percent"],
  ["100.01", "percent"],
])("explains what is wrong with %j", (input, key) => {
  expect(problem(percent, input)).toBe(key);
});

test("an optional phone number may be empty but not wrong", () => {
  expect(optionalPhoneSchema.parse("")).toBeNull();
  expect(optionalPhoneSchema.parse("0300 1234567")).toBe("+923001234567");
  expect(problem(optionalPhoneSchema, "123")).toBe("phone");
});

test("a box that is not checked is missing from the form", () => {
  expect(checkboxSchema.parse("on")).toBe(true);
  expect(checkboxSchema.parse(undefined)).toBe(false);
});
