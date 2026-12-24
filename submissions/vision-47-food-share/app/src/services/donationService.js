import { getSupabaseClient } from "../lib/supabaseClient.js";
import {
  requireAuthenticatedUser,
  throwIfSupabaseError,
} from "./supabaseServiceHelpers.js";
import {
  validateDonationInput,
  validatePrivatePickupDetails,
} from "../utils/donationValidation.js";
import {
  isDonationImagePath,
  isUuid,
  validateDonationImage,
} from "../utils/storageValidation.js";
import { toApproximatePublicCoordinates } from "../utils/location.js";
import { deleteDonationImage, uploadDonationImage } from "./donationImageService.js";
import { savePrivatePickupDetails } from "./donationPrivateDetailsService.js";

const DONATION_FIELDS =
  "id, donor_id, title, description, category, quantity, fulfilled_quantity, unit, prepared_at, expires_at, pickup_deadline, allergens, storage_conditions, allergens_declared, food_safety_confirmed, pickup_area, latitude, longitude, image_path, is_published, status, created_at, updated_at";
const PUBLIC_DONATION_FIELDS =
  "id, title, description, category, quantity, fulfilled_quantity, unit, prepared_at, expires_at, pickup_deadline, allergens, allergens_declared, storage_conditions, food_safety_confirmed, pickup_area, latitude, longitude, image_path";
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
  storageConditions: "storage_conditions",
  allergensDeclared: "allergens_declared",
  foodSafetyConfirmed: "food_safety_confirmed",
  latitude: "latitude",
  longitude: "longitude",
  imagePath: "image_path",
});

function assertDonationId(donationId) {
  if (!isUuid(donationId)) {
    throw new Error("A valid donation ID is required.");
  }
}

function throwValidationErrors(errors, label = "Donation details are invalid") {
  if (Object.keys(errors).length > 0) {
    throw new Error(`${label}: ${Object.values(errors).join(" ")}`);
  }
}

function addAvailableQuantity(donation) {
  const quantity = Number(donation.quantity);
  const fulfilledQuantity = Number(donation.fulfilled_quantity ?? 0);
  return {
    ...donation,
    available_quantity: Math.max(
      0,
      Number((quantity - fulfilledQuantity).toFixed(2)),
    ),
  };
}

function getPublicCoordinates(input) {
  return (
    toApproximatePublicCoordinates(
      input.privatePickup?.latitude,
      input.privatePickup?.longitude,
    ) ??
    toApproximatePublicCoordinates(input.latitude, input.longitude) ?? {
      latitude: null,
      longitude: null,
    }
  );
}

export async function listAvailableDonations(
  { limit = 50 } = {},
  supabase,
) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("Donation list limit must be between 1 and 100.");
  }

  const client = supabase ?? getSupabaseClient();
  const now = new Date().toISOString();
  const { data, error } = await client
    .from("donations")
    .select(PUBLIC_DONATION_FIELDS)
    .eq("status", "available")
    .eq("is_published", true)
    .gt("pickup_deadline", now)
    .gt("expires_at", now)
    .order("pickup_deadline", { ascending: true })
    .limit(limit);

  throwIfSupabaseError(error, "Could not load available donations");
  return data.map(addAvailableQuantity);
}

export async function getDonationById(
  donationId,
  supabase,
) {
  assertDonationId(donationId);

  const client = supabase ?? getSupabaseClient();
  const now = new Date().toISOString();
  const { data, error } = await client
    .from("donations")
    .select(PUBLIC_DONATION_FIELDS)
    .eq("id", donationId)
    .eq("status", "available")
    .eq("is_published", true)
    .gt("pickup_deadline", now)
    .gt("expires_at", now)
    .maybeSingle();

  throwIfSupabaseError(error, "Could not load this donation");
  return data ? addAvailableQuantity(data) : null;
}

export async function listMyDonations(
  { limit = 100 } = {},
  supabase,
) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("Donation list limit must be between 1 and 100.");
  }

  const client = supabase ?? getSupabaseClient();
  const user = await requireAuthenticatedUser(client, "Load your donations");
  const { data, error } = await client
    .from("donations")
    .select(DONATION_FIELDS)
    .eq("donor_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);

  throwIfSupabaseError(error, "Could not load your donations");
  return data;
}

export async function getMyDonationById(
  donationId,
  supabase,
) {
  assertDonationId(donationId);
  const client = supabase ?? getSupabaseClient();
  const user = await requireAuthenticatedUser(client, "Load your donation");
  const { data, error } = await client
    .from("donations")
    .select(DONATION_FIELDS)
    .eq("id", donationId)
    .eq("donor_id", user.id)
    .maybeSingle();

  throwIfSupabaseError(error, "Could not load your donation");
  return data;
}

export async function createDonation(
  input,
  supabase,
) {
  const errors = validateDonationInput(input);
  throwValidationErrors(errors);

  const client = supabase ?? getSupabaseClient();
  const user = await requireAuthenticatedUser(client, "Create a donation");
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
    storage_conditions: input.storageConditions.trim(),
    allergens_declared: input.allergensDeclared,
    food_safety_confirmed: input.foodSafetyConfirmed,
    pickup_area: input.pickupArea.trim(),
    ...getPublicCoordinates(input),
    image_path: null,
    is_published: false,
  };

  const { data, error } = await client
    .from("donations")
    .insert(payload)
    .select(DONATION_FIELDS)
    .single();

  throwIfSupabaseError(error, "Could not create the donation");
  return data;
}

