import { getSupabaseClient } from "../lib/supabaseClient.js";
import {
  requireAuthenticatedUser,
  throwIfSupabaseError,
} from "./supabaseServiceHelpers.js";
import { isUuid } from "../utils/storageValidation.js";
import { validatePrivatePickupDetails } from "../utils/donationValidation.js";

function assertDonationId(donationId) {
  if (!isUuid(donationId)) {
    throw new Error("A valid donation ID is required.");
  }
}

function throwValidationErrors(errors) {
  if (Object.keys(errors).length > 0) {
    throw new Error(
      `Pickup details are invalid: ${Object.values(errors).join(" ")}`,
    );
  }
}

export async function getPrivatePickupDetails(
  donationId,
  supabase,
) {
  assertDonationId(donationId);
  const client = supabase ?? getSupabaseClient();

  await requireAuthenticatedUser(client, "Load private pickup details");
  const { data, error } = await client
    .from("donation_private_details")
    .select(
      "donation_id, pickup_address, pickup_instructions, pickup_latitude, pickup_longitude, updated_at",
    )
    .eq("donation_id", donationId)
    .maybeSingle();

  throwIfSupabaseError(error, "Could not load private pickup details");
  return data;
}

export async function savePrivatePickupDetails(
  donationId,
  details,
  supabase,
) {
  assertDonationId(donationId);
  throwValidationErrors(validatePrivatePickupDetails(details));

  const client = supabase ?? getSupabaseClient();
  await requireAuthenticatedUser(client, "Save private pickup details");
  const { data, error } = await client
    .from("donation_private_details")
    .upsert(
      {
        donation_id: donationId,
        pickup_address: details.pickupAddress.trim(),
        pickup_instructions: details.pickupInstructions?.trim() ?? "",
        pickup_latitude: Number(details.latitude),
        pickup_longitude: Number(details.longitude),
      },
      { onConflict: "donation_id" },
    )
    .select(
      "donation_id, pickup_address, pickup_instructions, pickup_latitude, pickup_longitude, updated_at",
    )
    .single();

  throwIfSupabaseError(error, "Could not save private pickup details");
  return data;
}
