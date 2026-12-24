import assert from "node:assert/strict";
import test from "node:test";
import {
  cancelDonation,
  createDonorDonation,
  editDonorDonation,
  listAvailableDonations,
  updateDonation,
} from "../src/services/donationService.js";
import {
  createDonationImageUrl,
  uploadDonationImage,
} from "../src/services/donationImageService.js";
import {
  acceptDonationRequest,
  cancelDonationRequest,
  confirmDonationPickup,
  createDonationRequest,
  markDonationRequestReady,
  rejectDonationRequest,
} from "../src/services/donationRequestService.js";
import { savePrivatePickupDetails } from "../src/services/donationPrivateDetailsService.js";
import {
  validateDonationInput,
  validatePrivatePickupDetails,
} from "../src/utils/donationValidation.js";
import {
  isDonationImagePath,
  validateDonationImage,
} from "../src/utils/storageValidation.js";

const validDonation = {
  title: "Fresh vegetable meals",
  category: "prepared_meals",
  quantity: 12,
  unit: "portions",
  preparedAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
  expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  pickupDeadline: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
  pickupArea: "Gulberg, Lahore",
  allergens: ["peanuts"],
  storageConditions: "Refrigerated promptly after preparation.",
  allergensDeclared: true,
  foodSafetyConfirmed: true,
  latitude: 31.52,
  longitude: 74.36,
  privatePickup: {
    pickupAddress: "123 Main Street, Gulberg, Lahore",
    pickupInstructions: "Call on arrival.",
    latitude: 31.52,
    longitude: 74.36,
  },
};

test("available listings expose approximate coordinates but exclude donor and private pickup data", async () => {
  const calls = [];
  const donationRow = {
    id: "550e8400-e29b-41d4-a716-446655440000",
    quantity: "10.00",
    fulfilled_quantity: "9.00",
  };
  const query = {
    select(fields) {
      calls.push(["select", fields]);
      return this;
    },
    eq(field, value) {
      calls.push(["eq", field, value]);
      return this;
    },
    gt(field) {
      calls.push(["gt", field]);
      return this;
    },
    order(field, options) {
      calls.push(["order", field, options]);
      return this;
    },
    limit: async (value) => {
      calls.push(["limit", value]);
      return { data: [donationRow], error: null };
    },
  };
  const supabase = { from: () => query };

  const [availableDonation] = await listAvailableDonations({}, supabase);
  assert.equal(availableDonation.available_quantity, 1);
  assert.ok(calls.some(([type, field, value]) => type === "eq" && field === "status" && value === "available"));
  assert.ok(calls.some(([type, field, value]) => type === "eq" && field === "is_published" && value === true));
  assert.ok(calls.some(([type, field]) => type === "gt" && field === "pickup_deadline"));
  assert.ok(calls.some(([type, field]) => type === "gt" && field === "expires_at"));
  const selectedFields = calls.find(([type]) => type === "select")[1];
  assert.doesNotMatch(selectedFields, /donor_id|private|pickup_instructions|pickup_address/);
  assert.doesNotMatch(selectedFields, /pickup_latitude|pickup_longitude/);
  assert.match(selectedFields, /latitude/);
  assert.match(selectedFields, /longitude/);
  assert.match(selectedFields, /fulfilled_quantity/);
});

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

test("requires food-safety and allergen disclosures and safe date windows", () => {
  const errors = validateDonationInput({
    ...validDonation,
    allergensDeclared: false,
    foodSafetyConfirmed: false,
    storageConditions: " ",
    preparedAt: "2099-12-24T09:00:00.000Z",
  });

  assert.ok(errors.allergensDeclared);
  assert.ok(errors.foodSafetyConfirmed);
  assert.ok(errors.storageConditions);
  assert.ok(errors.preparedAt);
  assert.ok(
    validateDonationInput({
      ...validDonation,
      expiresAt: new Date(Date.now() - 1000).toISOString(),
    }).expiresAt,
  );
});

