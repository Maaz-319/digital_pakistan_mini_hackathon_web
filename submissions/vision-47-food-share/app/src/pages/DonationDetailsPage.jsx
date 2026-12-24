import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Clock } from "lucide-react";
import DonationRequestForm from "../components/donations/DonationRequestForm.jsx";
import { DonationLocationMap } from "../components/donations/DonationMapView.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { createDonationImageUrl } from "../services/donationImageService.js";
import { getDonationById } from "../services/donationService.js";
import { formatDonationCategory } from "../components/donations/DonationCard.jsx";
import { Photo } from "../components/common/MotionPrimitives.jsx";
import {
  getPickupUrgency,
  isDonationEligibleAt,
} from "../utils/donationPriority.js";
import { hasValidCoordinates } from "../utils/location.js";

const dateFormatter = new Intl.DateTimeFormat("en-PK", {
  dateStyle: "medium",
  timeStyle: "short",
});

export default function DonationDetailsPage() {
  const { donationId } = useParams();
  const { user, roles, loading: authLoading } = useAuth();
  const [donation, setDonation] = useState(null);
  const [imageUrl, setImageUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageWarning, setImageWarning] = useState("");
  const [now, setNow] = useState(() => Date.now());

  const loadDonation = useCallback(async () => {
    setLoading(true);
    setError("");
    setImageWarning("");
    try {
      const record = await getDonationById(donationId);
      if (!record) {
        setDonation(null);
        return;
      }
      setDonation(record);
      try {
        setImageUrl(await createDonationImageUrl(record.image_path));
      } catch {
        setImageUrl("");
        setImageWarning("The food image could not be loaded.");
      }
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [donationId]);

  useEffect(() => {
    void loadDonation();
  }, [loadDonation]);

  useEffect(() => {
    const timerId = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timerId);
  }, []);

  if (loading) {
    return (
      <section className="mx-auto max-w-6xl px-5 pb-20 pt-28 md:px-12 md:pt-32" role="status">
        <p className="rounded-[2rem] border border-ink/10 bg-white p-8 text-sm font-medium text-ink/75">
          Loading donation details…
        </p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="mx-auto max-w-6xl px-5 pb-20 pt-28 md:px-12 md:pt-32">
        <p
          className="rounded-[1.5rem] border border-tomato bg-peach/40 p-5 text-sm font-semibold text-ink"
          role="alert"
        >
          {error}
        </p>
        <button
          className="mt-4 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-ivory"
          onClick={() => void loadDonation()}
          type="button"
        >
          Try again
        </button>
      </section>
    );
  }

  if (!donation || !isDonationEligibleAt(donation, now)) {
    return (
      <section className="mx-auto max-w-6xl px-5 pb-20 pt-28 md:px-12 md:pt-32">
        <div className="rounded-[2rem] border-2 border-dashed border-ink/20 bg-white p-10 text-center">
          <h1 className="font-display text-3xl font-extrabold text-ink">
            This donation is no longer available
          </h1>
          <p className="mt-2 text-sm text-ink/75">
            {!donation
              ? "It may have expired, been claimed, or been removed by the donor."
              : "Its pickup deadline or food expiry has passed, or no quantity remains."}
          </p>
          <Link
            className="mt-6 inline-flex rounded-full bg-ink px-6 py-3 text-sm font-semibold text-ivory transition hover:bg-tomato"
            to="/donations"
          >
            Browse available donations
          </Link>
        </div>
      </section>
    );
  }

  const pickup = getPickupUrgency(donation.pickup_deadline, now);
  const isReceiver = roles.includes("receiver");
  const hasPublicLocation = hasValidCoordinates(
    donation.latitude,
    donation.longitude,
  );

  return (
    <section className="mx-auto max-w-6xl px-5 pb-20 pt-28 md:px-12 md:pt-32">
      <Link
        className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:bg-butter"
        to="/donations"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to donations
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.8fr)]">
        <article className="overflow-hidden rounded-[2rem] border border-ink/10 bg-white shadow-sm">
          <Photo
            alt={`Food image for ${donation.title}`}
            className="h-72 w-full sm:h-96"
            src={imageUrl}
          />

          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex rounded-full bg-butter px-3.5 py-1 text-xs font-semibold text-ink">
                {formatDonationCategory(donation.category)}
              </span>
              <span
                aria-live="off"
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold ${
                  pickup.approaching
                    ? "bg-tomato text-white"
                    : "bg-lime text-ink"
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                {pickup.approaching
                  ? `Pickup approaching · ${pickup.label} left`
                  : `${pickup.label} left for pickup`}
              </span>
            </div>

            <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-ink">
              {donation.title}
            </h1>
            <p className="mt-4 whitespace-pre-line text-sm leading-7 text-ink/80">
              {donation.description || "The donor has not added a description."}
            </p>
            {imageWarning && (
              <p className="mt-4 text-sm text-tomato" role="status">
                {imageWarning}
              </p>
            )}

            <dl className="mt-7 grid gap-4 border-t border-ink/10 pt-6 sm:grid-cols-2">
              <div className="rounded-2xl bg-ivory p-4">
                <dt className="text-xs font-bold uppercase tracking-wide text-ink/60">
                  Available quantity
                </dt>
                <dd className="mt-1 text-base font-semibold text-ink">
                  {donation.available_quantity} {donation.unit}
                  {donation.available_quantity < Number(donation.quantity) && (
                    <span className="ml-1 text-sm font-normal text-ink/60">
                      (of {donation.quantity} listed)
                    </span>
                  )}
                </dd>
              </div>
              <div className="rounded-2xl bg-ivory p-4">
                <dt className="text-xs font-bold uppercase tracking-wide text-ink/60">
                  Pickup area
                </dt>
                <dd className="mt-1 text-base font-semibold text-ink">
                  {donation.pickup_area}
                </dd>
              </div>
              <div className="rounded-2xl bg-ivory p-4">
                <dt className="text-xs font-bold uppercase tracking-wide text-ink/60">
                  Prepared
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ink">
                  {dateFormatter.format(new Date(donation.prepared_at))}
                </dd>
              </div>
              <div className="rounded-2xl bg-ivory p-4">
                <dt className="text-xs font-bold uppercase tracking-wide text-ink/60">
                  Pickup deadline
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ink">
                  {dateFormatter.format(new Date(donation.pickup_deadline))}
                </dd>
              </div>
              <div className="rounded-2xl bg-ivory p-4">
                <dt className="text-xs font-bold uppercase tracking-wide text-ink/60">
                  Food expires
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ink">
                  {dateFormatter.format(new Date(donation.expires_at))}
                </dd>
              </div>
              <div className="rounded-2xl bg-ivory p-4">
                <dt className="text-xs font-bold uppercase tracking-wide text-ink/60">
                  Storage conditions
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ink">
                  {donation.storage_conditions}
                </dd>
              </div>
              <div className="rounded-2xl bg-ivory p-4 sm:col-span-2">
                <dt className="text-xs font-bold uppercase tracking-wide text-ink/60">
                  Allergens
                </dt>
                <dd className="mt-1 text-sm font-semibold text-ink">
                  {donation.allergens_declared
                    ? donation.allergens?.length
                      ? donation.allergens.join(", ")
                      : "No known allergens declared"
                    : "Not declared"}
                </dd>
              </div>
            </dl>

            <section
              aria-labelledby="approx-location-heading"
              className="mt-7 border-t border-ink/10 pt-6"
            >
              <h2
                className="font-display text-xl font-extrabold text-ink"
                id="approx-location-heading"
              >
                Approximate public pickup location
              </h2>
              <p className="mb-3 mt-1 text-xs leading-5 text-ink/70">
                This is a coarse approximate point for browsing. The exact pickup
                pin is shared only after a request is accepted.
              </p>
              {hasPublicLocation ? (
                <DonationLocationMap
                  latitude={donation.latitude}
                  longitude={donation.longitude}
                  pickupArea={donation.pickup_area}
                  title={donation.title}
                  zoom={8}
                />
              ) : (
                <p className="rounded-2xl bg-ivory p-4 text-sm text-ink/70">
                  No approximate map point was provided. Use the pickup area above.
                </p>
              )}
            </section>

            <p className="mt-6 rounded-2xl bg-butter/50 p-4 text-xs leading-5 text-ink">
              Safety warning: the timer is only for pickup planning and does not
              indicate food safety. FoodShare does not verify safety; review the
              donor-provided preparation and storage information, then inspect
              food before use.
            </p>
          </div>
        </article>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          {authLoading ? (
            <p
              className="rounded-[2rem] border border-ink/10 bg-white p-6 text-sm text-ink/70"
              role="status"
            >
              Checking your account…
            </p>
          ) : isReceiver ? (
            <DonationRequestForm donation={donation} />
          ) : user ? (
            <p className="rounded-[2rem] border border-ink/10 bg-white p-6 text-sm leading-6 text-ink/75">
              Only receiver accounts can request food. You are signed in with a
              different account role.
            </p>
          ) : (
            <div className="rounded-[2rem] border border-ink/10 bg-peach p-6">
              <h2 className="font-display text-2xl font-extrabold text-ink">
                Interested in this donation?
              </h2>
              <p className="mt-2 text-sm leading-6 text-ink/80">
                Sign in with a receiver account to request food.
              </p>
              <Link
                className="mt-5 inline-flex rounded-full bg-ink px-6 py-3 text-sm font-semibold text-ivory transition hover:bg-tomato"
                to="/login"
              >
                Sign in
              </Link>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
