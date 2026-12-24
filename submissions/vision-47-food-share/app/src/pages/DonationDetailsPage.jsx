import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import DonationRequestForm from "../components/donations/DonationRequestForm.jsx";
import { DonationLocationMap } from "../components/donations/DonationMapView.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { createDonationImageUrl } from "../services/donationImageService.js";
import { getDonationById } from "../services/donationService.js";
import { formatDonationCategory } from "../components/donations/DonationCard.jsx";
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
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6" role="status">
        <p className="rounded-2xl bg-white p-6 text-sm text-slate-600">Loading donation details…</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">{error}</p>
        <button className="mt-4 font-semibold text-brand-900 underline" onClick={() => void loadDonation()} type="button">
          Try again
        </button>
      </section>
    );
  }

  if (!donation) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <h1 className="text-xl font-semibold text-slate-900">This donation is no longer available</h1>
          <p className="mt-2 text-sm text-slate-600">
            It may have expired, been claimed, or been removed by the donor.
          </p>
          <Link className="mt-5 inline-flex rounded-full bg-brand-900 px-5 py-3 text-sm font-semibold text-white" to="/donations">
            Browse available donations
          </Link>
        </div>
      </section>
    );
  }

  if (!isDonationEligibleAt(donation, now)) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <h1 className="text-xl font-semibold text-slate-900">This donation is no longer available</h1>
          <p className="mt-2 text-sm text-slate-600">
            Its pickup deadline or food expiry has passed, or no quantity remains.
          </p>
          <Link className="mt-5 inline-flex rounded-full bg-brand-900 px-5 py-3 text-sm font-semibold text-white" to="/donations">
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
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      <Link className="text-sm font-semibold text-brand-900 underline" to="/donations">
        Back to donations
      </Link>
      <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(18rem,0.8fr)]">
        <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          {imageUrl ? (
            <img
              alt={`Food image for ${donation.title}`}
              className="max-h-[34rem] w-full object-cover"
              src={imageUrl}
            />
          ) : (
            <div className="flex h-64 items-center justify-center bg-slate-100 text-sm text-slate-500" role="img" aria-label="No image available">
              Food image unavailable
            </div>
          )}
          <div className="p-5 sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">
              {formatDonationCategory(donation.category)}
            </p>
            <p
              aria-live="off"
              className={`mt-3 inline-flex rounded-full px-3 py-1 text-sm font-semibold ${
                pickup.approaching
                  ? "bg-amber-100 text-amber-950"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {pickup.approaching
                ? `Pickup approaching · ${pickup.label} left`
                : `${pickup.label} left for pickup`}
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{donation.title}</h1>
            <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-700">
              {donation.description || "The donor has not added a description."}
            </p>
            {imageWarning && (
              <p className="mt-4 text-sm text-amber-800" role="status">{imageWarning}</p>
            )}
            <dl className="mt-7 grid gap-4 border-t border-slate-200 pt-6 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Available quantity</dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  {donation.available_quantity} {donation.unit}
                  {donation.available_quantity < Number(donation.quantity) && (
                    <span className="ml-1 text-slate-500">
                      (of {donation.quantity} listed)
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Pickup area</dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">{donation.pickup_area}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Prepared</dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">{dateFormatter.format(new Date(donation.prepared_at))}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Pickup deadline</dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">{dateFormatter.format(new Date(donation.pickup_deadline))}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Food expires</dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">{dateFormatter.format(new Date(donation.expires_at))}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Storage conditions</dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">{donation.storage_conditions}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Allergens</dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  {donation.allergens_declared
                    ? donation.allergens?.length ? donation.allergens.join(", ") : "No known allergens declared"
                    : "Not declared"}
                </dd>
              </div>
            </dl>
            <section className="mt-6 border-t border-slate-200 pt-6" aria-labelledby="approx-location-heading">
              <h2 className="text-sm font-semibold text-slate-900" id="approx-location-heading">
                Approximate public pickup location
              </h2>
              <p className="mb-3 mt-1 text-xs leading-5 text-slate-600">
                This is a coarse approximate point for browsing. The exact pickup pin is shared only after a request is accepted.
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
                <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                  No approximate map point was provided. Use the pickup area above.
                </p>
              )}
            </section>
            <p className="mt-6 rounded-xl bg-amber-50 p-4 text-xs leading-5 text-amber-900">
              Safety warning: the timer is only for pickup planning and does not indicate food safety. FoodShare does not verify safety; review the donor-provided preparation and storage information, then inspect food before use.
            </p>
          </div>
        </article>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          {authLoading ? (
            <p className="rounded-2xl bg-white p-5 text-sm text-slate-600" role="status">Checking your account…</p>
          ) : isReceiver ? (
            <DonationRequestForm donation={donation} />
          ) : user ? (
            <p className="rounded-2xl border border-slate-200 bg-white p-5 text-sm leading-6 text-slate-600">
              Only receiver accounts can request food. You are signed in with a different account role.
            </p>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-lg font-semibold text-slate-900">Interested in this donation?</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">Sign in with a receiver account to request food.</p>
              <Link className="mt-4 inline-flex rounded-full bg-brand-900 px-5 py-3 text-sm font-semibold text-white" to="/login">
                Sign in
              </Link>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