export async function updateDonation(
  donationId,
  changes,
  supabase,
) {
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

  const client = supabase ?? getSupabaseClient();
  const user = await requireAuthenticatedUser(client, "Update a donation");

  if (
    payload.image_path != null &&
    (!isDonationImagePath(payload.image_path) ||
      payload.image_path.split("/")[0] !== user.id ||
      payload.image_path.split("/")[1] !== donationId)
  ) {
    throw new Error("Donation image must be uploaded to this donation by your account.");
  }

  const { data, error } = await client
    .from("donations")
    .update(payload)
    .eq("id", donationId)
    .select(DONATION_FIELDS)
    .single();

  throwIfSupabaseError(error, "Could not update the donation");
  return data;
}

function donationFieldsFromInput(input) {
  return {
    title: input.title.trim(),
    description: input.description?.trim() ?? "",
    category: input.category,
    quantity: Number(input.quantity),
    unit: input.unit.trim(),
    preparedAt: input.preparedAt,
    expiresAt: input.expiresAt,
    pickupDeadline: input.pickupDeadline,
    allergens: input.allergens ?? [],
    storageConditions: input.storageConditions.trim(),
    allergensDeclared: input.allergensDeclared,
    foodSafetyConfirmed: input.foodSafetyConfirmed,
    pickupArea: input.pickupArea.trim(),
    ...getPublicCoordinates(input),
  };
}

async function callDonationRpc(supabase, name, donationId, operation) {
  const { error } = await supabase.rpc(name, {
    target_donation_id: donationId,
  });
  throwIfSupabaseError(error, operation);
}

function appendCleanupErrors(error, cleanupErrors) {
  if (cleanupErrors.length === 0) {
    throw error;
  }

  throw new Error(
    `${error.message} Cleanup also failed: ${cleanupErrors.join(" ")}`,
    { cause: error },
  );
}

export async function createDonorDonation(
  input,
  imageFile,
  supabase,
) {
  throwValidationErrors(validateDonationInput(input));
  throwValidationErrors(
    validatePrivatePickupDetails(input.privatePickup),
    "Pickup details are invalid",
  );
  const imageErrors = validateDonationImage(imageFile);
  throwValidationErrors(imageErrors, "Food image is invalid");
  const client = supabase ?? getSupabaseClient();

  let donation;
  let imagePath;

  try {
    donation = await createDonation(input, client);
    await savePrivatePickupDetails(
      donation.id,
      input.privatePickup,
      client,
    );
    imagePath = await uploadDonationImage(imageFile, donation.id, client);
    donation = await updateDonation(donation.id, { imagePath }, client);
    await callDonationRpc(
      client,
      "publish_donation",
      donation.id,
      "Could not publish the donation",
    );
    return { ...donation, is_published: true };
  } catch (error) {
    const cleanupErrors = [];
    if (donation) {
      try {
        await callDonationRpc(
          client,
          "cancel_donation",
          donation.id,
          "Could not remove the incomplete donation draft",
        );
      } catch (cleanupError) {
        cleanupErrors.push(cleanupError.message);
      }
    }
    if (imagePath) {
      try {
        await deleteDonationImage(imagePath, client);
      } catch (cleanupError) {
        cleanupErrors.push(cleanupError.message);
      }
    }
    appendCleanupErrors(error, cleanupErrors);
  }
}

export async function editDonorDonation(
  donationId,
  input,
  replacementImage,
  supabase,
) {
  assertDonationId(donationId);
  throwValidationErrors(validateDonationInput(input));
  throwValidationErrors(
    validatePrivatePickupDetails(input.privatePickup),
    "Pickup details are invalid",
  );

  const previous = await getMyDonationById(donationId, supabase);
  if (!previous) {
    throw new Error("This donation could not be found in your account.");
  }
  if (previous.status !== "available") {
    throw new Error("Only available donations can be edited.");
  }
  if (Number(input.quantity) <= Number(previous.fulfilled_quantity ?? 0)) {
    throw new Error(
      "Total quantity must be greater than the amount already collected.",
    );
  }

  if (replacementImage) {
    throwValidationErrors(
      validateDonationImage(replacementImage),
      "Food image is invalid",
    );
  } else if (!previous.image_path) {
    throw new Error("Upload a food image before publishing this donation.");
  }
  const client = supabase ?? getSupabaseClient();

  await callDonationRpc(
    client,
    "prepare_donation_edit",
    donationId,
    "Could not prepare this donation for editing",
  );

  let replacementPath;
  try {
    await updateDonation(donationId, donationFieldsFromInput(input), client);
    await savePrivatePickupDetails(
      donationId,
      input.privatePickup,
      client,
    );
    if (replacementImage) {
      replacementPath = await uploadDonationImage(
        replacementImage,
        donationId,
        client,
      );
      await updateDonation(donationId, { imagePath: replacementPath }, client);
    }
    await callDonationRpc(
      client,
      "publish_donation",
      donationId,
      "Could not publish the updated donation",
    );
  } catch (error) {
    const cleanupErrors = [];
    if (replacementPath) {
      try {
        await deleteDonationImage(replacementPath, client);
      } catch (cleanupError) {
        cleanupErrors.push(cleanupError.message);
      }
    }
    appendCleanupErrors(error, cleanupErrors);
  }

  if (replacementPath && previous.image_path) {
    try {
      await deleteDonationImage(previous.image_path, client);
    } catch (error) {
      throw new Error(
        `Donation was saved, but its previous image could not be removed: ${error.message}`,
        { cause: error },
      );
    }
  }

  return getMyDonationById(donationId, client);
}

export async function cancelDonation(donationId, supabase) {
  assertDonationId(donationId);
  const client = supabase ?? getSupabaseClient();
  await callDonationRpc(
    client,
    "cancel_donation",
    donationId,
    "Could not remove the donation",
  );
}
