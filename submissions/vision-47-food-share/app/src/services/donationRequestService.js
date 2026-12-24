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
  availableQuantity,
}, supabaseClient) {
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

  if (availableQuantity !== undefined && availableQuantity !== null) {
    const parsedAvailableQuantity = Number(availableQuantity);
    if (!Number.isFinite(parsedAvailableQuantity) || parsedAvailableQuantity <= 0) {
      throw new Error("Available quantity must be greater than zero.");
    }
    if (parsedQuantity > parsedAvailableQuantity) {
      throw new Error("Requested quantity cannot exceed the available amount.");
    }
  }

  if (typeof message !== "string" || message.length > 1000) {
    throw new Error("Request message must be 1000 characters or fewer.");
  }

  const supabase = supabaseClient ?? getSupabaseClient();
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
      "id, donation_id, receiver_id, requested_quantity, message, status, created_at, updated_at, accepted_at, rejected_at, withdrawn_at, ready_for_pickup_at, donor_confirmed_at, receiver_confirmed_at, completed_at, donation:donations(id, title, category, quantity, unit, pickup_area, pickup_deadline, expires_at, status, is_published, image_path)",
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
      "id, donation_id, receiver_id, requested_quantity, message, status, created_at, updated_at, accepted_at, rejected_at, withdrawn_at, ready_for_pickup_at, donor_confirmed_at, receiver_confirmed_at, completed_at, donation:donations!inner(id, title, quantity, unit, pickup_deadline, status, is_published)",
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  throwIfSupabaseError(error, "Could not load donation requests");
  return data;
}

async function callRequestRpc(requestId, functionName, operation, supabaseClient) {
  assertRequestId(requestId);

  const supabase = supabaseClient ?? getSupabaseClient();
  await requireAuthenticatedUser(supabase, operation);
  const { error } = await supabase.rpc(functionName, {
    target_request_id: requestId,
  });

  throwIfSupabaseError(error, `Could not ${operation.toLowerCase()}`);
}

export async function acceptDonationRequest(requestId, supabaseClient) {
  await callRequestRpc(
    requestId,
    "accept_donation_request",
    "Accept the donation request",
    supabaseClient,
  );
}

export async function rejectDonationRequest(requestId, supabaseClient) {
  await callRequestRpc(
    requestId,
    "reject_donation_request",
    "Reject the donation request",
    supabaseClient,
  );
}

export async function cancelDonationRequest(requestId, supabaseClient) {
  await callRequestRpc(
    requestId,
    "withdraw_donation_request",
    "Cancel your donation request",
    supabaseClient,
  );
}

export async function markDonationRequestReady(requestId, supabaseClient) {
  await callRequestRpc(
    requestId,
    "mark_donation_request_ready",
    "Mark the request ready for pickup",
    supabaseClient,
  );
}

export async function confirmDonationPickup(requestId, supabaseClient) {
  await callRequestRpc(
    requestId,
    "confirm_donation_pickup",
    "Confirm the food pickup",
    supabaseClient,
  );
}
