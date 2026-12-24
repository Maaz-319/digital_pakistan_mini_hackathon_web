import { useEffect, useState } from "react";
import {
  validateDonationInput,
  validatePrivatePickupDetails,
} from "../../utils/donationValidation.js";
import { validateDonationImage } from "../../utils/storageValidation.js";
import { toApproximatePublicCoordinates } from "../../utils/location.js";
import DonationLocationPicker from "./DonationLocationPicker.jsx";

const categories = [
  ["prepared_meals", "Prepared meals"],
  ["fresh_produce", "Fresh produce"],
  ["bakery", "Bakery"],
  ["pantry_staples", "Pantry staples"],
  ["other", "Other"],
];

const inputClass =
  "mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/20";
const labelClass = "block text-sm font-medium text-slate-800";

function Field({ label, error, children, hint }) {
  return (
    <label className={labelClass}>
      {label}
      {children}
      {hint && <span className="mt-1 block text-xs font-normal text-slate-500">{hint}</span>}
      {error && <span className="mt-1 block text-xs font-medium text-red-700" role="alert">{error}</span>}
    </label>
  );
}

export default function DonorDonationForm({
  initialValue,
  isEditing = false,
  loading = false,
  onSubmit,
}) {
  const [values, setValues] = useState(initialValue);
  const [imageFile, setImageFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [locationBusy, setLocationBusy] = useState(false);

  useEffect(() => {
    setValues(initialValue);
  }, [initialValue]);

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const donationErrors = validateDonationInput({
      ...values,
      allergens: values.allergensText
        .split(/\r?\n/)
        .map((item) => item.trim())
        .filter(Boolean),
    });
    const pickupErrors = validatePrivatePickupDetails(values.privatePickup);
    const imageErrors = imageFile
      ? validateDonationImage(imageFile)
      : isEditing
        ? {}
        : { file: "Choose a food image to publish this donation." };
    const nextErrors = {
      ...donationErrors,
      ...pickupErrors,
      ...imageErrors,
    };
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSaving(true);
    try {
      const input = {
        ...values,
        allergens: values.allergensText
          .split(/\r?\n/)
          .map((item) => item.trim())
          .filter(Boolean),
        preparedAt: new Date(values.preparedAt).toISOString(),
        expiresAt: new Date(values.expiresAt).toISOString(),
        pickupDeadline: new Date(values.pickupDeadline).toISOString(),
      };
      await onSubmit(input, imageFile);
    } catch (error) {
      setErrors((current) => ({ ...current, form: error.message }));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <p className="rounded-2xl bg-white p-6 text-sm text-slate-600" role="status">
        Loading donation…
      </p>
    );
  }

  return (
    <form
      className="space-y-8 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
      noValidate
      onSubmit={handleSubmit}
    >
      {errors.form && (
        <p
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          role="alert"
        >
          {errors.form}
        </p>
      )}

      <section aria-labelledby="food-details-heading">
        <h2 className="text-lg font-semibold text-slate-900" id="food-details-heading">
          Food details
        </h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <Field error={errors.title} label="Food name">
            <input className={inputClass} maxLength={120} onChange={(e) => update("title", e.target.value)} required value={values.title} />
          </Field>
          <Field error={errors.category} label="Category">
            <select className={inputClass} onChange={(e) => update("category", e.target.value)} value={values.category}>
              <option value="">Choose a category</option>
              {categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>
          <Field error={errors.quantity} label="Available quantity">
            <input className={inputClass} inputMode="decimal" onChange={(e) => update("quantity", e.target.value)} required value={values.quantity} />
          </Field>
          <Field error={errors.unit} label="Unit (for example: portions, kg, boxes)">
            <input className={inputClass} maxLength={32} onChange={(e) => update("unit", e.target.value)} required value={values.unit} />
          </Field>
          <div className="sm:col-span-2">
            <Field error={errors.description} label="Description" hint="Include useful details about the food. Do not include private pickup instructions here.">
              <textarea className={inputClass} maxLength={2000} onChange={(e) => update("description", e.target.value)} rows={3} value={values.description} />
            </Field>
          </div>
          <Field error={errors.preparedAt} label="Prepared date and time">
            <input className={inputClass} onChange={(e) => update("preparedAt", e.target.value)} required type="datetime-local" value={values.preparedAt} />
          </Field>
          <Field error={errors.expiresAt} label="Food expiry date and time">
            <input className={inputClass} onChange={(e) => update("expiresAt", e.target.value)} required type="datetime-local" value={values.expiresAt} />
          </Field>
          <Field error={errors.pickupDeadline} label="Pickup deadline">
            <input className={inputClass} onChange={(e) => update("pickupDeadline", e.target.value)} required type="datetime-local" value={values.pickupDeadline} />
          </Field>
        </div>
      </section>

      <section aria-labelledby="pickup-location-heading">
        <h2 className="text-lg font-semibold text-slate-900" id="pickup-location-heading">
          One pickup location
        </h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Select the exact pickup point once. The receiver sees its exact pin only after you accept their request.
        </p>
        <div className="mt-5">
          <DonationLocationPicker
            address={values.privatePickup.pickupAddress}
            latitude={values.privatePickup.latitude}
            longitude={values.privatePickup.longitude}
            onBusyChange={setLocationBusy}
            onChange={(selection) => {
              const publicCoordinates = toApproximatePublicCoordinates(
                selection.latitude,
                selection.longitude,
              );
              setValues((current) => ({
                ...current,
                pickupArea: selection.area,
                latitude: publicCoordinates?.latitude ?? "",
                longitude: publicCoordinates?.longitude ?? "",
                privatePickup: {
                  ...current.privatePickup,
                  pickupAddress: selection.address,
                  latitude: selection.latitude,
                  longitude: selection.longitude,
                },
              }));
            }}
          />
          {(errors.location || errors.pickupAddress || errors.pickupArea) && (
            <p className="mt-2 text-xs text-red-700" role="alert">
              {errors.location || errors.pickupAddress || errors.pickupArea}
            </p>
          )}
        </div>
      </section>

      <section aria-labelledby="safety-heading">
        <h2 className="text-lg font-semibold text-slate-900" id="safety-heading">
          Storage and food-safety details
        </h2>
        <div className="mt-5 space-y-5">
          <Field error={errors.storageConditions} label="Storage conditions" hint="Describe how the food has been stored. FoodShare does not verify food safety.">
            <textarea className={inputClass} maxLength={500} onChange={(e) => update("storageConditions", e.target.value)} required rows={2} value={values.storageConditions} />
          </Field>
          <Field error={errors.allergens} label="Known allergens" hint="Enter one per line. Leave empty only if none are known and confirm that below.">
            <textarea className={inputClass} onChange={(e) => update("allergensText", e.target.value)} rows={3} value={values.allergensText} />
          </Field>
          <label className="flex items-start gap-3 text-sm text-slate-700">
            <input checked={values.allergensDeclared} className="mt-1 h-4 w-4 accent-brand-900" onChange={(e) => update("allergensDeclared", e.target.checked)} type="checkbox" />
            <span>I have declared all known allergens, including that none are known if the list is empty.</span>
          </label>
          {errors.allergensDeclared && <p className="text-xs text-red-700" role="alert">{errors.allergensDeclared}</p>}
          <label className="flex items-start gap-3 text-sm text-slate-700">
            <input checked={values.foodSafetyConfirmed} className="mt-1 h-4 w-4 accent-brand-900" onChange={(e) => update("foodSafetyConfirmed", e.target.checked)} type="checkbox" />
            <span>I confirm that this food has been handled and stored safely to the best of my knowledge.</span>
          </label>
          {errors.foodSafetyConfirmed && <p className="text-xs text-red-700" role="alert">{errors.foodSafetyConfirmed}</p>}
        </div>
      </section>

      <section aria-labelledby="pickup-heading">
        <h2 className="text-lg font-semibold text-slate-900" id="pickup-heading">
          Private pickup details
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          The exact location is shared only with eligible participants after you accept a request.
        </p>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <Field error={errors.pickupInstructions} label="Pickup instructions (optional)">
            <textarea className={inputClass} maxLength={1000} onChange={(e) => setValues((current) => ({ ...current, privatePickup: { ...current.privatePickup, pickupInstructions: e.target.value } }))} rows={2} value={values.privatePickup.pickupInstructions} />
          </Field>
        </div>
      </section>

      <section aria-labelledby="image-heading">
        <h2 className="text-lg font-semibold text-slate-900" id="image-heading">
          Food image
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Upload a JPEG, PNG, or WebP image up to 5 MB.
        </p>
        <label className="mt-4 block text-sm font-medium text-slate-800" htmlFor="donation-image">
          Select an image
        </label>
        <input
          accept="image/jpeg,image/png,image/webp"
          className="mt-4 block w-full text-sm text-slate-700 file:mr-4 file:rounded-full file:border-0 file:bg-slate-100 file:px-4 file:py-2 file:font-semibold file:text-slate-800 hover:file:bg-slate-200"
          id="donation-image"
          onChange={(event) => setImageFile(event.target.files?.[0] ?? null)}
          type="file"
        />
        {errors.file && <p className="mt-1 text-xs text-red-700" role="alert">{errors.file}</p>}
        {isEditing && !imageFile && <p className="mt-2 text-xs text-slate-500">Leave this empty to keep the current image.</p>}
      </section>

      <div className="border-t border-slate-200 pt-5">
        <p className="mb-4 text-xs leading-5 text-slate-600">
          A pickup deadline coordinates collection; it does not prove that food is safe. Receivers should inspect food before accepting or serving it.
        </p>
        <button
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-brand-900 px-6 py-3 text-sm font-semibold text-white hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={saving || locationBusy}
          type="submit"
        >
          {saving
            ? "Saving donation…"
            : locationBusy
              ? "Finding pickup location…"
              : isEditing
                ? "Save and republish"
                : "Publish donation"}
        </button>
      </div>
    </form>
  );
}
