import { getSupabaseClient } from "../lib/supabaseClient.js";
import {
  requireAuthenticatedUser,
  throwIfSupabaseError,
} from "./supabaseServiceHelpers.js";
import { isUuid } from "../utils/storageValidation.js";

function assertDonationId(donationId) {
  if (!isUuid(donationId)) {
    throw new Error("A valid donation ID is required.");
  }
}

function validatePrivateDetails(details) {
  if (!details || typeof details !== "object" || Array.isArray(details)) {
    throw new Error("Pickup details must be provided.");
  }

  if (
    typeof details.pickupAddress !== "string" ||
    details.pickupAddress.trim().length < 5 ||
    details.pickupAddress.trim().length > 500
  ) {
    throw new Error("Pickup address must be between 5 and 500 characters.");
  }

  if (
    details.pickupInstructions != null &&
    (typeof details.pickupInstructions !== "string" ||
      details.pickupInstructions.length > 1000)
  ) {
    throw new Error("Pickup instructions must be 1000 characters or fewer.");
  }
}

export async function getPrivatePickupDetails(donationId) {
  assertDonationId(donationId);

  const supabase = getSupabaseClient();
  await requireAuthenticatedUser(supabase, "Load private pickup details");
  const { data, error } = await supabase
    .from("donation_private_details")
    .select("donation_id, pickup_address, pickup_instructions, updated_at")
    .eq("donation_id", donationId)
    .maybeSingle();

  throwIfSupabaseError(error, "Could not load private pickup details");
  return data;
}

export async function savePrivatePickupDetails(donationId, details) {
  assertDonationId(donationId);
  validatePrivateDetails(details);

  const supabase = getSupabaseClient();
  await requireAuthenticatedUser(supabase, "Save private pickup details");
  const { data, error } = await supabase
    .from("donation_private_details")
    .upsert(
      {
        donation_id: donationId,
        pickup_address: details.pickupAddress.trim(),
        pickup_instructions: details.pickupInstructions?.trim() ?? "",
      },
      { onConflict: "donation_id" },
    )
    .select("donation_id, pickup_address, pickup_instructions, updated_at")
    .single();

  throwIfSupabaseError(error, "Could not save private pickup details");
  return data;
}
