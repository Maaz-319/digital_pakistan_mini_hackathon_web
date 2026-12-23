import { getSupabaseClient } from "../lib/supabaseClient.js";
import {
  requireAuthenticatedUser,
  throwIfSupabaseError,
} from "./supabaseServiceHelpers.js";
import { isUuid } from "../utils/storageValidation.js";

function assertRequestId(requestId) {
  if (!isUuid(requestId)) {
    throw new Error("A valid donation request ID is required.");
  }
}

export async function createDonationRequest({
  donationId,
  requestedQuantity,
  message = "",
}) {
  if (!isUuid(donationId)) {
    throw new Error("A valid donation ID is required.");
  }

  const parsedQuantity =
    typeof requestedQuantity === "number" ||
    (typeof requestedQuantity === "string" && requestedQuantity.trim() !== "")
      ? Number(requestedQuantity)
      : Number.NaN;

  if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
    throw new Error("Requested quantity must be greater than zero.");
  }

  if (typeof message !== "string" || message.length > 1000) {
    throw new Error("Request message must be 1000 characters or fewer.");
  }

  const supabase = getSupabaseClient();
  const user = await requireAuthenticatedUser(supabase, "Request a donation");
  const { data, error } = await supabase
    .from("donation_requests")
    .insert({
      donation_id: donationId,
      receiver_id: user.id,
      requested_quantity: parsedQuantity,
      message: message.trim(),
    })
    .select("id, donation_id, receiver_id, requested_quantity, message, status, created_at")
    .single();

  throwIfSupabaseError(error, "Could not submit the donation request");
  return data;
}

export async function listMyDonationRequests({ limit = 100 } = {}) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("Request list limit must be between 1 and 100.");
  }

  const supabase = getSupabaseClient();
  const user = await requireAuthenticatedUser(supabase, "Load your requests");
  const { data, error } = await supabase
    .from("donation_requests")
    .select(
      "id, donation_id, receiver_id, requested_quantity, message, status, created_at, updated_at",
    )
    .eq("receiver_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);

  throwIfSupabaseError(error, "Could not load your donation requests");
  return data;
}

export async function listRequestsForMyDonations({ limit = 100 } = {}) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("Request list limit must be between 1 and 100.");
  }

  const supabase = getSupabaseClient();
  await requireAuthenticatedUser(supabase, "Load donation requests");
  const { data, error } = await supabase
    .from("donation_requests")
    .select(
      "id, donation_id, receiver_id, requested_quantity, message, status, created_at, updated_at",
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  throwIfSupabaseError(error, "Could not load donation requests");
  return data;
}

export async function acceptDonationRequest(requestId) {
  assertRequestId(requestId);

  const supabase = getSupabaseClient();
  await requireAuthenticatedUser(supabase, "Accept a donation request");
  const { error } = await supabase.rpc("accept_donation_request", {
    target_request_id: requestId,
  });

  throwIfSupabaseError(error, "Could not accept the donation request");
}

export async function rejectDonationRequest(requestId) {
  assertRequestId(requestId);

  const supabase = getSupabaseClient();
  await requireAuthenticatedUser(supabase, "Reject a donation request");
  const { error } = await supabase.rpc("reject_donation_request", {
    target_request_id: requestId,
  });

  throwIfSupabaseError(error, "Could not reject the donation request");
}
