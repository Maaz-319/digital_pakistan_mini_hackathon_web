import test from "node:test";
import assert from "node:assert/strict";
import {
  hasValidCoordinates,
  toApproximatePublicCoordinates,
} from "../src/utils/location.js";
import { searchPickupLocations } from "../src/services/locationGeocodingService.js";

test("validates optional latitude and longitude pairs", () => {
  assert.equal(hasValidCoordinates(24.8607, 67.0011), true);
  assert.equal(hasValidCoordinates("", ""), false);
  assert.equal(hasValidCoordinates(null, null), false);
  assert.equal(hasValidCoordinates(91, 0), false);
  assert.equal(hasValidCoordinates(0, 181), false);
  assert.deepEqual(
    toApproximatePublicCoordinates(24.8607, 67.0011),
    { latitude: 24.9, longitude: 67 },
  );
  assert.equal(toApproximatePublicCoordinates(null, null), null);
});

test("sends a submitted place query to Nominatim and returns a safe selection", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = "";
  let requestOptions;
  globalThis.fetch = async (url, options) => {
    requestedUrl = url;
    requestOptions = options;
    return {
      ok: true,
      json: async () => [
        {
          lat: "24.8607",
          lon: "67.0011",
          display_name: "Gulberg, Karachi",
          address: { suburb: "Gulberg", city: "Karachi" },
        },
      ],
    };
  };

  try {
    const [location] = await searchPickupLocations("Gulberg Karachi");
    assert.match(requestedUrl, /nominatim\.openstreetmap\.org\/search/);
    assert.match(requestedUrl, /q=Gulberg\+Karachi/);
    assert.equal(requestOptions.referrerPolicy, "strict-origin-when-cross-origin");
    assert.deepEqual(location, {
      latitude: 24.8607,
      longitude: 67.0011,
      address: "Gulberg, Karachi",
      area: "Karachi",
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
