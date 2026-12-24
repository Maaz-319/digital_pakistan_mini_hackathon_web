/** Codes with a text under "notifications.items". Each phase adds the ones it can cause. */
export const notificationCodes = [
  "organization.pending",
  "organization.approved",
  "organization.suspended",
  "match.proposed",
  "match.farmer_accepted",
  "match.farmer_declined",
  "match.buyer_accepted",
  "match.buyer_declined",
  "match.countered",
  "match.confirmed",
  "match.cancelled",
  "match.completed",
  "match.delivery_failed",
  "storage.requested",
  "storage.accepted",
  "storage.declined",
  "shipment.assigned",
  "shipment.unassigned",
  "shipment.in_transit",
  "shipment.delivered",
  "shipment.cancelled",
] as const;

export type NotificationCode = (typeof notificationCodes)[number] | "other";

/** A code without a text yet still tells the user that something happened. */
export function toNotificationCode(code: unknown): NotificationCode {
  return notificationCodes.find((candidate) => candidate === code) ?? "other";
}
