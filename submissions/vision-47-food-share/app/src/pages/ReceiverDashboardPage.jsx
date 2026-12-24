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
  pending: "bg-butter text-ink",
  accepted: "bg-lime text-ink",
  ready_for_pickup: "bg-lime text-ink",
  rejected: "bg-ivory border border-ink/15 text-ink/70",
  withdrawn: "bg-ivory border border-ink/15 text-ink/70",
  completed: "bg-ink text-ivory",
  missed: "bg-tomato text-white",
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
    <section className="mx-auto max-w-7xl px-5 py-8 md:px-12 lg:py-12">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="inline-flex rounded-full bg-peach px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-ink">
            Receiver workspace
          </p>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
            Welcome, {profile?.full_name ?? "FoodShare receiver"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink/75">
            Find community food donations and keep track of every request in one place.
          </p>
        </div>
        <Link
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-tomato px-6 py-3 text-sm font-semibold text-white transition hover:bg-ink"
          to="/donations"
        >
          Browse available food
        </Link>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-3">
        <div className="rounded-[1.5rem] bg-butter p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-ink/70">Total requests</p>
          <p className="mt-2 font-display text-4xl font-extrabold text-ink">{requests.length}</p>
        </div>
        <div className="rounded-[1.5rem] bg-peach p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-ink/70">Awaiting donor</p>
          <p className="mt-2 font-display text-4xl font-extrabold text-ink">{pendingCount}</p>
        </div>
        <div className="rounded-[1.5rem] bg-lime p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-ink/70">In progress</p>
          <p className="mt-2 font-display text-4xl font-extrabold text-ink">{acceptedCount}</p>
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-2xl border border-tomato bg-peach/40 p-4 text-sm font-semibold text-ink" role="alert">
          <p>{error}</p>
          <button
            className="mt-3 rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-ivory"
            onClick={() => void refreshRequests().catch((retryError) => setError(retryError.message))}
            type="button"
          >
            Try again
          </button>
        </div>
      )}

      <section aria-labelledby="request-history-heading" className="mt-10">
        <h2
          className="font-display text-3xl font-extrabold tracking-tight text-ink"
          id="request-history-heading"
        >
          Request history
        </h2>
        {loading ? (
          <p className="mt-4 rounded-[2rem] border border-ink/10 bg-white p-8 text-sm font-medium text-ink/75" role="status">
            Loading your request history…
          </p>
        ) : requests.length === 0 ? (
          <div className="mt-4 rounded-[2rem] border-2 border-dashed border-ink/20 bg-white p-10 text-center">
            <p className="font-display text-2xl font-extrabold text-ink">
              You have not requested any food yet
            </p>
            <p className="mt-2 text-sm text-ink/70">
              Browse active donations to find food shared by your community.
            </p>
            <Link
              className="mt-5 inline-flex rounded-full bg-ink px-6 py-3 text-sm font-semibold text-ivory transition hover:bg-tomato"
              to="/donations"
            >
              Browse donations
            </Link>
          </div>
        ) : (
          <ul className="mt-5 space-y-4">
            {requests.map((request) => {
              const donation = request.donation;
              return (
                <li
                  className="rounded-[2rem] border border-ink/10 bg-white p-6 shadow-sm"
                  key={request.id}
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="font-display text-2xl font-extrabold text-ink">
                          {donation?.title ?? "Donation listing no longer available"}
                        </h3>
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClasses[request.status] ?? "bg-ivory text-ink"}`}>
                          {statusLabels[request.status] ?? request.status}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-semibold text-tomato">
                        Requested {request.requested_quantity} {donation?.unit ?? "units"}
                        {donation?.pickup_area ? ` · ${donation.pickup_area}` : ""}
                      </p>
                      <p className="mt-1 text-xs text-ink/60">
                        Submitted {dateFormatter.format(new Date(request.created_at))}
                      </p>
                      {request.message && (
                        <p className="mt-3 whitespace-pre-line text-sm text-ink/85">{request.message}</p>
                      )}
                      {request.status === "accepted" && donation && (
                        <p className="mt-3 rounded-xl bg-lime/40 px-3 py-2 text-sm font-medium text-ink">
                          Your request was accepted; the donor will mark it ready for pickup. Deadline:{" "}
                          {dateFormatter.format(new Date(donation.pickup_deadline))}.
                        </p>
                      )}
                      {request.status === "ready_for_pickup" && (
                        <p className="mt-3 rounded-xl bg-lime/40 px-3 py-2 text-sm font-medium text-ink">
                          Pickup is ready. Confirm collection after you receive the food.
                        </p>
                      )}
                      {request.status === "ready_for_pickup" && request.receiver_confirmed_at && !request.completed_at && (
                        <p className="mt-3 text-sm font-medium text-ink/80">
                          You confirmed collection; waiting for the donor to confirm completion.
                        </p>
                      )}
                      {request.status === "ready_for_pickup" && request.donor_confirmed_at && !request.receiver_confirmed_at && (
                        <p className="mt-3 text-sm font-medium text-ink/80">
                          The donor confirmed pickup; please confirm after you collect the food.
                        </p>
                      )}
                      {request.status === "completed" && (
                        <p className="mt-3 text-sm font-medium text-ink/80">
                          Pickup has been confirmed by both you and the donor.
                        </p>
                      )}
                      {["accepted", "ready_for_pickup", "completed"].includes(request.status) && request.privatePickup && (
                        <div className="mt-4 rounded-2xl border border-ink/10 bg-ivory p-4 text-sm text-ink">
                          <p className="font-display text-base font-extrabold">Private pickup details</p>
                          <p className="mt-1">{request.privatePickup.pickup_address}</p>
                          {request.privatePickup.pickup_instructions && (
                            <p className="mt-1 text-ink/75">{request.privatePickup.pickup_instructions}</p>
                          )}
                          {hasValidCoordinates(
                            request.privatePickup.pickup_latitude,
                            request.privatePickup.pickup_longitude,
                          ) && (
                            <div className="mt-4">
                              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink/70">
                                Exact private pickup point
                              </p>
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
                        <p className="mt-3 text-sm text-tomato" role="status">
                          Pickup details could not be loaded: {request.pickupError}
                        </p>
                      )}
                    </div>
                    {request.status === "pending" && (
                      <button
                        className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-full border border-tomato px-5 py-2 text-sm font-semibold text-tomato transition hover:bg-tomato hover:text-white disabled:opacity-60"
                        disabled={updatingRequestId === request.id}
                        onClick={() => void handleCancel(request)}
                        type="button"
                      >
                        {updatingRequestId === request.id ? "Updating…" : "Cancel request"}
                      </button>
                    )}
                    {request.status === "ready_for_pickup" && !request.receiver_confirmed_at && (
                      <button
                        className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-full bg-tomato px-5 py-2 text-sm font-semibold text-white transition hover:bg-ink disabled:opacity-60"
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
