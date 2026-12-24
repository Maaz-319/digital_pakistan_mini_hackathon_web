import { useEffect, useState } from "react";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import {
  reverseLookupPickupLocation,
  searchPickupLocations,
} from "../../services/locationGeocodingService.js";
import { hasValidCoordinates } from "../../utils/location.js";
import {
  OSM_ATTRIBUTION,
  OSM_TILE_URL,
  PAKISTAN_CENTER,
} from "./DonationMapView.jsx";

function MapClickHandler({ disabled, onSelect }) {
  useMapEvents({
    click(event) {
      if (!disabled) {
        void onSelect(event.latlng.lat, event.latlng.lng);
      }
    },
  });
  return null;
}

function CenterSelectedLocation({ position }) {
  const map = useMap();
  const positionKey = position?.join(",");

  useEffect(() => {
    if (position) {
      map.setView(position, 14);
    }
  }, [map, positionKey]);

  return null;
}

function coordinateFallback(latitude, longitude) {
  return {
    latitude,
    longitude,
    address: `Private map pin (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`,
    area: "Approximate pickup area",
  };
}

export default function DonationLocationPicker({
  latitude,
  longitude,
  address,
  onChange,
  onBusyChange,
}) {
  const [query, setQuery] = useState(address ?? "");
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const hasSelection = hasValidCoordinates(latitude, longitude);
  const position = hasSelection ? [Number(latitude), Number(longitude)] : null;

  useEffect(() => {
    setQuery(address ?? "");
  }, [address]);

  useEffect(() => {
    onBusyChange(busy);
  }, [busy, onBusyChange]);

  function selectLocation(selection) {
    setQuery(selection.address);
    setResults([]);
    setError("");
    setStatus("Exact pickup point selected. It is shared only after a request is accepted.");
    onChange(selection);
  }

  async function handleSearch() {
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const matches = await searchPickupLocations(query);
      setResults(matches);
      setStatus(
        matches.length
          ? "Choose the matching place below to set the pickup point."
          : "No matching places found. Try a nearby landmark or neighborhood.",
      );
    } catch (searchError) {
      setError(searchError.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleMapSelection(selectedLatitude, selectedLongitude) {
    setBusy(true);
    setError("");
    setStatus("Looking up the selected map point…");
    try {
      selectLocation(
        await reverseLookupPickupLocation(selectedLatitude, selectedLongitude),
      );
    } catch (lookupError) {
      selectLocation(
        coordinateFallback(selectedLatitude, selectedLongitude),
      );
      setStatus(
        `The map pin was saved, but its written place name could not be looked up: ${lookupError.message}`,
      );
    } finally {
      setBusy(false);
    }
  }

  function handleSearchInputChange(event) {
    const nextQuery = event.target.value;
    setQuery(nextQuery);
    setResults([]);
    setError("");
    setStatus("");
    if (nextQuery !== address) {
      onChange({
        address: nextQuery,
        area: "",
        latitude: "",
        longitude: "",
      });
    }
  }

  function handleUseCurrentLocation() {
    setError("");
    setStatus("");
    if (!navigator.geolocation) {
      setError("Location access is unavailable in this browser. Search for a place or click the map.");
      return;
    }

    setBusy(true);
    setStatus("Getting your current location…");
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          selectLocation(
            await reverseLookupPickupLocation(
              coords.latitude,
              coords.longitude,
            ),
          );
        } catch (lookupError) {
          selectLocation(
            coordinateFallback(coords.latitude, coords.longitude),
          );
          setStatus(
            `Your map pin was saved, but its written place name could not be looked up: ${lookupError.message}`,
          );
        } finally {
          setBusy(false);
        }
      },
      (geolocationError) => {
        setBusy(false);
        setError(
          geolocationError.code === geolocationError.PERMISSION_DENIED
            ? "Location permission was denied. Search for a place or click the map instead."
            : "Could not get your current location. Search for a place or click the map instead.",
        );
      },
      { enableHighAccuracy: false, maximumAge: 60_000, timeout: 10_000 },
    );
  }

  return (
    <div>
      <p className="mb-3 text-xs leading-5 text-slate-600">
        Search for a place, use your current location, or click the map. The exact pin and address stay private until a request is accepted; public listing maps show only a coarse approximate point.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="min-w-0 flex-1 text-sm font-medium text-slate-800">
          Search for a pickup place
          <input
            autoComplete="off"
            className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/20"
            maxLength={200}
            onChange={handleSearchInputChange}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void handleSearch();
              }
            }}
            placeholder="Search a place, street, or landmark"
            type="search"
            value={query}
            disabled={busy}
          />
        </label>
        <button
          className="inline-flex min-h-11 items-center justify-center self-end rounded-full bg-brand-900 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={busy}
          onClick={() => void handleSearch()}
          type="button"
        >
          {busy ? "Searching…" : "Search"}
        </button>
        <button
          className="inline-flex min-h-11 items-center justify-center self-end rounded-full border border-brand-700 px-4 py-2 text-sm font-semibold text-brand-900 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={busy}
          onClick={handleUseCurrentLocation}
          type="button"
        >
          Use current location
        </button>
      </div>
      <p className="mt-2 text-xs text-slate-500">
        Submitted place searches and map-point lookups are sent to OpenStreetMap Nominatim; searches are not sent while typing.
      </p>
      {results.length > 0 && (
        <ul className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {results.map((result, index) => (
            <li key={`${result.latitude},${result.longitude},${index}`}>
              <button
                className="w-full px-4 py-3 text-left text-sm text-slate-800 hover:bg-slate-50"
                onClick={() => selectLocation(result)}
                type="button"
              >
                {result.address}
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="mt-3 text-sm text-red-700" role="alert">{error}</p>}
      {status && <p className="mt-3 text-sm text-slate-600" role="status">{status}</p>}

      <MapContainer
        className="mt-4 h-72 w-full rounded-xl"
        center={position ?? PAKISTAN_CENTER}
        scrollWheelZoom={false}
        zoom={position ? 14 : 5}
      >
        <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILE_URL} />
        <MapClickHandler disabled={busy} onSelect={handleMapSelection} />
        <CenterSelectedLocation position={position} />
        {position && <Marker position={position} />}
      </MapContainer>
    </div>
  );
}
