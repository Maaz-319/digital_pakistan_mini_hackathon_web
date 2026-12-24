import assert from "node:assert/strict";
import test from "node:test";
import {
  getPickupUrgency,
  isDonationEligibleAt,
  PICKUP_URGENCY_WINDOW_MS,
  sortDonationsByUrgency,
} from "../src/utils/donationPriority.js";

const now = Date.parse("2026-12-24T00:00:00.000Z");

test("pickup urgency counts down and highlights the approaching window", () => {
  const urgent = getPickupUrgency(
    new Date(now + 45 * 60 * 1000).toISOString(),
    now,
  );
  const notUrgent = getPickupUrgency(
    new Date(now + PICKUP_URGENCY_WINDOW_MS + 60_000).toISOString(),
    now,
  );

  assert.equal(urgent.label, "45m");
  assert.equal(urgent.approaching, true);
  assert.equal(notUrgent.approaching, false);
  assert.equal(getPickupUrgency(new Date(now - 1).toISOString(), now).expired, true);
});

test("eligible donations are sorted by earliest pickup deadline", () => {
  const donations = [
    { id: "later", pickup_deadline: new Date(now + 4 * 60 * 60 * 1000) },
    { id: "sooner", pickup_deadline: new Date(now + 30 * 60 * 1000) },
  ];

  assert.deepEqual(
    sortDonationsByUrgency(donations).map(({ id }) => id),
    ["sooner", "later"],
  );
});

test("expired, past-expiry, and depleted donations are not eligible", () => {
  const base = {
    pickup_deadline: new Date(now + 60 * 60 * 1000).toISOString(),
    expires_at: new Date(now + 2 * 60 * 60 * 1000).toISOString(),
    available_quantity: 1,
  };

  assert.equal(isDonationEligibleAt(base, now), true);
  assert.equal(
    isDonationEligibleAt({
      ...base,
      pickup_deadline: new Date(now).toISOString(),
    }, now),
    false,
  );
  assert.equal(
    isDonationEligibleAt({
      ...base,
      expires_at: new Date(now).toISOString(),
    }, now),
    false,
  );
  assert.equal(
    isDonationEligibleAt({ ...base, available_quantity: 0 }, now),
    false,
  );
});
