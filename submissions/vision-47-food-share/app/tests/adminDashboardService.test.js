import assert from "node:assert/strict";
import test from "node:test";
import { loadAdminDashboard } from "../src/services/adminDashboardService.js";

function createSupabaseMock(responses) {
  const calls = [];
  return {
    calls,
    from(table) {
      const filters = {};
      const query = {
        select(fields, options) {
          calls.push({ table, type: "select", fields, options });
          return this;
        },
        order(field, options) {
          calls.push({ table, type: "order", field, options });
          return this;
        },
        limit(value) {
          calls.push({ table, type: "limit", value });
          return this;
        },
        eq(field, value) {
          filters[field] = value;
          return this;
        },
        in(field, value) {
          calls.push({ table, type: "in", field, value });
          return this;
        },
        then(resolve, reject) {
          const response =
            table === "donation_requests" && filters.status === "pending"
              ? responses.pendingRequests
              : responses[table];
          return Promise.resolve(response).then(resolve, reject);
        },
      };
      return query;
    },
  };
}

test("loads admin dashboard records, role labels, and exact totals", async () => {
  const userId = "user-123";
  const supabase = createSupabaseMock({
    profiles: {
      data: [{ id: userId, full_name: "Amina", city: "Lahore", created_at: "2026-01-01" }],
      count: 8,
      error: null,
    },
    user_roles: {
      data: [{ user_id: userId, role: "admin" }],
      error: null,
    },
    donations: { data: [{ id: "donation-1", title: "Meals" }], count: 12, error: null },
    donation_requests: {
      data: [{ id: "request-1", status: "pending" }],
      count: 15,
      error: null,
    },
    pendingRequests: { data: null, count: 4, error: null },
    donation_events: {
      data: [{ id: "event-1", event_type: "request_submitted", created_at: "2026-02-01" }],
      count: 20,
      error: null,
    },
    admin_audit_log: { data: [], count: 2, error: null },
  });

  const dashboard = await loadAdminDashboard(supabase);

  assert.deepEqual(dashboard.users[0].roles, ["admin"]);
  assert.equal(dashboard.counts.users, 8);
  assert.equal(dashboard.counts.donations, 12);
  assert.equal(dashboard.counts.requests, 15);
  assert.equal(dashboard.counts.pendingRequests, 4);
  assert.equal(dashboard.counts.activity, 22);
  assert.equal(dashboard.activity[0].description, "request submitted");
  assert.ok(
    supabase.calls.some(
      ({ table, type, options }) =>
        table === "profiles" && type === "select" && options.count === "exact",
    ),
  );
});

test("surfaces access failures instead of returning partial admin data", async () => {
  const supabase = createSupabaseMock({
    profiles: { data: null, count: null, error: { message: "permission denied" } },
    donations: { data: [], count: 0, error: null },
    donation_requests: { data: [], count: 0, error: null },
    pendingRequests: { data: null, count: 0, error: null },
    donation_events: { data: [], count: 0, error: null },
    admin_audit_log: { data: [], count: 0, error: null },
  });

  await assert.rejects(
    loadAdminDashboard(supabase),
    /Could not load admin user list: permission denied/,
  );
});
