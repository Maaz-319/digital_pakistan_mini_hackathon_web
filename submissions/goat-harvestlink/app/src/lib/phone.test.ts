import { expect, test } from "vitest";
import { normalizePhone } from "./phone";

test.each([
  ["0300 1234567", "+923001234567"],
  ["0300-1234567", "+923001234567"],
  ["+92 300 1234567", "+923001234567"],
  ["923001234567", "+923001234567"],
  ["0092 300 1234567", "+923001234567"],
  ["(042) 35761234", "+924235761234"],
  ["+44 20 7946 0958", "+442079460958"],
])("stores %s as %s", (input, expected) => {
  expect(normalizePhone(input)).toBe(expected);
});

test("leaves something that is not a phone number for the schema to refuse", () => {
  expect(normalizePhone("call me")).toBe("callme");
});
