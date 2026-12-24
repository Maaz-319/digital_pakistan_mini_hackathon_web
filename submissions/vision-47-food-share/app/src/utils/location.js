export function hasValidCoordinates(latitude, longitude) {
  if (
    latitude === null ||
    latitude === undefined ||
    longitude === null ||
    longitude === undefined ||
    latitude === "" ||
    longitude === ""
  ) {
    return false;
  }

  const lat = Number(latitude);
  const lon = Number(longitude);
  return (
    Number.isFinite(lat) &&
    lat >= -90 &&
    lat <= 90 &&
    Number.isFinite(lon) &&
    lon >= -180 &&
    lon <= 180
  );
}

export function toApproximatePublicCoordinates(latitude, longitude) {
  if (!hasValidCoordinates(latitude, longitude)) {
    return null;
  }

  return {
    latitude: Number(Number(latitude).toFixed(1)),
    longitude: Number(Number(longitude).toFixed(1)),
  };
}
