import { Link } from "react-router-dom";
import { Clock, MapPin } from "lucide-react";
import { getPickupUrgency } from "../../utils/donationPriority.js";
import { Photo } from "../common/MotionPrimitives.jsx";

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
      className={`flex flex-col overflow-hidden rounded-[2rem] border bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl ${
        pickup.approaching
          ? "border-tomato ring-2 ring-tomato/30"
          : "border-ink/10"
      }`}
    >
      <Photo
        alt={`Food image for ${donation.title}`}
        className="h-52 w-full"
        src={imageUrl}
      />

      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex rounded-full bg-butter px-3 py-1 text-xs font-semibold text-ink">
            {formatDonationCategory(donation.category)}
          </span>
          <span
            aria-live="off"
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
              pickup.approaching
                ? "bg-tomato text-white"
                : "bg-lime text-ink"
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            {pickup.approaching
              ? `Urgent · ${pickup.label} left`
              : `${pickup.label} left`}
          </span>
        </div>

        <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-ink">
          {donation.title}
        </h2>
        <p className="mt-1 font-semibold text-tomato">
          {donation.available_quantity} {donation.unit} available
        </p>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-ink/75">
          {donation.description || "Fresh surplus food shared with the community."}
        </p>

        <dl className="mt-4 space-y-1.5 border-t border-ink/10 pt-4 text-sm text-ink/80">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-tomato" />
            <span>
              <dt className="sr-only">Pickup area</dt>
              <dd>{donation.pickup_area}</dd>
            </span>
          </div>
          <div>
            <dt className="inline font-semibold text-ink">Pickup by: </dt>
            <dd className="inline">
              {dateFormatter.format(new Date(donation.pickup_deadline))}
            </dd>
          </div>
          <div>
            <dt className="inline font-semibold text-ink">Prepared: </dt>
            <dd className="inline">
              {dateFormatter.format(new Date(donation.prepared_at))}
            </dd>
          </div>
          <div>
            <dt className="inline font-semibold text-ink">Storage: </dt>
            <dd className="inline">{donation.storage_conditions}</dd>
          </div>
        </dl>

        <p className="mt-4 rounded-2xl bg-butter/40 p-3 text-xs leading-5 text-ink/90">
          Safety warning: donor-provided details are not verified; inspect food before use.
        </p>

        <Link
          className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-ivory transition hover:bg-tomato"
          to={`/donations/${donation.id}`}
        >
          View details
        </Link>
      </div>
    </li>
  );
}
