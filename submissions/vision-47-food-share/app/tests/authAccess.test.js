import assert from "node:assert/strict";
import test from "node:test";
import {
  getDashboardPath,
  hasRoleAccess,
} from "../src/utils/authAccess.js";

test("route access requires a matching role from the role table", () => {
  assert.equal(hasRoleAccess(["donor"], ["donor"]), true);
  assert.equal(hasRoleAccess(["receiver"], ["donor"]), false);
  assert.equal(hasRoleAccess([], ["admin"]), false);
});

test("dashboard redirects follow assigned role and deny unassigned accounts", () => {
  assert.equal(getDashboardPath(["donor"]), "/donor/dashboard");
  assert.equal(getDashboardPath(["receiver"]), "/receiver/dashboard");
  assert.equal(getDashboardPath(["admin"]), "/admin/dashboard");
  assert.equal(getDashboardPath([]), "/unauthorized");
});
