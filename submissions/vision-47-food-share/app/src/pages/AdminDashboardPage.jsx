import { useCallback, useEffect, useState } from "react";
import { loadAdminDashboard } from "../services/adminDashboardService.js";

const dateFormatter = new Intl.DateTimeFormat("en-PK", {
  dateStyle: "medium",
  timeStyle: "short",
});

const sections = [
  { id: "overview", label: "Overview" },
  { id: "users", label: "Users" },
  { id: "donations", label: "Donations" },
  { id: "requests", label: "Requests" },
  { id: "activity", label: "Activity" },
];

function formatDate(value) {
  return value ? dateFormatter.format(new Date(value)) : "—";
}

function shortId(value) {
  return value ? value.slice(0, 8) : "—";
}

function StatusPill({ children }) {
  return (
    <span className="inline-flex rounded-full bg-butter px-2.5 py-1 text-xs font-semibold capitalize text-ink">
      {children}
    </span>
  );
}

function SectionTitle({ title, count }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="font-display text-2xl font-extrabold text-ink">{title}</h2>
      {typeof count === "number" && (
        <span className="rounded-full bg-ivory px-3 py-1 text-xs font-bold text-ink/70">
          {count} total
        </span>
      )}
    </div>
  );
}

function EmptyState({ children }) {
  return (
    <p className="rounded-2xl bg-ivory p-5 text-sm text-ink/70" role="status">
      {children}
    </p>
  );
}

function MetricCard({ label, value, tone }) {
  return (
    <div className={`rounded-[1.5rem] p-5 ${tone}`}>
      <p className="text-xs font-bold uppercase tracking-wide text-ink/70">{label}</p>
      <p className="mt-2 font-display text-4xl font-extrabold text-ink">{value}</p>
    </div>
  );
}

