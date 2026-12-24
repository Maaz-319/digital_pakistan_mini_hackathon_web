import assert from "node:assert/strict";
import test from "node:test";
import { throwIfSupabaseError } from "../src/services/supabaseServiceHelpers.js";

test("preserves Supabase PostgREST error messages and codes", () => {
  assert.throws(
    () =>
      throwIfSupabaseError(
        {
          code: "42501",
          message: "new row violates row-level security policy",
        },
        "Could not save private pickup details",
      ),
    /Could not save private pickup details: new row violates row-level security policy \(42501\)/,
  );
});
