import { useCallback, useEffect, useMemo, useState } from "react";
import DonationCard from "../components/donations/DonationCard.jsx";
import DonationMapView from "../components/donations/DonationMapView.jsx";
import { listAvailableDonations } from "../services/donationService.js";
import { createDonationImageUrl } from "../services/donationImageService.js";
import {
  isDonationEligibleAt,
  sortDonationsByUrgency,
} from "../utils/donationPriority.js";
import { hasValidCoordinates } from "../utils/location.js";

const categories = [
  ["prepared_meals", "Prepared meals"],
  ["fresh_produce", "Fresh produce"],
  ["bakery", "Bakery"],
  ["pantry_staples", "Pantry staples"],
  ["other", "Other"],
];

export default function AvailableDonationsPage() {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageWarning, setImageWarning] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [now, setNow] = useState(() => Date.now());

  const loadDonations = useCallback(async () => {
    setLoading(true);
    setError("");
    setImageWarning("");
    try {
      const records = await listAvailableDonations();
      const previews = await Promise.all(
        records.map(async (donation) => {
          try {
            return {
              ...donation,
              imageUrl: await createDonationImageUrl(donation.image_path),
            };
          } catch {
            setImageWarning("Some food images could not be loaded.");
            return { ...donation, imageUrl: "" };
          }
        }),
      );
      setDonations(previews);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDonations();
  }, [loadDonations]);

  useEffect(() => {
    const timerId = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timerId);
  }, []);

  const filteredDonations = useMemo(() => {
    const foodQuery = search.trim().toLocaleLowerCase();
    return sortDonationsByUrgency(
      donations.filter(
        (donation) =>
          isDonationEligibleAt(donation, now) &&
          (!foodQuery || donation.title.toLocaleLowerCase().includes(foodQuery)) &&
          (!category || donation.category === category),
      ),
    );
  }, [category, donations, now, search]);

  const activeCount = donations.filter((donation) =>
    isDonationEligibleAt(donation, now),
  ).length;

  return (
    <section className="mx-auto max-w-7xl px-5 pb-20 pt-28 md:px-12 md:pt-32">
      <div>
        <p className="inline-flex rounded-full bg-lime px-4 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-ink">
          FoodShare community
        </p>
        <h1 className="mt-4 font-display text-5xl font-extrabold leading-[0.95] tracking-tight text-ink md:text-7xl">
          Food looking for
          <br />a table.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink/75">
          Browse active food listings sorted by pickup urgency. Exact pickup
          locations are shared only after a request is accepted.
        </p>
      </div>

      <div className="mt-8 space-y-4">
        <label className="block max-w-md">
          <span className="sr-only">Search food</span>
          <input
            className="w-full rounded-xl border border-ink/20 bg-white p-3 text-ink"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search food (e.g. vegetable meals)"
            type="search"
            value={search}
          />
        </label>

        <div
          aria-label="Filter by food category"
          className="flex flex-wrap gap-2"
          role="group"
        >
          <button
            aria-pressed={category === ""}
            className={`rounded-full border border-ink px-5 py-2 text-sm font-semibold transition ${
              category === ""
                ? "bg-ink text-ivory"
                : "bg-ivory text-ink hover:bg-butter"
            }`}
            onClick={() => setCategory("")}
            type="button"
          >
            All categories
          </button>
          {categories.map(([value, label]) => (
            <button
              aria-pressed={category === value}
              className={`rounded-full border border-ink px-5 py-2 text-sm font-semibold transition ${
                category === value
                  ? "bg-ink text-ivory"
                  : "bg-ivory text-ink hover:bg-butter"
              }`}
              key={value}
              onClick={() => setCategory(value)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <section className="mt-10" aria-labelledby="donation-map-heading">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2
              className="font-display text-2xl font-extrabold text-ink md:text-3xl"
              id="donation-map-heading"
            >
              Close by, across Pakistan.
            </h2>
            <p className="mt-1 text-xs text-ink/70">
              Public markers are coarse approximations. Exact pickup pins remain
              private until a request is accepted.
            </p>
          </div>
        </div>
        {!error && (
          <div className="overflow-hidden rounded-[2rem] border border-ink/10 shadow-xl">
            <DonationMapView className="h-[26rem]" donations={filteredDonations} />
          </div>
        )}
        {!loading &&
          filteredDonations.every(
            (donation) =>
              !hasValidCoordinates(donation.latitude, donation.longitude),
          ) && (
            <p className="mt-2 text-xs text-ink/60" role="status">
              No map markers are available for these results yet.
            </p>
          )}
      </section>

      {error && (
        <div
          className="mt-6 rounded-[1.5rem] border border-tomato bg-peach/40 p-5 text-sm text-ink"
          role="alert"
        >
          <p className="font-semibold">{error}</p>
          <button
            className="mt-3 rounded-full bg-ink px-5 py-2 text-xs font-semibold text-ivory"
            onClick={() => void loadDonations()}
            type="button"
          >
            Try again
          </button>
        </div>
      )}
      {imageWarning && (
        <p
          className="mt-4 rounded-2xl border border-ink/15 bg-butter/50 p-4 text-sm text-ink"
          role="status"
        >
          {imageWarning}
        </p>
      )}
      {!loading && !error && filteredDonations.length > 0 && (
        <p className="mt-6 text-xs leading-5 text-ink/75" role="note">
          Food safety is not verified by FoodShare. Check the donor-provided
          preparation and storage details and inspect food before use.
        </p>
      )}

      {loading ? (
        <p
          className="mt-6 rounded-[2rem] border border-ink/10 bg-white p-8 text-sm font-medium text-ink/75"
          role="status"
        >
          Loading available donations…
        </p>
      ) : error ? null : filteredDonations.length === 0 ? (
        <div className="mt-6 rounded-[2rem] border-2 border-dashed border-ink/20 bg-white p-10 text-center">
          <p className="font-display text-2xl font-extrabold text-ink">
            {activeCount
              ? "No donations match these filters"
              : "No active donations right now"}
          </p>
          <p className="mt-2 text-sm text-ink/70">
            {activeCount
              ? "Try another food name or category."
              : "Please check again later; new listings appear here when donors share food."}
          </p>
        </div>
      ) : (
        <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDonations.map((donation) => (
            <DonationCard
              donation={donation}
              imageUrl={donation.imageUrl}
              key={donation.id}
              now={now}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
