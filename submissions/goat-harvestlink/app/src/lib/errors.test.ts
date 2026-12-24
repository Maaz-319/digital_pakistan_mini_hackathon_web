import { afterEach, describe, expect, test, vi } from "vitest";
import { z } from "zod";
import en from "../../messages/en.json";
import { databaseError, errorCodes, validationError, validationKeys } from "./errors";

afterEach(() => vi.restoreAllMocks());

test("every code and every field problem has a message", () => {
  expect(Object.keys(en.errors).sort()).toEqual([...errorCodes].sort());
  expect(Object.keys(en.validation).sort()).toEqual([...validationKeys].sort());
});

describe("databaseError", () => {
  const checkFailed = (constraint: string) => ({
    code: "23514",
    message: `new row for relation "x" violates check constraint "${constraint}"`,
  });

  test.each([
    [{ code: "P0001", message: "VEHICLE_BUSY" }, "VEHICLE_BUSY"],
    [{ code: "42501", message: "permission denied for table matches" }, "FORBIDDEN"],
    [checkFailed("lot_commitment_within_total"), "QUANTITY_BELOW_COMMITTED"],
    [checkFailed("requirement_commitment_within_total"), "QUANTITY_BELOW_COMMITTED"],
    [checkFailed("facility_capacity_not_exceeded"), "CAPACITY_BELOW_RESERVED"],
    [checkFailed("farmers_phone_check"), "VALIDATION"],
  ])("maps %j to %s", (error, code) => {
    expect(databaseError(error)).toEqual({ ok: false, code });
  });

  test("hides and does not log the text of an unknown error", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const failure = databaseError({ code: "XX000", message: "secret detail" });

    expect(failure.code).toBe("UNEXPECTED");
    expect(log).toHaveBeenCalledOnce();
    expect(log.mock.calls.flat().join()).toContain(String(failure.params?.reference));
    expect(JSON.stringify([failure, log.mock.calls])).not.toContain("secret detail");
  });
});

test("validationError keeps the first problem of each field", () => {
  const schema = z.object({
    name: z.string().min(1, { error: "required" }).min(2, { error: "nameLength" }),
    age: z.number(),
  });
  const { error } = schema.safeParse({ name: "", age: "old" });

  expect(validationError(error!)).toEqual({
    ok: false,
    code: "VALIDATION",
    fieldErrors: { name: "required", age: "invalid" },
  });
});
