import assert from "node:assert/strict";
import test from "node:test";
import { updateDonation } from "../src/services/donationService.js";
import {
  createDonationImageUrl,
  uploadDonationImage,
} from "../src/services/donationImageService.js";
import { createDonationRequest } from "../src/services/donationRequestService.js";
import { savePrivatePickupDetails } from "../src/services/donationPrivateDetailsService.js";
import { validateDonationInput } from "../src/utils/donationValidation.js";
import {
  isDonationImagePath,
  validateDonationImage,
} from "../src/utils/storageValidation.js";

const validDonation = {
  title: "Fresh vegetable meals",
  category: "prepared_meals",
  quantity: 12,
  unit: "portions",
  preparedAt: "2099-12-23T09:00:00.000Z",
  expiresAt: "2099-12-23T20:00:00.000Z",
  pickupDeadline: "2099-12-23T18:00:00.000Z",
  pickupArea: "Gulberg, Lahore",
  allergens: ["peanuts"],
  latitude: 31.52,
  longitude: 74.36,
};

test("accepts valid donation data and optional paired coordinates", () => {
  assert.deepEqual(validateDonationInput(validDonation), {});
});

test("rejects invalid quantities, date order, and incomplete coordinates", () => {
  const errors = validateDonationInput({
    ...validDonation,
    quantity: 0,
    pickupDeadline: "2099-12-23T21:00:00.000Z",
    longitude: null,
  });

  assert.ok(errors.quantity);
  assert.ok(errors.pickupDeadline);
  assert.ok(errors.location);
  assert.ok(validateDonationInput({ ...validDonation, quantity: true }).quantity);
});

test("rejects non-object donation data without throwing", () => {
  assert.ok(validateDonationInput(null).donation);
});

test("rejects direct status changes through the donation service", async () => {
  await assert.rejects(
    updateDonation("550e8400-e29b-41d4-a716-446655440000", {
      status: "completed",
    }),
    /cannot be updated directly/,
  );
});

test("rejects invalid request and private pickup data before any Supabase call", async () => {
  await assert.rejects(
    createDonationRequest({
      donationId: "invalid",
      requestedQuantity: 1,
    }),
    /valid donation ID/,
  );
  await assert.rejects(
    createDonationRequest({
      donationId: "550e8400-e29b-41d4-a716-446655440000",
      requestedQuantity: true,
    }),
    /greater than zero/,
  );
  await assert.rejects(
    savePrivatePickupDetails("invalid", { pickupAddress: "123 Main Street" }),
    /valid donation ID/,
  );
});

test("rejects malformed or invalid image uploads before contacting Supabase", async () => {
  await assert.rejects(uploadDonationImage({}, "invalid"), /valid donation ID/);
  await assert.rejects(
    uploadDonationImage(
      { type: "image/gif", size: 1024 },
      "550e8400-e29b-41d4-a716-446655440000",
    ),
    /JPEG, PNG, or WebP/,
  );
  await assert.rejects(createDonationImageUrl("../private"), /path is invalid/);
});

test("accepts supported small images and rejects unsupported or oversized files", () => {
  assert.deepEqual(
    validateDonationImage({ type: "image/webp", size: 1024 }),
    {},
  );
  assert.ok(validateDonationImage({ type: "image/gif", size: 1024 }).file);
  assert.ok(
    validateDonationImage({ type: "image/png", size: 6 * 1024 * 1024 }).file,
  );
});

test("accepts only image paths with the expected UUID hierarchy", () => {
  assert.equal(
    isDonationImagePath(
      "550e8400-e29b-41d4-a716-446655440000/550e8400-e29b-41d4-a716-446655440001/550e8400-e29b-41d4-a716-446655440002.webp",
    ),
    true,
  );
  assert.equal(
    isDonationImagePath(
      "550e8400-e29b-41d4-a716-446655440000/not-a-uuid/image.webp",
    ),
    false,
  );
});
