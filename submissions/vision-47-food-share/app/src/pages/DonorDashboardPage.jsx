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
import { Photo } from "../components/common/MotionPrimitives.jsx";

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

function getStatusBadgeClass(donation) {
  const status = getDonationStatus(donation);
  if (status === "Published") return "bg-lime text-ink";
  if (status === "Expired") return "bg-peach text-ink";
  if (status.startsWith("Draft")) return "bg-butter text-ink";
  return "bg-ivory border border-ink/15 text-ink/75";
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

const requestStatusClasses = {
  pending: "bg-butter text-ink",
  accepted: "bg-lime text-ink",
  ready_for_pickup: "bg-lime text-ink",
  rejected: "bg-ivory border border-ink/15 text-ink/70",
  withdrawn: "bg-ivory border border-ink/15 text-ink/70",
  completed: "bg-ink text-ivory",
  missed: "bg-tomato text-white",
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

  const pendingRequestCount = requests.filter((r) => r.status === "pending").length;
  const activeCount = donations.filter((d) => isEditable(d) && d.is_published).length;

  return (
    <section className="mx-auto max-w-7xl px-5 py-8 md:px-12 lg:py-12">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="inline-flex rounded-full bg-lime px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-ink">
            Donor workspace
          </p>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
            Welcome, {profile?.full_name ?? "FoodShare donor"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink/75">
            Manage your food listings and keep pickup, storage and safety details current.
          </p>
        </div>
        <Link
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-tomato px-6 py-3 text-sm font-semibold text-white transition hover:bg-ink"
          to="/donor/donations/new"
        >
          Share a donation
        </Link>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-3">
        <div className="rounded-[1.5rem] bg-butter p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-ink/70">Total listings</p>
          <p className="mt-2 font-display text-4xl font-extrabold text-ink">{donations.length}</p>
        </div>
        <div className="rounded-[1.5rem] bg-lime p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-ink/70">Active & public</p>
          <p className="mt-2 font-display text-4xl font-extrabold text-ink">{activeCount}</p>
        </div>
        <div className="rounded-[1.5rem] bg-peach p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-ink/70">Pending requests</p>
          <p className="mt-2 font-display text-4xl font-extrabold text-ink">{pendingRequestCount}</p>
        </div>
      </div>

      {location.state?.success && (
        <p className="mt-6 rounded-2xl border border-ink/20 bg-lime/60 p-4 text-sm font-semibold text-ink" role="status">
          {location.state.success}
        </p>
      )}
      {error && (
        <p className="mt-6 rounded-2xl border border-tomato bg-peach/40 p-4 text-sm font-semibold text-ink" role="alert">
          {error}
        </p>
      )}
      {imageWarning && (
        <p className="mt-4 rounded-2xl border border-ink/15 bg-butter/50 p-4 text-sm text-ink" role="status">
          {imageWarning}
        </p>
      )}

      <div className="mt-10">
        <h2 className="font-display text-3xl font-extrabold tracking-tight text-ink">
          Your donations
        </h2>
        {loading ? (
          <p className="mt-4 rounded-[2rem] border border-ink/10 bg-white p-8 text-sm font-medium text-ink/75" role="status">
            Loading your donations…
          </p>
        ) : donations.length === 0 ? (
          <div className="mt-4 rounded-[2rem] border-2 border-dashed border-ink/20 bg-white p-10 text-center">
            <p className="font-display text-2xl font-extrabold text-ink">No donations yet</p>
            <p className="mt-2 text-sm text-ink/70">
              When you share surplus food, its status and details will appear here.
            </p>
            <Link
              className="mt-5 inline-flex rounded-full bg-ink px-6 py-3 text-sm font-semibold text-ivory transition hover:bg-tomato"
              to="/donor/donations/new"
            >
              Create your first listing
            </Link>
          </div>
        ) : (
          <ul className="mt-5 grid gap-6 lg:grid-cols-2">
            {donations.map((donation) => {
              const editable = isEditable(donation);
              const incomingRequests = requests.filter(
                (request) => request.donation_id === donation.id,
              );
              return (
                <li
                  className="overflow-hidden rounded-[2rem] border border-ink/10 bg-white shadow-sm"
                  key={donation.id}
                >
                  <div className="grid sm:grid-cols-[11rem_1fr]">
                    <Photo
                      alt={`Food image for ${donation.title}`}
                      className="h-44 w-full sm:h-full"
                      src={donation.imageUrl}
                    />
                    <div className="min-w-0 p-6">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h3 className="font-display text-2xl font-extrabold text-ink">
                          {donation.title}
                        </h3>
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusBadgeClass(donation)}`}>
                          {getDonationStatus(donation)}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-semibold text-tomato">
                        {Math.max(
                          0,
                          Number(
                            (
                              Number(donation.quantity) -
                              Number(donation.fulfilled_quantity ?? 0)
                            ).toFixed(2),
                          ),
                        )}{" "}
                        {donation.unit} remaining of {donation.quantity}
                      </p>
                      <p className="text-xs font-medium text-ink/70">{donation.pickup_area}</p>
                      <dl className="mt-4 space-y-1.5 text-xs text-ink/75">
                        <div>
                          <dt className="inline font-semibold text-ink">Pickup by: </dt>
                          <dd className="inline">{dateFormatter.format(new Date(donation.pickup_deadline))}</dd>
                        </div>
                        <div>
                          <dt className="inline font-semibold text-ink">Expires: </dt>
                          <dd className="inline">{dateFormatter.format(new Date(donation.expires_at))}</dd>
                        </div>
                        <div>
                          <dt className="inline font-semibold text-ink">Storage: </dt>
                          <dd className="inline">{donation.storage_conditions || "Not specified"}</dd>
                        </div>
                        <div>
                          <dt className="inline font-semibold text-ink">Allergens: </dt>
                          <dd className="inline">
                            {donation.allergens?.length ? donation.allergens.join(", ") : "None declared"}
                          </dd>
                        </div>
                      </dl>
                      <div className="mt-5 flex flex-wrap gap-2.5">
                        {editable && (
                          <Link
                            className="rounded-full bg-ink px-4 py-2 text-xs font-semibold text-ivory transition hover:bg-tomato"
                            to={`/donor/donations/${donation.id}/edit`}
                          >
                            Edit
                          </Link>
                        )}
                        {donation.status === "available" && (
                          <button
                            className="rounded-full border border-tomato px-4 py-2 text-xs font-semibold text-tomato transition hover:bg-tomato hover:text-white disabled:opacity-50"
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
                    className="border-t border-ink/10 bg-ivory/60 p-5"
                  >
                    <h4 className="font-display text-lg font-extrabold text-ink">
                      Incoming requests ({incomingRequests.length})
                    </h4>
                    {incomingRequests.length === 0 ? (
                      <p className="mt-1.5 text-sm text-ink/70">No requests for this listing yet.</p>
                    ) : (
                      <ul className="mt-3 space-y-3">
                        {incomingRequests.map((request) => (
                          <li className="rounded-2xl border border-ink/10 bg-white p-4" key={request.id}>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-sm font-bold text-ink">
                                {request.requested_quantity} {donation.unit} requested
                              </p>
                              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${requestStatusClasses[request.status] ?? "bg-ivory text-ink"}`}>
                                {requestStatusLabels[request.status] ?? request.status}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-ink/60">
                              Submitted {dateFormatter.format(new Date(request.created_at))}
                            </p>
                            {request.message && (
                              <p className="mt-3 whitespace-pre-line text-sm text-ink/85">
                                {request.message}
                              </p>
                            )}
                            {request.status === "ready_for_pickup" && request.donor_confirmed_at && (
                              <p className="mt-2 rounded-xl bg-lime/40 px-3 py-2 text-xs font-medium text-ink">
                                You confirmed pickup; waiting for the receiver to confirm collection.
                              </p>
                            )}
                            <div className="mt-3 flex flex-wrap gap-2">
                              {request.status === "pending" && (
                                <>
                                  <button
                                    className="rounded-full bg-ink px-4 py-2 text-xs font-semibold text-ivory transition hover:bg-tomato disabled:opacity-60"
                                    disabled={updatingRequestId === request.id}
                                    onClick={() => void handleRequestAction(request, acceptDonationRequest)}
                                    type="button"
                                  >
                                    {updatingRequestId === request.id ? "Updating…" : "Accept"}
                                  </button>
                                  <button
                                    className="rounded-full border border-ink/25 bg-white px-4 py-2 text-xs font-semibold text-ink transition hover:bg-peach disabled:opacity-60"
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
                                  className="rounded-full bg-ink px-4 py-2 text-xs font-semibold text-ivory transition hover:bg-tomato disabled:opacity-60"
                                  disabled={updatingRequestId === request.id}
                                  onClick={() => void handleRequestAction(request, markDonationRequestReady)}
                                  type="button"
                                >
                                  {updatingRequestId === request.id ? "Updating…" : "Mark ready for pickup"}
                                </button>
                              )}
                              {request.status === "ready_for_pickup" && !request.donor_confirmed_at && (
                                <button
                                  className="rounded-full bg-tomato px-4 py-2 text-xs font-semibold text-white transition hover:bg-ink disabled:opacity-60"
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
