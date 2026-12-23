const donationCategories = new Set([
  "prepared_meals",
  "fresh_produce",
  "bakery",
  "pantry_staples",
  "other",
]);

function isValidDate(value) {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function numericValue(value) {
  if (
    typeof value !== "number" &&
    (typeof value !== "string" || value.trim() === "")
  ) {
    return Number.NaN;
  }

  return Number(value);
}

export function validateDonationInput(values) {
  const errors = {};

  if (!values || typeof values !== "object" || Array.isArray(values)) {
    return { donation: "Donation details must be provided." };
  }

  if (typeof values.title !== "string" || values.title.trim().length < 3) {
    errors.title = "Enter a food title with at least 3 characters.";
  } else if (values.title.trim().length > 120) {
    errors.title = "Food title must be 120 characters or fewer.";
  }

  if (!donationCategories.has(values.category)) {
    errors.category = "Choose a supported food category.";
  }

  const quantity = numericValue(values.quantity);
  if (!Number.isFinite(quantity) || quantity <= 0) {
    errors.quantity = "Quantity must be greater than zero.";
  }

  if (
    typeof values.unit !== "string" ||
    values.unit.trim().length < 1 ||
    values.unit.trim().length > 32
  ) {
    errors.unit = "Enter a unit between 1 and 32 characters.";
  }

  if (!isValidDate(values.preparedAt)) {
    errors.preparedAt = "Enter a valid preparation date and time.";
  }

  if (!isValidDate(values.expiresAt)) {
    errors.expiresAt = "Enter a valid expiry date and time.";
  }

  if (!isValidDate(values.pickupDeadline)) {
    errors.pickupDeadline = "Enter a valid pickup deadline.";
  }

  if (
    isValidDate(values.preparedAt) &&
    isValidDate(values.expiresAt) &&
    Date.parse(values.preparedAt) > Date.parse(values.expiresAt)
  ) {
    errors.preparedAt = "Preparation time must be before the expiry time.";
  }

  if (
    isValidDate(values.expiresAt) &&
    isValidDate(values.pickupDeadline) &&
    Date.parse(values.pickupDeadline) > Date.parse(values.expiresAt)
  ) {
    errors.pickupDeadline = "Pickup deadline must be before the expiry time.";
  }

  if (
    isValidDate(values.pickupDeadline) &&
    Date.parse(values.pickupDeadline) <= Date.now()
  ) {
    errors.pickupDeadline = "Pickup deadline must be in the future.";
  }

  if (
    typeof values.pickupArea !== "string" ||
    values.pickupArea.trim().length < 2 ||
    values.pickupArea.trim().length > 160
  ) {
    errors.pickupArea = "Enter a pickup area between 2 and 160 characters.";
  }

  if (
    values.description != null &&
    (typeof values.description !== "string" || values.description.length > 2000)
  ) {
    errors.description = "Description must be 2000 characters or fewer.";
  }

  if (
    values.allergens != null &&
    (!Array.isArray(values.allergens) ||
      values.allergens.some((allergen) => typeof allergen !== "string"))
  ) {
    errors.allergens = "Allergens must be provided as a list of text values.";
  }

  const hasLatitude = values.latitude != null && values.latitude !== "";
  const hasLongitude = values.longitude != null && values.longitude !== "";
  const latitude = numericValue(values.latitude);
  const longitude = numericValue(values.longitude);

  if (hasLatitude !== hasLongitude) {
    errors.location = "Provide both map coordinates or leave both empty.";
  } else if (
    hasLatitude &&
    (!Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90 ||
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180)
  ) {
    errors.location = "Enter valid latitude and longitude coordinates.";
  }

  return errors;
}
