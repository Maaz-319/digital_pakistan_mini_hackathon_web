import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { createDonationImageUrl } from "../services/donationImageService.js";
import {
  cancelDonation,
  listMyDonations,
} from "../services/donationService.js";
import {
  acceptDonationRequest,
  confirmDonationPickup,
  listRequestsForMyDonations,
  markDonationRequestReady,
  rejectDonationRequest,
} from "../services/donationRequestService.js";

const dateFormatter = new Intl.DateTimeFormat("en-PK", {
  dateStyle: "medium",
  timeStyle: "short",
});

function getDonationStatus(donation) {
  if (donation.status !== "available") {
    return donation.status.charAt(0).toUpperCase() + donation.status.slice(1);
  }
  if (
    new Date(donation.pickup_deadline).getTime() <= Date.now() ||
    new Date(donation.expires_at).getTime() <= Date.now()
  ) {
    return "Expired";
  }
  return donation.is_published ? "Published" : "Draft (not public)";
}

function isEditable(donation) {
  return (
    donation.status === "available" &&
    new Date(donation.pickup_deadline).getTime() > Date.now() &&
    new Date(donation.expires_at).getTime() > Date.now()
  );
}

const requestStatusLabels = {
  pending: "Awaiting your decision",
  accepted: "Accepted",
  ready_for_pickup: "Ready for pickup",
  rejected: "Rejected",
  withdrawn: "Canceled by receiver",
  completed: "Pickup completed",
  missed: "Pickup missed",
};

