import { Link } from "react-router-dom";
import { getPickupUrgency } from "../../utils/donationPriority.js";

const dateFormatter = new Intl.DateTimeFormat("en-PK", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function formatDonationCategory(category) {
  return category
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export default function DonationCard({ donation, imageUrl = "", now = Date.now() }) {
  const pickup = getPickupUrgency(donation.pickup_deadline, now);
  return (
    <li
      className={`overflow-hidden rounded-2xl border bg-white shadow-sm ${
        pickup.approaching ? "border-amber-400 ring-1 ring-amber-200" : "border-slate-200"
      }`}
    >
      {imageUrl ? (
        <img
          alt={`Food image for ${donation.title}`}
          className="h-48 w-full object-cover"
          loading="lazy"
          src={imageUrl}
        />
      ) : (
        <div
          aria-label="No image available"
          className="flex h-48 items-center justify-center bg-slate-100 text-sm text-slate-500"
          role="img"
        >
          Food image unavailable
        </div>
      )}
      <div className="p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">
          {formatDonationCategory(donation.category)}
        </p>
        <p
          aria-live="off"
          className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
            pickup.approaching
              ? "bg-amber-100 text-amber-950"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          {pickup.approaching
            ? `Pickup approaching · ${pickup.label} left`
            : `${pickup.label} left for pickup`}
        </p>
        <h2 className="mt-2 text-xl font-semibold text-slate-900">
          {donation.title}
        </h2>
        <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">
          {donation.description || "Fresh surplus food shared with the community."}
        </p>
        <dl className="mt-4 space-y-2 text-sm text-slate-600">
          <div>
            <dt className="inline font-semibold text-slate-800">Available: </dt>
            <dd className="inline">{donation.available_quantity} {donation.unit}</dd>
          </div>
          <div>
            <dt className="inline font-semibold text-slate-800">Pickup area: </dt>
            <dd className="inline">{donation.pickup_area}</dd>
          </div>
          <div>
            <dt className="inline font-semibold text-slate-800">Pickup by: </dt>
            <dd className="inline">
              {dateFormatter.format(new Date(donation.pickup_deadline))}
            </dd>
          </div>
          <div>
            <dt className="inline font-semibold text-slate-800">Prepared: </dt>
            <dd className="inline">
              {dateFormatter.format(new Date(donation.prepared_at))}
            </dd>
          </div>
          <div>
            <dt className="inline font-semibold text-slate-800">Storage: </dt>
            <dd className="inline">{donation.storage_conditions}</dd>
          </div>
        </dl>
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">
          Safety warning: donor-provided details are not verified; inspect food before use.
        </p>
        <Link
          className="mt-5 inline-flex min-h-10 items-center rounded-full bg-brand-900 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          to={`/donations/${donation.id}`}
        >
          View details
        </Link>
      </div>
    </li>
  );
}
