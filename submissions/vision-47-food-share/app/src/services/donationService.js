import { getSupabaseClient } from "../lib/supabaseClient.js";
import {
  requireAuthenticatedUser,
  throwIfSupabaseError,
} from "./supabaseServiceHelpers.js";
import { validateDonationInput } from "../utils/donationValidation.js";
import { isDonationImagePath, isUuid } from "../utils/storageValidation.js";

const DONATION_FIELDS =
  "id, donor_id, title, description, category, quantity, unit, prepared_at, expires_at, pickup_deadline, allergens, pickup_area, latitude, longitude, image_path, status, created_at, updated_at";
const EDITABLE_DONATION_COLUMNS = Object.freeze({
  title: "title",
  description: "description",
  category: "category",
  quantity: "quantity",
  unit: "unit",
  preparedAt: "prepared_at",
  expiresAt: "expires_at",
  pickupDeadline: "pickup_deadline",
  allergens: "allergens",
  pickupArea: "pickup_area",
  latitude: "latitude",
  longitude: "longitude",
  imagePath: "image_path",
});

function assertDonationId(donationId) {
  if (!isUuid(donationId)) {
    throw new Error("A valid donation ID is required.");
  }
}

function throwValidationErrors(errors) {
  if (Object.keys(errors).length > 0) {
    throw new Error(
      `Donation details are invalid: ${Object.values(errors).join(" ")}`,
    );
  }
}

export async function listAvailableDonations({ limit = 50 } = {}) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("Donation list limit must be between 1 and 100.");
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("donations")
    .select(DONATION_FIELDS)
    .eq("status", "available")
    .gt("pickup_deadline", new Date().toISOString())
    .order("pickup_deadline", { ascending: true })
    .limit(limit);

  throwIfSupabaseError(error, "Could not load available donations");
  return data;
}

export async function getDonationById(donationId) {
  assertDonationId(donationId);

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("donations")
    .select(DONATION_FIELDS)
    .eq("id", donationId)
    .maybeSingle();

  throwIfSupabaseError(error, "Could not load this donation");
  return data;
}

export async function listMyDonations({ limit = 100 } = {}) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("Donation list limit must be between 1 and 100.");
  }

  const supabase = getSupabaseClient();
  const user = await requireAuthenticatedUser(supabase, "Load your donations");
  const { data, error } = await supabase
    .from("donations")
    .select(DONATION_FIELDS)
    .eq("donor_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);

  throwIfSupabaseError(error, "Could not load your donations");
  return data;
}

export async function createDonation(input) {
  const errors = validateDonationInput(input);
  throwValidationErrors(errors);

  const supabase = getSupabaseClient();
  const user = await requireAuthenticatedUser(supabase, "Create a donation");
  const payload = {
    donor_id: user.id,
    title: input.title.trim(),
    description: input.description?.trim() ?? "",
    category: input.category,
    quantity: Number(input.quantity),
    unit: input.unit.trim(),
    prepared_at: input.preparedAt,
    expires_at: input.expiresAt,
    pickup_deadline: input.pickupDeadline,
    allergens: input.allergens ?? [],
    pickup_area: input.pickupArea.trim(),
    latitude: input.latitude === "" ? null : input.latitude ?? null,
    longitude: input.longitude === "" ? null : input.longitude ?? null,
  };

  const { data, error } = await supabase
    .from("donations")
    .insert(payload)
    .select(DONATION_FIELDS)
    .single();

  throwIfSupabaseError(error, "Could not create the donation");
  return data;
}

export async function updateDonation(donationId, changes) {
  assertDonationId(donationId);

  if (!changes || typeof changes !== "object" || Array.isArray(changes)) {
    throw new Error("Donation updates must be provided as an object.");
  }

  const payload = {};
  for (const [field, value] of Object.entries(changes)) {
    if (
      !Object.prototype.hasOwnProperty.call(EDITABLE_DONATION_COLUMNS, field)
    ) {
      throw new Error(`Donation field "${field}" cannot be updated directly.`);
    }

    payload[EDITABLE_DONATION_COLUMNS[field]] = value;
  }

  if (Object.keys(payload).length === 0) {
    throw new Error("Provide at least one donation detail to update.");
  }

  const supabase = getSupabaseClient();
  const user = await requireAuthenticatedUser(supabase, "Update a donation");

  if (
    payload.image_path != null &&
    (!isDonationImagePath(payload.image_path) ||
      payload.image_path.split("/")[0] !== user.id ||
      payload.image_path.split("/")[1] !== donationId)
  ) {
    throw new Error("Donation image must be uploaded to this donation by your account.");
  }

  const { data, error } = await supabase
    .from("donations")
    .update(payload)
    .eq("id", donationId)
    .select(DONATION_FIELDS)
    .single();

  throwIfSupabaseError(error, "Could not update the donation");
  return data;
}