test("validates exact pickup details separately from public listing data", () => {
  assert.deepEqual(
    validatePrivatePickupDetails(validDonation.privatePickup),
    {},
  );
  assert.ok(
    validatePrivatePickupDetails({
      pickupAddress: "A",
      pickupInstructions: "x".repeat(1001),
      latitude: 31.52,
      longitude: 74.36,
    }).pickupAddress,
  );
  assert.ok(
    validatePrivatePickupDetails({
      pickupAddress: "Gulberg, Lahore",
      pickupInstructions: "",
      latitude: "",
      longitude: "",
    }).location,
  );
});

test("rejects direct status changes through the donation service", async () => {
  await assert.rejects(
    updateDonation("550e8400-e29b-41d4-a716-446655440000", {
      status: "completed",
    }),
    /cannot be updated directly/,
  );
});

test("rejects incomplete donor listing before making Supabase calls", async () => {
  let called = false;
  const supabase = {
    auth: {
      getUser: async () => {
        called = true;
        return { data: { user: null }, error: null };
      },
    },
  };
  await assert.rejects(
    createDonorDonation(
      { ...validDonation, foodSafetyConfirmed: false },
      { type: "image/png", size: 1024 },
      supabase,
    ),
    /Confirm that the food has been handled and stored safely/,
  );
  assert.equal(called, false);
});

test("creates a donation as a private draft before publishing it", async () => {
  const calls = [];
  const donationId = "550e8400-e29b-41d4-a716-446655440000";
  const userId = "550e8400-e29b-41d4-a716-446655440001";
  let row;
  let privateRow;
  const supabase = {
    auth: {
      getUser: async () => ({ data: { user: { id: userId } }, error: null }),
    },
    from(table) {
      if (table === "donations") {
        return {
          insert(payload) {
            calls.push("insert-draft");
            row = { id: donationId, ...payload };
            return {
              select() {
                return { single: async () => ({ data: row, error: null }) };
              },
            };
          },
          update(payload) {
            calls.push("update-draft");
            row = { ...row, ...payload };
            return {
              eq() {
                return {
                  select() {
                    return { single: async () => ({ data: row, error: null }) };
                  },
                };
              },
            };
          },
        };
      }
      return {
        upsert(payload) {
          calls.push("save-private-pickup");
          privateRow = payload;
          return {
            select() {
              return {
                single: async () => ({ data: {}, error: null }),
              };
            },
          };
        },
      };
    },
    storage: {
      from() {
        return {
          upload(path) {
            calls.push("upload-image");
            return Promise.resolve({ data: { path }, error: null });
          },
        };
      },
    },
    rpc(name) {
      calls.push(name);
      return Promise.resolve({ error: null });
    },
  };

  const donation = await createDonorDonation(
    validDonation,
    { type: "image/png", size: 1024 },
    supabase,
  );

  assert.deepEqual(calls, [
    "insert-draft",
    "save-private-pickup",
    "upload-image",
    "update-draft",
    "publish_donation",
  ]);
  assert.equal(donation.is_published, true);
  assert.equal(row.latitude, 31.5);
  assert.equal(row.longitude, 74.4);
  assert.equal(privateRow.pickup_latitude, 31.52);
  assert.equal(privateRow.pickup_longitude, 74.36);
  assert.ok(donation.image_path.startsWith(`${userId}/${donationId}/`));
});