function UsersTable({ users }) {
  if (users.length === 0) {
    return <EmptyState>No registered accounts yet.</EmptyState>;
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-ink/10">
      <table className="min-w-full divide-y divide-ink/10 text-left text-sm">
        <thead className="bg-ivory text-xs uppercase tracking-wide text-ink/60">
          <tr>
            <th className="px-4 py-3 font-bold">Name</th>
            <th className="px-4 py-3 font-bold">City</th>
            <th className="px-4 py-3 font-bold">Roles</th>
            <th className="px-4 py-3 font-bold">Joined</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink/10 bg-white">
          {users.map((user) => (
            <tr key={user.id}>
              <td className="px-4 py-3 font-semibold text-ink">{user.full_name}</td>
              <td className="px-4 py-3 text-ink/75">{user.city}</td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-1.5">
                  {user.roles.length > 0 ? (
                    user.roles.map((role) => <StatusPill key={role}>{role}</StatusPill>)
                  ) : (
                    <StatusPill>no role</StatusPill>
                  )}
                </div>
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-ink/65">
                {formatDate(user.created_at)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="bg-white px-4 py-3 text-xs text-ink/55">
        Showing the 50 most recently joined accounts.
      </p>
    </div>
  );
}

function DonationsTable({ donations }) {
  if (donations.length === 0) {
    return <EmptyState>No donations have been submitted yet.</EmptyState>;
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-ink/10">
      <table className="min-w-full divide-y divide-ink/10 text-left text-sm">
        <thead className="bg-ivory text-xs uppercase tracking-wide text-ink/60">
          <tr>
            <th className="px-4 py-3 font-bold">Food</th>
            <th className="px-4 py-3 font-bold">Donor ID</th>
            <th className="px-4 py-3 font-bold">Status</th>
            <th className="px-4 py-3 font-bold">Published</th>
            <th className="px-4 py-3 font-bold">Area</th>
            <th className="px-4 py-3 font-bold">Added</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink/10 bg-white">
          {donations.map((donation) => (
            <tr key={donation.id}>
              <td className="px-4 py-3">
                <p className="font-semibold text-ink">{donation.title}</p>
                <p className="mt-1 text-xs capitalize text-ink/55">
                  {donation.category.replaceAll("_", " ")} · {donation.quantity} {donation.unit}
                </p>
              </td>
              <td className="px-4 py-3 font-mono text-xs text-ink/65">
                {shortId(donation.donor_id)}
              </td>
              <td className="px-4 py-3"><StatusPill>{donation.status}</StatusPill></td>
              <td className="px-4 py-3 text-ink/75">
                {donation.is_published ? "Yes" : "No"}
              </td>
              <td className="px-4 py-3 text-ink/75">{donation.pickup_area}</td>
              <td className="whitespace-nowrap px-4 py-3 text-ink/65">
                {formatDate(donation.created_at)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="bg-white px-4 py-3 text-xs text-ink/55">
        Showing the 50 most recently submitted donations.
      </p>
    </div>
  );
}

function RequestsTable({ requests }) {
  if (requests.length === 0) {
    return <EmptyState>No donation requests have been submitted yet.</EmptyState>;
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-ink/10">
      <table className="min-w-full divide-y divide-ink/10 text-left text-sm">
        <thead className="bg-ivory text-xs uppercase tracking-wide text-ink/60">
          <tr>
            <th className="px-4 py-3 font-bold">Donation</th>
            <th className="px-4 py-3 font-bold">Receiver ID</th>
            <th className="px-4 py-3 font-bold">Quantity</th>
            <th className="px-4 py-3 font-bold">Status</th>
            <th className="px-4 py-3 font-bold">Requested</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink/10 bg-white">
          {requests.map((request) => (
            <tr key={request.id}>
              <td className="px-4 py-3 font-semibold text-ink">
                {request.donation?.title ?? "Donation unavailable"}
              </td>
              <td className="px-4 py-3 font-mono text-xs text-ink/65">
                {shortId(request.receiver_id)}
              </td>
              <td className="px-4 py-3 text-ink/75">{request.requested_quantity}</td>
              <td className="px-4 py-3"><StatusPill>{request.status.replaceAll("_", " ")}</StatusPill></td>
              <td className="whitespace-nowrap px-4 py-3 text-ink/65">
                {formatDate(request.created_at)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="bg-white px-4 py-3 text-xs text-ink/55">
        Showing the 50 most recently submitted requests.
      </p>
    </div>
  );
}

function ActivityList({ activity }) {
  if (activity.length === 0) {
    return <EmptyState>No recorded activity yet.</EmptyState>;
  }

  return (
    <ol className="divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-white">
      {activity.slice(0, 50).map((item) => (
        <li className="flex flex-col justify-between gap-2 px-4 py-4 sm:flex-row sm:items-center" key={`${item.source}-${item.id}`}>
          <div>
            <p className="font-semibold capitalize text-ink">{item.description}</p>
            <p className="mt-1 text-xs text-ink/55">
              {item.source === "moderation" ? "Moderation log" : "Donation activity"}
              {item.target_type ? ` · ${item.target_type}` : ""}
              {item.donation_id ? ` · donation ${shortId(item.donation_id)}` : ""}
            </p>
          </div>
          <time className="whitespace-nowrap text-xs text-ink/60" dateTime={item.created_at}>
            {formatDate(item.created_at)}
          </time>
        </li>
      ))}
      <li className="px-4 py-3 text-xs text-ink/55">
        Showing up to the 50 most recent recorded events.
      </li>
    </ol>
  );
}

export default function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [section, setSection] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refreshDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setDashboard(await loadAdminDashboard());
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshDashboard();
  }, [refreshDashboard]);

  return (
    <section className="mx-auto max-w-7xl px-5 py-8 md:px-12 lg:py-12">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="inline-flex rounded-full bg-butter px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-ink">
            Admin workspace
          </p>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
            Admin dashboard
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink/75">
            Review account, donation, request, and recorded activity data. This dashboard is read-only.
          </p>
        </div>
        <button
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-6 py-3 text-sm font-semibold text-ivory transition hover:bg-tomato disabled:cursor-not-allowed disabled:opacity-60"
          disabled={loading}
          onClick={() => void refreshDashboard()}
          type="button"
        >
          {loading ? "Refreshing..." : "Refresh dashboard"}
        </button>
      </div>

      <nav aria-label="Admin dashboard sections" className="mt-7 flex flex-wrap gap-2">
        {sections.map((item) => (
          <button
            aria-current={section === item.id ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              section === item.id
                ? "bg-ink text-ivory"
                : "border border-ink/15 bg-white text-ink hover:bg-peach"
            }`}
            key={item.id}
            onClick={() => setSection(item.id)}
            type="button"
          >
            {item.label}
          </button>
        ))}
      </nav>

      {error && (
        <div className="mt-6 rounded-2xl border border-tomato bg-peach/40 p-5 text-sm font-semibold text-ink" role="alert">
          <p>{error}</p>
          <button
            className="mt-3 underline underline-offset-2"
            onClick={() => void refreshDashboard()}
            type="button"
          >
            Try again
          </button>
        </div>
      )}

      {loading && !dashboard ? (
        <p className="mt-8 rounded-[2rem] border border-ink/10 bg-white p-8 text-sm text-ink/70" role="status">
          Loading admin dashboard...
        </p>
      ) : dashboard ? (
        <div className="mt-8 space-y-6">
          {section === "overview" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard label="Accounts" value={dashboard.counts.users} tone="bg-butter" />
                <MetricCard label="Donations" value={dashboard.counts.donations} tone="bg-lime/70" />
                <MetricCard label="Pending requests" value={dashboard.counts.pendingRequests} tone="bg-peach" />
                <MetricCard label="Recorded activity" value={dashboard.counts.activity} tone="bg-white border border-ink/10" />
              </div>
              <div className="rounded-[2rem] border border-ink/10 bg-white p-5 sm:p-7">
                <SectionTitle title="Recent activity" />
                <div className="mt-5">
                  <ActivityList activity={dashboard.activity} />
                </div>
              </div>
            </>
          )}
          {section === "users" && (
            <div className="rounded-[2rem] border border-ink/10 bg-white p-5 sm:p-7">
              <SectionTitle title="Registered accounts" count={dashboard.counts.users} />
              <div className="mt-5"><UsersTable users={dashboard.users} /></div>
            </div>
          )}
          {section === "donations" && (
            <div className="rounded-[2rem] border border-ink/10 bg-white p-5 sm:p-7">
              <SectionTitle title="Donations" count={dashboard.counts.donations} />
              <div className="mt-5"><DonationsTable donations={dashboard.donations} /></div>
            </div>
          )}
          {section === "requests" && (
            <div className="rounded-[2rem] border border-ink/10 bg-white p-5 sm:p-7">
              <SectionTitle title="Donation requests" count={dashboard.counts.requests} />
              <div className="mt-5"><RequestsTable requests={dashboard.requests} /></div>
            </div>
          )}
          {section === "activity" && (
            <div className="rounded-[2rem] border border-ink/10 bg-white p-5 sm:p-7">
              <SectionTitle title="Moderation and donation activity" count={dashboard.counts.activity} />
              <div className="mt-5"><ActivityList activity={dashboard.activity} /></div>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
