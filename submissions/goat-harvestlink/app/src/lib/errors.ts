import type { ZodError } from "zod";

// docs/API_AND_SERVER_ACTIONS.md section 5. Each code has a message in messages/*.json.
export const errorCodes = [
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "VALIDATION",
  "INVALID_CREDENTIALS",
  "EMAIL_NOT_CONFIRMED",
  "SIGN_UP_FAILED",
  "WEAK_PASSWORD",
  "RATE_LIMITED",
  "NOT_FOUND",
  "FARM_NOT_FOUND",
  "ORG_NOT_APPROVED",
  "INSUFFICIENT_QUANTITY",
  "QUANTITY_BELOW_COMMITTED",
  "BELOW_MINIMUM_LOT",
  "CROP_MISMATCH",
  "GRADE_TOO_LOW",
  "LOT_NOT_AVAILABLE",
  "LOT_LOCKED",
  "REQUIREMENT_NOT_OPEN",
  "REQUIREMENT_EXPIRED",
  "REQUIREMENT_LOCKED",
  "MATCH_ALREADY_OPEN",
  "MATCH_CHANGED",
  "MATCH_NOT_OPEN",
  "MATCH_NOT_CONFIRMED",
  "DECISION_REQUIRED",
  "COSTS_REQUIRED",
  "NOTHING_DELIVERED",
  "DELIVERED_MORE_THAN_AGREED",
  "REASON_REQUIRED",
  "DELIVERY_NOT_FAILED",
  "FACILITY_NOT_AVAILABLE",
  "CROP_NOT_SUPPORTED",
  "INSUFFICIENT_CAPACITY",
  "CAPACITY_BELOW_RESERVED",
  "ALLOCATION_NOT_OPEN",
  "VEHICLE_NOT_AVAILABLE",
  "VEHICLE_CAPACITY_EXCEEDED",
  "VEHICLE_BUSY",
  "VEHICLE_HAS_ACTIVE_SHIPMENT",
  "INVALID_TRANSITION",
  "INVALID_LEG",
  "INVALID_DELIVERED_QUANTITY",
  "PICKUP_IN_PAST",
  "ALREADY_RATED",
  "SHIPMENT_IN_PROGRESS",
  "INVALID_ROLE",
  "HAS_ACTIVE_HARVEST",
  "NO_CONNECTION",
  "UNEXPECTED",
] as const;

export type ErrorCode = (typeof errorCodes)[number];

export const validationKeys = [
  "required",
  "chooseAnswer",
  "invalid",
  "email",
  "phone",
  "nameLength",
  "passwordLength",
  "passwordTooLong",
  "number",
  "wholeNumber",
  "percent",
  "positive",
  "notNegative",
  "atLeastOne",
  "latitude",
  "longitude",
  "latinName",
  "duplicate",
  "tooLong",
  "date",
  "dayPast",
  "deadlineBeforeStart",
  "minLotTooLarge",
  "externalTooLarge",
  "chooseCrops",
  "dayAfterStart",
  "registration",
  "registrationTaken",
  "chooseRating",
  "moreThanLoaded",
] as const;

/** A key under "validation" in messages/*.json. */
export type ValidationKey = (typeof validationKeys)[number];

export type Failure = {
  ok: false;
  code: ErrorCode;
  fieldErrors?: Record<string, ValidationKey>;
  params?: Record<string, string | number>;
};

export type ActionResult<T = void> = { ok: true; data: T } | Failure;

export function fail(code: ErrorCode): Failure {
  return { ok: false, code };
}

function isErrorCode(value: string): value is ErrorCode {
  return errorCodes.some((code) => code === value);
}

/** Keeps the first problem of each field. */
export function validationError(error: ZodError): Failure {
  const fieldErrors: Record<string, ValidationKey> = {};
  for (const { path, message } of error.issues) {
    const field = String(path[0] ?? "form");
    fieldErrors[field] ??= validationKeys.find((key) => key === message) ?? "invalid";
  }
  return { ok: false, code: "VALIDATION", fieldErrors };
}

/** Logs an identifier and a technical code, never the message, which can hold user data. */
export function unexpectedError(source: string, technicalCode?: string): Failure {
  const reference = crypto.randomUUID().slice(0, 8);
  console.error(`[${reference}] ${source}: ${technicalCode ?? "unknown"}`);
  return { ok: false, code: "UNEXPECTED", params: { reference } };
}

const constraintCodes: Record<string, ErrorCode> = {
  lot_commitment_within_total: "QUANTITY_BELOW_COMMITTED",
  requirement_commitment_within_total: "QUANTITY_BELOW_COMMITTED",
  facility_capacity_not_exceeded: "CAPACITY_BELOW_RESERVED",
};

/** Turns a PostgREST error into a code. The database text never reaches the user. */
export function databaseError(error: { code?: string; message: string }): Failure {
  switch (error.code) {
    case "P0001":
      if (isErrorCode(error.message)) return fail(error.message);
      break;
    case "42501":
      return fail("FORBIDDEN");
    case "23514": {
      const constraint = /constraint "(\w+)"/.exec(error.message)?.[1] ?? "";
      return fail(constraintCodes[constraint] ?? "VALIDATION");
    }
  }
  return unexpectedError("database", error.code);
}
