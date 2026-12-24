import { getSupabaseClient } from "../lib/supabaseClient.js";
import { throwIfSupabaseError } from "./supabaseServiceHelpers.js";

const DASHBOARD_LIST_LIMIT = 50;

async function runListQuery(query, operation) {
  const { data, count, error } = await query;
  throwIfSupabaseError(error, operation);

  if (!Array.isArray(data) || typeof count !== "number") {
    throw new Error(`${operation}: Supabase returned incomplete dashboard data.`);
  }

  return { data, count };
}

export async function loadAdminDashboard(supabase = getSupabaseClient()) {
  const [profilesResult, donationsResult, requestsResult, eventsResult, auditResult] =
    await Promise.all([
      runListQuery(
        supabase
          .from("profiles")
          .select("id, full_name, city, created_at", { count: "exact" })
          .order("created_at", { ascending: false })
          .limit(DASHBOARD_LIST_LIMIT),
        "Could not load admin user list",
      ),
      runListQuery(
        supabase
          .from("donations")
          .select(
            "id, donor_id, title, category, quantity, fulfilled_quantity, unit, status, is_published, pickup_area, created_at, pickup_deadline",
            { count: "exact" },
          )
          .order("created_at", { ascending: false })
          .limit(DASHBOARD_LIST_LIMIT),
        "Could not load admin donation list",
      ),
      runListQuery(
        supabase
          .from("donation_requests")
          .select(
            "id, donation_id, receiver_id, requested_quantity, status, created_at, donation:donations(title)",
            { count: "exact" },
          )
          .order("created_at", { ascending: false })
          .limit(DASHBOARD_LIST_LIMIT),
        "Could not load admin request list",
      ),
      runListQuery(
        supabase
          .from("donation_events")
          .select("id, actor_id, donation_id, event_type, created_at", {
            count: "exact",
          })
          .order("created_at", { ascending: false })
          .limit(DASHBOARD_LIST_LIMIT),
        "Could not load donation activity",
      ),
      runListQuery(
        supabase
          .from("admin_audit_log")
          .select(
            "id, actor_id, action, target_type, target_id, created_at",
            { count: "exact" },
          )
          .order("created_at", { ascending: false })
          .limit(DASHBOARD_LIST_LIMIT),
        "Could not load moderation audit activity",
      ),
    ]);

  let roles = [];
  if (profilesResult.data.length > 0) {
    const { data, error } = await supabase
      .from("user_roles")
      .select("user_id, role")
      .in(
        "user_id",
        profilesResult.data.map(({ id }) => id),
      );
    throwIfSupabaseError(error, "Could not load admin user roles");

    if (!Array.isArray(data)) {
      throw new Error("Could not load admin user roles: Supabase returned invalid data.");
    }
    roles = data;
  }

  const rolesByUserId = new Map();
  for (const { user_id: userId, role } of roles) {
    const userRoles = rolesByUserId.get(userId) ?? [];
    userRoles.push(role);
    rolesByUserId.set(userId, userRoles);
  }

  const users = profilesResult.data.map((profile) => ({
    ...profile,
    roles: rolesByUserId.get(profile.id) ?? [],
  }));
  const pendingRequestsResult = await supabase
    .from("donation_requests")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  throwIfSupabaseError(
    pendingRequestsResult.error,
    "Could not load pending request count",
  );

  if (typeof pendingRequestsResult.count !== "number") {
    throw new Error(
      "Could not load pending request count: Supabase returned incomplete dashboard data.",
    );
  }

  return {
    users,
    donations: donationsResult.data,
    requests: requestsResult.data,
    activity: [
      ...eventsResult.data.map((event) => ({
        ...event,
        source: "donation",
        description: event.event_type.replaceAll("_", " "),
      })),
      ...auditResult.data.map((event) => ({
        ...event,
        source: "moderation",
        description: event.action,
      })),
    ].sort(
      (first, second) =>
        new Date(second.created_at).getTime() -
        new Date(first.created_at).getTime(),
    ),
    counts: {
      users: profilesResult.count,
      donations: donationsResult.count,
      requests: requestsResult.count,
      pendingRequests: pendingRequestsResult.count,
      activity: eventsResult.count + auditResult.count,
    },
  };
}
