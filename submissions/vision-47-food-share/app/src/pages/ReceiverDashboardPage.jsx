import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { DonationLocationMap } from "../components/donations/DonationMapView.jsx";
import {
  cancelDonationRequest,
  confirmDonationPickup,
  listMyDonationRequests,
} from "../services/donationRequestService.js";
import { getPrivatePickupDetails } from "../services/donationPrivateDetailsService.js";
import { hasValidCoordinates } from "../utils/location.js";

const dateFormatter = new Intl.DateTimeFormat("en-PK", {
  dateStyle: "medium",
  timeStyle: "short",
});

const statusLabels = {
  pending: "Awaiting donor",
  accepted: "Accepted",
  ready_for_pickup: "Ready for pickup",
  rejected: "Declined",
  withdrawn: "Canceled by you",
  completed: "Completed",
  missed: "Pickup missed",
};

const statusClasses = {
  pending: "bg-amber-100 text-amber-900",
  accepted: "bg-green-100 text-green-900",
  ready_for_pickup: "bg-green-100 text-green-900",
  rejected: "bg-slate-100 text-slate-700",
  withdrawn: "bg-slate-100 text-slate-700",
  completed: "bg-blue-100 text-blue-900",
  missed: "bg-red-100 text-red-900",
};

export default function ReceiverDashboardPage() {
  const { profile } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingRequestId, setUpdatingRequestId] = useState("");

  const refreshRequests = useCallback(async () => {
    setError("");
    const records = await listMyDonationRequests();
    const detailedRecords = await Promise.all(
      records.map(async (request) => {
        if (!["accepted", "ready_for_pickup", "completed"].includes(request.status)) {
          return request;
        }
        try {
          return {
            ...request,
            privatePickup: await getPrivatePickupDetails(request.donation_id),
          };
        } catch (pickupError) {
          return { ...request, pickupError: pickupError.message };
        }
      }),
    );
    setRequests(detailedRecords);
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        await refreshRequests();
      } catch (loadError) {
        if (active) {
          setError(loadError.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [refreshRequests]);

  async function handleCancel(request) {
    setUpdatingRequestId(request.id);
    setError("");
    try {
      await cancelDonationRequest(request.id);
      await refreshRequests();
    } catch (cancelError) {
      setError(cancelError.message);
    } finally {
      setUpdatingRequestId("");
    }
  }

  async function handleConfirmPickup(request) {
    setUpdatingRequestId(request.id);
    setError("");
    try {
      await confirmDonationPickup(request.id);
      await refreshRequests();
    } catch (confirmError) {
      setError(confirmError.message);
    } finally {
      setUpdatingRequestId("");
    }
  }

  const pendingCount = requests.filter((request) => request.status === "pending").length;
  const acceptedCount = requests.filter((request) =>
    ["accepted", "ready_for_pickup"].includes(request.status),
  ).length;

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">
            Receiver workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Welcome, {profile?.full_name ?? "FoodShare receiver"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Find community food donations and keep track of every request in one place.
          </p>
        </div>
        <Link
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-brand-900 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700"
          to="/donations"
        >
          Browse available food
        </Link>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-600">Total requests</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{requests.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-600">Awaiting donor</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{pendingCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-600">In progress</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{acceptedCount}</p>
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
          <p>{error}</p>
          <button
            className="mt-3 font-semibold underline"
            onClick={() => void refreshRequests().catch((retryError) => setError(retryError.message))}
            type="button"
          >
            Try again
          </button>
        </div>
      )}

      <section aria-labelledby="request-history-heading" className="mt-8">
        <h2 className="text-xl font-semibold text-slate-900" id="request-history-heading">
          Request history
        </h2>
        {loading ? (
          <p className="mt-4 rounded-2xl bg-white p-6 text-sm text-slate-600" role="status">
            Loading your request history…
          </p>
        ) : requests.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="font-semibold text-slate-800">You have not requested any food yet</p>
            <p className="mt-2 text-sm text-slate-600">
              Browse active donations to find food shared by your community.
            </p>
            <Link
              className="mt-5 inline-flex rounded-full border border-brand-700 px-5 py-2.5 text-sm font-semibold text-brand-900 hover:bg-brand-50"
              to="/donations"
            >
              Browse donations
            </Link>
          </div>
        ) : (
          <ul className="mt-4 space-y-4">
            {requests.map((request) => {
              const donation = request.donation;
              return (
                <li className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" key={request.id}>
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="text-lg font-semibold text-slate-900">
                          {donation?.title ?? "Donation listing no longer available"}
                        </h3>
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClasses[request.status] ?? "bg-slate-100 text-slate-700"}`}>
                          {statusLabels[request.status] ?? request.status}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-600">
                        Requested {request.requested_quantity} {donation?.unit ?? "units"}
                        {donation?.pickup_area ? ` · ${donation.pickup_area}` : ""}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Submitted {dateFormatter.format(new Date(request.created_at))}
                      </p>
                      {request.message && (
                        <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{request.message}</p>
                      )}
                      {request.status === "accepted" && donation && (
                        <p className="mt-3 text-sm text-green-800">
                          Your request was accepted; the donor will mark it ready for pickup. Deadline:{" "}
                          {dateFormatter.format(new Date(donation.pickup_deadline))}.
                        </p>
                      )}
                      {request.status === "ready_for_pickup" && (
                        <p className="mt-3 text-sm text-green-800">
                          Pickup is ready. Confirm collection after you receive the food.
                        </p>
                      )}
                      {request.status === "ready_for_pickup" && request.receiver_confirmed_at && !request.completed_at && (
                        <p className="mt-3 text-sm text-green-800">
                          You confirmed collection; waiting for the donor to confirm completion.
                        </p>
                      )}
                      {request.status === "ready_for_pickup" && request.donor_confirmed_at && !request.receiver_confirmed_at && (
                        <p className="mt-3 text-sm text-green-800">
                          The donor confirmed pickup; please confirm after you collect the food.
                        </p>
                      )}
                      {request.status === "completed" && (
                        <p className="mt-3 text-sm text-green-800">
                          Pickup has been confirmed by both you and the donor.
                        </p>
                      )}
                      {["accepted", "ready_for_pickup", "completed"].includes(request.status) && request.privatePickup && (
                        <div className="mt-4 rounded-xl bg-green-50 p-4 text-sm text-green-950">
                          <p className="font-semibold">Private pickup details</p>
                          <p className="mt-1">{request.privatePickup.pickup_address}</p>
                          {request.privatePickup.pickup_instructions && (
                            <p className="mt-1">{request.privatePickup.pickup_instructions}</p>
                          )}
                          {hasValidCoordinates(
                            request.privatePickup.pickup_latitude,
                            request.privatePickup.pickup_longitude,
                          ) && (
                            <div className="mt-4">
                              <p className="mb-2 font-semibold">Exact private pickup point</p>
                              <DonationLocationMap
                                className="h-56"
                                latitude={request.privatePickup.pickup_latitude}
                                longitude={request.privatePickup.pickup_longitude}
                                pickupArea={request.privatePickup.pickup_address}
                                title={request.donation?.title ?? "Pickup point"}
                                zoom={14}
                              />
                            </div>
                          )}
                        </div>
                      )}
                      {["accepted", "ready_for_pickup", "completed"].includes(request.status) && request.pickupError && (
                        <p className="mt-3 text-sm text-amber-800" role="status">
                          Pickup details could not be loaded: {request.pickupError}
                        </p>
                      )}
                    </div>
                    {request.status === "pending" && (
                      <button
                        className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-full border border-red-300 px-4 py-2 text-sm font-semibold text-red-800 hover:bg-red-50 disabled:opacity-60"
                        disabled={updatingRequestId === request.id}
                        onClick={() => void handleCancel(request)}
                        type="button"
                      >
                        {updatingRequestId === request.id ? "Updating…" : "Cancel request"}
                      </button>
                    )}
                    {request.status === "ready_for_pickup" && !request.receiver_confirmed_at && (
                      <button
                        className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-full bg-brand-900 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                        disabled={updatingRequestId === request.id}
                        onClick={() => void handleConfirmPickup(request)}
                        type="button"
                      >
                        {updatingRequestId === request.id ? "Confirming…" : "Confirm collection"}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </section>
  );
}
