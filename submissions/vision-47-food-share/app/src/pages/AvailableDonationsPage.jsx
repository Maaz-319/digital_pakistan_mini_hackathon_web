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

const inputClass =
  "mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/20";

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
      donations.filter((donation) =>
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
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">
          FoodShare community
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          Available donations
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
          Browse active food listings on the map. Exact pickup locations are shared only after a request is accepted.
        </p>
      </div>

      <div className="mt-7 grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-slate-800">
          Search food
          <input
            className={inputClass}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="e.g. vegetable meals"
            type="search"
            value={search}
          />
        </label>
        <label className="block text-sm font-medium text-slate-800">
          Category
          <select
            className={inputClass}
            onChange={(event) => setCategory(event.target.value)}
            value={category}
          >
            <option value="">All categories</option>
            {categories.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
      </div>

      <section className="mt-6" aria-labelledby="donation-map-heading">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold text-slate-900" id="donation-map-heading">
              Donation map
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Public markers are coarse approximations. Exact pickup pins remain private until a request is accepted.
            </p>
          </div>
        </div>
        {!error && <DonationMapView donations={filteredDonations} />}
        {!loading && filteredDonations.every(
          (donation) => !hasValidCoordinates(donation.latitude, donation.longitude),
        ) && (
          <p className="mt-2 text-xs text-slate-500" role="status">
            No map markers are available for these results yet.
          </p>
        )}
      </section>

      {error && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
          <p>{error}</p>
          <button className="mt-3 font-semibold underline" onClick={() => void loadDonations()} type="button">
            Try again
          </button>
        </div>
      )}
      {imageWarning && (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="status">
          {imageWarning}
        </p>
      )}
      {!loading && !error && filteredDonations.length > 0 && (
        <p className="mt-5 text-xs leading-5 text-amber-900" role="note">
          Food safety is not verified by FoodShare. Check the donor-provided preparation and storage details and inspect food before use.
        </p>
      )}

      {loading ? (
        <p className="mt-6 rounded-2xl bg-white p-6 text-sm text-slate-600" role="status">
          Loading available donations…
        </p>
      ) : error ? null : filteredDonations.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="font-semibold text-slate-800">
            {activeCount ? "No donations match these filters" : "No active donations right now"}
          </p>
          <p className="mt-2 text-sm text-slate-600">
            {activeCount
              ? "Try another food name or category."
              : "Please check again later; new listings appear here when donors share food."}
          </p>
        </div>
      ) : (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