export default function DonorDashboardPage() {
  const { profile } = useAuth();
  const location = useLocation();
  const [donations, setDonations] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageWarning, setImageWarning] = useState("");
  const [removingId, setRemovingId] = useState("");
  const [updatingRequestId, setUpdatingRequestId] = useState("");

  const refreshDonations = useCallback(async () => {
    setError("");
    setImageWarning("");
    const [records, requestRecords] = await Promise.all([
      listMyDonations(),
      listRequestsForMyDonations(),
    ]);
    const previews = await Promise.all(
      records.map(async (donation) => {
        if (!donation.image_path) {
          return { ...donation, imageUrl: "" };
        }
        try {
          return {
            ...donation,
            imageUrl: await createDonationImageUrl(donation.image_path),
          };
        } catch {
          setImageWarning("One or more private image previews could not be loaded.");
          return { ...donation, imageUrl: "" };
        }
      }),
    );
    setDonations(previews);
    setRequests(requestRecords);
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        await refreshDonations();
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
    load();
    return () => {
      active = false;
    };
  }, [refreshDonations]);

  async function handleRemove(donation) {
    const confirmed = window.confirm(
      `Remove "${donation.title}"? It will no longer be publicly available. This cannot be undone.`,
    );
    if (!confirmed) {
      return;
    }
    setRemovingId(donation.id);
    setError("");
    try {
      await cancelDonation(donation.id);
      await refreshDonations();
    } catch (removeError) {
      setError(removeError.message);
    } finally {
      setRemovingId("");
    }
  }

  async function handleRequestAction(request, action) {
    setUpdatingRequestId(request.id);
    setError("");
    try {
      await action(request.id);
      await refreshDonations();
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setUpdatingRequestId("");
    }
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">
            Donor workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Welcome, {profile?.full_name ?? "FoodShare donor"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Manage your food listings and keep pickup, storage and safety details current.
          </p>
        </div>
        <Link
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-brand-900 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700 focus:ring-offset-2"
          to="/donor/donations/new"
        >
          Share a donation
        </Link>
      </div>

      {location.state?.success && (
        <p className="mt-6 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800" role="status">
          {location.state.success}
        </p>
      )}
      {error && (
        <p className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}
      {imageWarning && (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="status">
          {imageWarning}
        </p>
      )}

      <div className="mt-8">
        <h2 className="text-xl font-semibold text-slate-900">Your donations</h2>
        {loading ? (
          <p className="mt-4 rounded-2xl bg-white p-6 text-sm text-slate-600" role="status">
            Loading your donations…
          </p>
        ) : donations.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="font-semibold text-slate-800">No donations yet</p>
            <p className="mt-2 text-sm text-slate-600">
              When you share surplus food, its status and details will appear here.
            </p>
            <Link
              className="mt-5 inline-flex rounded-full border border-brand-700 px-5 py-2.5 text-sm font-semibold text-brand-900 hover:bg-brand-50"
              to="/donor/donations/new"
            >
              Create your first listing
            </Link>
          </div>
        ) : (
          <ul className="mt-4 grid gap-5 lg:grid-cols-2">
            {donations.map((donation) => {
              const editable = isEditable(donation);
              const incomingRequests = requests.filter(
                (request) => request.donation_id === donation.id,
              );
              return (
                <li
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                  key={donation.id}
                >
                  <div className="grid sm:grid-cols-[10rem_1fr]">
                    {donation.imageUrl ? (
                      <img
                        alt={`Food image for ${donation.title}`}
                        className="h-40 w-full object-cover sm:h-full"
                        src={donation.imageUrl}
                      />
                    ) : (
                      <div
                        aria-label="No image available"
                        className="flex min-h-32 items-center justify-center bg-slate-100 px-4 text-sm text-slate-500"
                        role="img"
                      >
                        No food image
                      </div>
                    )}
                    <div className="min-w-0 p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <h3 className="text-lg font-semibold text-slate-900">{donation.title}</h3>
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                          {getDonationStatus(donation)}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-600">
                        {Math.max(
                          0,
                          Number(
                            (
                              Number(donation.quantity) -
                              Number(donation.fulfilled_quantity ?? 0)
                            ).toFixed(2),
                          ),
                        )}{" "}
                        {donation.unit} remaining of {donation.quantity} · {donation.pickup_area}
                      </p>
                      <dl className="mt-4 space-y-2 text-xs text-slate-600">
                        <div>
                          <dt className="inline font-semibold text-slate-700">Pickup by: </dt>
                          <dd className="inline">{dateFormatter.format(new Date(donation.pickup_deadline))}</dd>
                        </div>
                        <div>
                          <dt className="inline font-semibold text-slate-700">Expires: </dt>
                          <dd className="inline">{dateFormatter.format(new Date(donation.expires_at))}</dd>
                        </div>
                        <div>
                          <dt className="inline font-semibold text-slate-700">Storage: </dt>
                          <dd className="inline">{donation.storage_conditions || "Not specified"}</dd>
                        </div>
                        <div>
                          <dt className="inline font-semibold text-slate-700">Allergens: </dt>
                          <dd className="inline">
                            {donation.allergens?.length ? donation.allergens.join(", ") : "None declared"}
                          </dd>
                        </div>
                      </dl>
                      <div className="mt-5 flex flex-wrap gap-3">
                        {editable && (
                          <Link
                            className="rounded-full border border-brand-700 px-4 py-2 text-xs font-semibold text-brand-900 hover:bg-brand-50"
                            to={`/donor/donations/${donation.id}/edit`}
                          >
                            Edit
                          </Link>
                        )}
                        {donation.status === "available" && (
                          <button
                            className="rounded-full border border-red-300 px-4 py-2 text-xs font-semibold text-red-800 hover:bg-red-50 disabled:opacity-50"
                            disabled={removingId === donation.id}
                            onClick={() => handleRemove(donation)}
                            type="button"
                          >
                            {removingId === donation.id ? "Removing…" : "Remove"}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                  <section
                    aria-label={`Incoming requests for ${donation.title}`}
                    className="border-t border-slate-200 p-5"
                  >
                    <h4 className="font-semibold text-slate-900">
                      Incoming requests ({incomingRequests.length})
                    </h4>
                    {incomingRequests.length === 0 ? (
                      <p className="mt-2 text-sm text-slate-600">No requests for this listing yet.</p>
                    ) : (
                      <ul className="mt-3 space-y-3">
                        {incomingRequests.map((request) => (
                          <li className="rounded-xl bg-slate-50 p-4" key={request.id}>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-sm font-semibold text-slate-900">
                                {request.requested_quantity} {donation.unit} requested
                              </p>
                              <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700">
                                {requestStatusLabels[request.status] ?? request.status}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-500">
                              Submitted {dateFormatter.format(new Date(request.created_at))}
                            </p>
                            {request.message && (
                              <p className="mt-3 whitespace-pre-line text-sm text-slate-700">
                                {request.message}
                              </p>
                            )}
                            {request.status === "ready_for_pickup" && request.donor_confirmed_at && (
                              <p className="mt-2 text-xs text-green-800">
                                You confirmed pickup; waiting for the receiver to confirm collection.
                              </p>
                            )}
                            <div className="mt-3 flex flex-wrap gap-2">
                              {request.status === "pending" && (
                                <>
                                  <button
                                    className="rounded-full bg-brand-900 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                                    disabled={updatingRequestId === request.id}
                                    onClick={() => void handleRequestAction(request, acceptDonationRequest)}
                                    type="button"
                                  >
                                    {updatingRequestId === request.id ? "Updating…" : "Accept"}
                                  </button>
                                  <button
                                    className="rounded-full border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-white disabled:opacity-60"
                                    disabled={updatingRequestId === request.id}
                                    onClick={() => void handleRequestAction(request, rejectDonationRequest)}
                                    type="button"
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                              {request.status === "accepted" && (
                                <button
                                  className="rounded-full bg-brand-900 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                                  disabled={updatingRequestId === request.id}
                                  onClick={() => void handleRequestAction(request, markDonationRequestReady)}
                                  type="button"
                                >
                                  {updatingRequestId === request.id ? "Updating…" : "Mark ready for pickup"}
                                </button>
                              )}
                              {request.status === "ready_for_pickup" && !request.donor_confirmed_at && (
                                <button
                                  className="rounded-full bg-brand-900 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                                  disabled={updatingRequestId === request.id}
                                  onClick={() => void handleRequestAction(request, confirmDonationPickup)}
                                  type="button"
                                >
                                  {updatingRequestId === request.id ? "Confirming…" : "Confirm completed pickup"}
                                </button>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