test("editing unpublishes, updates, then republishes the owner's listing", async () => {
  const calls = [];
  const donationId = "550e8400-e29b-41d4-a716-446655440000";
  const userId = "550e8400-e29b-41d4-a716-446655440001";
  let row = {
    id: donationId,
    donor_id: userId,
    status: "available",
    is_published: true,
    image_path: `${userId}/${donationId}/550e8400-e29b-41d4-a716-446655440002.webp`,
  };
  const supabase = {
    auth: {
      getUser: async () => ({ data: { user: { id: userId } }, error: null }),
    },
    from(table) {
      if (table === "donations") {
        return {
          select() {
            return {
              eq() {
                return {
                  eq() {
                    return {
                      maybeSingle: async () => {
                        calls.push("load-owner-listing");
                        return { data: row, error: null };
                      },
                    };
                  },
                };
              },
            };
          },
          update(payload) {
            calls.push("update-draft");
            row = { ...row, ...payload };
            return {
              eq() {
                return {
                  select() {
                    return {
                      single: async () => ({ data: row, error: null }),
                    };
                  },
                };
              },
            };
          },
        };
      }
      return {
        upsert() {
          calls.push("save-private-pickup");
          return {
            select() {
              return {
                single: async () => ({ data: {}, error: null }),
              };
            },
          };
        },
      };
    },
    rpc(name) {
      calls.push(name);
      if (name === "prepare_donation_edit") {
        row = { ...row, is_published: false };
      }
      if (name === "publish_donation") {
        row = { ...row, is_published: true };
      }
      return Promise.resolve({ error: null });
    },
  };

  const edited = await editDonorDonation(
    donationId,
    validDonation,
    null,
    supabase,
  );

  assert.deepEqual(calls, [
    "load-owner-listing",
    "prepare_donation_edit",
    "update-draft",
    "save-private-pickup",
    "publish_donation",
    "load-owner-listing",
  ]);
  assert.equal(edited.is_published, true);
});

test("removing a donation is delegated to the owner-checked soft-cancel RPC", async () => {
  const calls = [];
  const supabase = {
    rpc: async (name, args) => {
      calls.push([name, args]);
      return { error: null };
    },
  };

  await cancelDonation("550e8400-e29b-41d4-a716-446655440000", supabase);
  assert.deepEqual(calls, [
    [
      "cancel_donation",
      { target_donation_id: "550e8400-e29b-41d4-a716-446655440000" },
    ],
  ]);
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
    createDonationRequest({
      donationId: "550e8400-e29b-41d4-a716-446655440000",
      requestedQuantity: 11,
      availableQuantity: 10,
    }),
    /cannot exceed the available amount/,
  );
  await assert.rejects(
    savePrivatePickupDetails("invalid", { pickupAddress: "123 Main Street" }),
    /valid donation ID/,
  );
});

test("receiver request cancellation uses the owner-checked RPC", async () => {
  const calls = [];
  const supabase = {
    auth: {
      getUser: async () => ({
        data: { user: { id: "receiver-id" } },
        error: null,
      }),
    },
    rpc: async (name, args) => {
      calls.push([name, args]);
      return { error: null };
    },
  };

  await cancelDonationRequest(
    "550e8400-e29b-41d4-a716-446655440000",
    supabase,
  );
  assert.deepEqual(calls, [
    [
      "withdraw_donation_request",
      { target_request_id: "550e8400-e29b-41d4-a716-446655440000" },
    ],
  ]);
});

test("request lifecycle actions use server-side transactional RPCs", async () => {
  const calls = [];
  const supabase = {
    auth: {
      getUser: async () => ({
        data: { user: { id: "foodshare-user" } },
        error: null,
      }),
    },
    rpc: async (name, args) => {
      calls.push([name, args]);
      return { error: null };
    },
  };
  const requestId = "550e8400-e29b-41d4-a716-446655440000";

  await acceptDonationRequest(requestId, supabase);
  await rejectDonationRequest(requestId, supabase);
  await cancelDonationRequest(requestId, supabase);
  await markDonationRequestReady(requestId, supabase);
  await confirmDonationPickup(requestId, supabase);

  assert.deepEqual(calls, [
    ["accept_donation_request", { target_request_id: requestId }],
    ["reject_donation_request", { target_request_id: requestId }],
    ["withdraw_donation_request", { target_request_id: requestId }],
    ["mark_donation_request_ready", { target_request_id: requestId }],
    ["confirm_donation_pickup", { target_request_id: requestId }],
  ]);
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
