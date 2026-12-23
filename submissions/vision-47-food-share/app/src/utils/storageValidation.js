const imageTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function validateDonationImage(file) {
  const errors = {};

  if (!file || typeof file !== "object") {
    return { file: "Choose an image to upload." };
  }

  if (!imageTypes.has(file.type)) {
    errors.file = "Use a JPEG, PNG, or WebP image.";
  }

  if (!Number.isFinite(file.size) || file.size <= 0) {
    errors.file = "The selected image is empty or invalid.";
  } else if (file.size > MAX_IMAGE_BYTES) {
    errors.file = "Image must be 5 MB or smaller.";
  }

  return errors;
}

export function getDonationImageExtension(fileType) {
  return imageTypes.get(fileType) ?? null;
}

export function isDonationImagePath(path) {
  if (typeof path !== "string") {
    return false;
  }

  const parts = path.split("/");
  return (
    parts.length === 3 &&
    uuidPattern.test(parts[0]) &&
    uuidPattern.test(parts[1]) &&
    /^[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(parts[2])
  );
}

export function isUuid(value) {
  return typeof value === "string" && uuidPattern.test(value);
}
