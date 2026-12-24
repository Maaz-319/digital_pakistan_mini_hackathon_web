import { getSupabaseClient } from "../lib/supabaseClient.js";
import {
  requireAuthenticatedUser,
  throwIfSupabaseError,
} from "./supabaseServiceHelpers.js";
import {
  getDonationImageExtension,
  isDonationImagePath,
  isUuid,
  validateDonationImage,
} from "../utils/storageValidation.js";

const BUCKET_NAME = "donation-images";
const SIGNED_URL_EXPIRY_SECONDS = 300;

export async function uploadDonationImage(
  file,
  donationId,
  supabase,
) {
  if (!isUuid(donationId)) {
    throw new Error("A valid donation ID is required for the image upload.");
  }

  const fileErrors = validateDonationImage(file);
  if (Object.keys(fileErrors).length > 0) {
    throw new Error(fileErrors.file);
  }

  if (!globalThis.crypto?.randomUUID) {
    throw new Error("Secure image upload is not supported in this browser.");
  }

  const extension = getDonationImageExtension(file.type);
  const client = supabase ?? getSupabaseClient();
  const user = await requireAuthenticatedUser(client, "Upload a donation image");
  const path = `${user.id}/${donationId}/${globalThis.crypto.randomUUID()}.${extension}`;
  const { data, error } = await client.storage
    .from(BUCKET_NAME)
    .upload(path, file, {
      cacheControl: "3600",
      contentType: file.type,
      upsert: false,
    });

  throwIfSupabaseError(error, "Could not upload the donation image");
  return data.path;
}

export async function createDonationImageUrl(
  path,
  supabase,
) {
  if (!isDonationImagePath(path)) {
    throw new Error("The donation image path is invalid.");
  }

  const client = supabase ?? getSupabaseClient();
  const { data, error } = await client.storage
    .from(BUCKET_NAME)
    .createSignedUrl(path, SIGNED_URL_EXPIRY_SECONDS);

  throwIfSupabaseError(error, "Could not create a temporary donation image link");
  return data.signedUrl;
}

export async function deleteDonationImage(
  path,
  supabase,
) {
  if (!isDonationImagePath(path)) {
    throw new Error("The donation image path is invalid.");
  }

  const client = supabase ?? getSupabaseClient();
  const user = await requireAuthenticatedUser(client, "Delete a donation image");
  if (path.split("/")[0] !== user.id) {
    throw new Error("You can only delete images uploaded from your own account.");
  }

  const { error } = await client.storage.from(BUCKET_NAME).remove([path]);
  throwIfSupabaseError(error, "Could not delete the donation image");
}
