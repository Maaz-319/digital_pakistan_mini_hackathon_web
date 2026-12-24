import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import DonorDonationForm from "../components/donations/DonorDonationForm.jsx";
import {
  createDonorDonation,
  editDonorDonation,
  getMyDonationById,
} from "../services/donationService.js";
import { getPrivatePickupDetails } from "../services/donationPrivateDetailsService.js";

const emptyValues = {
  title: "",
  description: "",
  category: "",
  quantity: "",
  unit: "",
  preparedAt: "",
  expiresAt: "",
  pickupDeadline: "",
  pickupArea: "",
  latitude: "",
  longitude: "",
  storageConditions: "",
  allergensText: "",
  allergensDeclared: false,
  foodSafetyConfirmed: false,
  privatePickup: {
    pickupAddress: "",
    pickupInstructions: "",
    latitude: "",
    longitude: "",
  },
};

function toLocalDateTime(value) {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) {
    return "";
  }
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
}

function valuesFromDonation(donation, privateDetails) {
  return {
    title: donation.title,
    description: donation.description ?? "",
    category: donation.category,
    quantity: String(donation.quantity),
    unit: donation.unit,
    preparedAt: toLocalDateTime(donation.prepared_at),
    expiresAt: toLocalDateTime(donation.expires_at),
    pickupDeadline: toLocalDateTime(donation.pickup_deadline),
    pickupArea: donation.pickup_area,
    latitude: donation.latitude ?? "",
    longitude: donation.longitude ?? "",
    storageConditions: donation.storage_conditions,
    allergensText: (donation.allergens ?? []).join("\n"),
    allergensDeclared: donation.allergens_declared,
    foodSafetyConfirmed: donation.food_safety_confirmed,
    privatePickup: {
      pickupAddress: privateDetails?.pickup_address ?? "",
      pickupInstructions: privateDetails?.pickup_instructions ?? "",
      latitude: privateDetails?.pickup_latitude ?? "",
      longitude: privateDetails?.pickup_longitude ?? "",
    },
  };
}

export default function DonorDonationFormPage() {
  const { donationId } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(donationId);
  const [values, setValues] = useState(emptyValues);
  const [loading, setLoading] = useState(isEditing);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!isEditing) {
      return undefined;
    }

    let active = true;
    async function loadDonation() {
      try {
        const donation = await getMyDonationById(donationId);
        if (!donation) {
          throw new Error("This donation could not be found in your account.");
        }
        const privateDetails = await getPrivatePickupDetails(donationId);
        if (active) {
          setValues(valuesFromDonation(donation, privateDetails));
        }
      } catch (error) {
        if (active) {
          setLoadError(error.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    loadDonation();
    return () => {
      active = false;
    };
  }, [donationId, isEditing]);

  async function handleSubmit(input, imageFile) {
    if (isEditing) {
      await editDonorDonation(donationId, input, imageFile);
    } else {
      await createDonorDonation(input, imageFile);
    }
    navigate("/donor/dashboard", {
      replace: true,
      state: {
        success: isEditing
          ? "Donation updated and republished."
          : "Your donation is now published.",
      },
    });
  }

  return (
    <section className="mx-auto max-w-4xl px-5 py-8 md:px-12 lg:py-12">
      <Link
        className="inline-flex items-center rounded-full border border-ink/15 bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:bg-butter"
        to="/donor/dashboard"
      >
        ← Back to donor dashboard
      </Link>
      <div className="mb-6 mt-5">
        <p className="inline-flex rounded-full bg-lime px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-ink">
          Donor workspace
        </p>
        <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
          {isEditing ? "Edit donation" : "Share a food donation"}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-ink/75">
          Add clear food, storage and pickup details. Your exact pickup address stays private.
        </p>
      </div>
      {loadError ? (
        <div className="rounded-[1.5rem] border border-tomato bg-peach/40 p-5 text-sm font-semibold text-ink" role="alert">
          {loadError}
        </div>
      ) : (
        <DonorDonationForm
          initialValue={values}
          isEditing={isEditing}
          loading={loading}
          onSubmit={handleSubmit}
        />
      )}
    </section>
  );
}
