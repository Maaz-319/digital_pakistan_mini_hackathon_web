import type en from "../../../messages/en.json";

type StatusMessages = (typeof en)["status"];

export type StatusDomain = keyof StatusMessages;

/** For example "shipment.in_transit". Matches the database enums and status.* messages. */
export type StatusKey = {
  [Domain in StatusDomain]: `${Domain}.${keyof StatusMessages[Domain] & string}`;
}[StatusDomain];

export type StatusTone = "waiting" | "active" | "good" | "problem" | "quiet";

// docs/UI_UX_DESIGN_SYSTEM.md section 2, "Status colours".
export const statusTones: Record<StatusKey, StatusTone> = {
  "organization.pending": "waiting",
  "organization.approved": "good",
  "organization.suspended": "problem",
  "reference.active": "good",
  "reference.inactive": "quiet",
  "lot.draft": "quiet",
  "lot.available": "good",
  "lot.sold": "quiet",
  "lot.withdrawn": "quiet",
  "requirement.open": "active",
  "requirement.paused": "quiet",
  "requirement.closed": "quiet",
  "requirement.expired": "quiet",
  "facility.active": "good",
  "facility.inactive": "quiet",
  "match.proposed": "waiting",
  "match.confirmed": "good",
  "match.completed": "good",
  "match.declined": "problem",
  "match.cancelled": "problem",
  "match.delivery_failed": "problem",
  "decision.pending": "waiting",
  "decision.accepted": "good",
  "decision.declined": "problem",
  "allocation.requested": "waiting",
  "allocation.approved": "good",
  "allocation.declined": "problem",
  "allocation.released": "quiet",
  "allocation.cancelled": "problem",
  "vehicle.available": "good",
  "vehicle.unavailable": "quiet",
  "shipment.pending": "waiting",
  "shipment.assigned": "active",
  "shipment.in_transit": "active",
  "shipment.delivered": "good",
  "shipment.cancelled": "problem",
};
