// Every private.audit() call in supabase/migrations. Texts are under "admin.audit".
export const auditActions = [
  "organization.pending",
  "organization.approved",
  "organization.suspended",
  "lot.created",
  "lot.updated",
  "match.farmer_accepted",
  "match.farmer_declined",
  "match.confirmed",
  "match.cancelled",
  "match.completed",
  "match.delivery_failed",
  "storage.accepted",
  "storage.declined",
  "storage.released",
] as const;

export const auditEntities = [
  "organization",
  "harvest_lot",
  "match",
  "storage_allocation",
] as const;
