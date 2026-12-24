import { hasValidCoordinates } from "../utils/location.js";

const NOMINATIM_ENDPOINT = "https://nominatim.openstreetmap.org";
const MIN_REQUEST_INTERVAL_MS = 1100;
let lastRequestAt = 0;
let queuedRequests = Promise.resolve();

function getPickupArea(address = {}) {
  const placeAddress = address ?? {};
  return (
    placeAddress.town ??
    placeAddress.city ??
    placeAddress.village ??
    placeAddress.county ??
    placeAddress.state ??
    "Approximate pickup area"
  ).slice(0, 160);
}

function makeLocationSelection(result) {
  const latitude = Number(result.lat);
  const longitude = Number(result.lon);
  if (!hasValidCoordinates(latitude, longitude)) {
    throw new Error("The location service returned invalid coordinates.");
  }

  return {
    latitude,
    longitude,
    address:
      typeof result.display_name === "string" &&
      result.display_name.trim().length > 0
        ? result.display_name.slice(0, 500)
        : `Private map pin (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`,
    area: getPickupArea(result.address),
  };
}

function requestNominatim(path) {
  const request = queuedRequests.then(async () => {
    const waitTime = Math.max(
      0,
      MIN_REQUEST_INTERVAL_MS - (Date.now() - lastRequestAt),
    );
    if (waitTime > 0) {
      await new Promise((resolve) => globalThis.setTimeout(resolve, waitTime));
    }
    lastRequestAt = Date.now();

    const controller = new AbortController();
    const timeoutId = globalThis.setTimeout(() => controller.abort(), 10_000);
    try {
      const response = await fetch(`${NOMINATIM_ENDPOINT}${path}`, {
        headers: { Accept: "application/json" },
        referrerPolicy: "strict-origin-when-cross-origin",
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error(`Location search failed (HTTP ${response.status}).`);
      }
      return await response.json();
    } catch (requestError) {
      if (requestError.name === "AbortError") {
        throw new Error("Location lookup timed out. Try again or select the map point.");
      }
      throw requestError;
    } finally {
      globalThis.clearTimeout(timeoutId);
    }
  });
  queuedRequests = request.then(
    () => undefined,
    () => undefined,
  );
  return request;
}

export async function searchPickupLocations(query) {
  if (typeof query !== "string" || query.trim().length < 3) {
    throw new Error("Enter at least 3 characters to search for a place.");
  }

  const params = new URLSearchParams({
    addressdetails: "1",
    format: "jsonv2",
    limit: "5",
    q: query.trim(),
  });
  const results = await requestNominatim(`/search?${params.toString()}`);
  if (!Array.isArray(results)) {
    throw new Error("The location service returned an invalid response.");
  }
  return results.map(makeLocationSelection);
}

export async function reverseLookupPickupLocation(latitude, longitude) {
  if (!hasValidCoordinates(latitude, longitude)) {
    throw new Error("Select a valid map point.");
  }

  const params = new URLSearchParams({
    addressdetails: "1",
    format: "jsonv2",
    lat: String(latitude),
    lon: String(longitude),
  });
  const result = await requestNominatim(`/reverse?${params.toString()}`);
  return makeLocationSelection({
    ...result,
    lat: latitude,
    lon: longitude,
  });
}
