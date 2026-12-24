import { useEffect } from "react";
import L from "leaflet";
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIconRetina from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import { Link } from "react-router-dom";
import { hasValidCoordinates } from "../../utils/location.js";

L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIconRetina,
  shadowUrl: markerShadow,
});

export const PAKISTAN_CENTER = [30.3753, 69.3451];
export const OSM_TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
export const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>';

const pinTones = ["bg-butter", "bg-peach", "bg-lime", "bg-ivory"];

function createFoodPinIcon(index = 0) {
  const tone = pinTones[index % pinTones.length];
  return L.divIcon({
    className: "",
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -34],
    html: `<div class="w-9 h-9 rounded-full rounded-br-none rotate-45 border-4 border-ink shadow-md ${tone}"></div>`,
  });
}

function FitDonationMarkers({ positions }) {
  const map = useMap();
  const positionsKey = positions.map((point) => point.join(",")).join("|");

  useEffect(() => {
    if (positions.length === 1) {
      map.setView(positions[0], 8);
    } else if (positions.length > 1) {
      map.fitBounds(positions, { padding: [24, 24], maxZoom: 8 });
    }
  }, [map, positionsKey]);

  return null;
}

function hasPublicCoordinates(donation) {
  return hasValidCoordinates(donation.latitude, donation.longitude);
}

export function DonationLocationMap({
  latitude,
  longitude,
  pickupArea,
  title,
  className = "h-64",
  zoom = 13,
}) {
  if (!hasValidCoordinates(latitude, longitude)) return null;
  const position = [Number(latitude), Number(longitude)];

  return (
    <MapContainer
      className={`w-full rounded-[1.5rem] border border-ink/10 ${className}`}
      center={position}
      scrollWheelZoom={false}
      zoom={zoom}
    >
      <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILE_URL} />
      <Marker icon={createFoodPinIcon(0)} position={position}>
        <Popup>
          <strong>{title}</strong>
          {pickupArea && (
            <>
              <br />
              {pickupArea}
            </>
          )}
        </Popup>
      </Marker>
    </MapContainer>
  );
}

export default function DonationMapView({ donations, className = "h-80" }) {
  const mappedDonations = donations.filter(hasPublicCoordinates);
  const positions = mappedDonations.map((donation) => [
    Number(donation.latitude),
    Number(donation.longitude),
  ]);
  const center = positions[0] ?? PAKISTAN_CENTER;

  return (
    <MapContainer
      className={`w-full rounded-[2rem] ${className}`}
      center={center}
      scrollWheelZoom={false}
      zoom={positions.length ? 8 : 5}
    >
      <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILE_URL} />
      <FitDonationMarkers positions={positions} />
      {mappedDonations.map((donation, index) => (
        <Marker
          icon={createFoodPinIcon(index)}
          key={donation.id}
          position={[Number(donation.latitude), Number(donation.longitude)]}
        >
          <Popup>
            <strong>{donation.title}</strong>
            <br />
            {donation.pickup_area}
            <br />
            {donation.available_quantity} {donation.unit} available
            <br />
            <Link to={`/donations/${donation.id}`}>View donation</Link>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
