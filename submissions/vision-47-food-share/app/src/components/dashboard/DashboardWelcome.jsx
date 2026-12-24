import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

export default function DashboardWelcome({
  role,
  description,
  action,
}) {
  const { profile, user } = useAuth();

  return (
    <section className="mx-auto max-w-7xl px-5 py-8 md:px-12 lg:py-12">
      <div className="rounded-[2rem] border border-ink/10 bg-white p-6 shadow-sm sm:p-10">
        <p className="inline-flex rounded-full bg-butter px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-ink">
          {role} dashboard
        </p>
        <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
          Welcome, {profile?.full_name ?? "FoodShare member"}
        </h1>
        <p className="mt-4 max-w-2xl leading-7 text-ink/75">{description}</p>

        <dl className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-peach/50 p-5">
            <dt className="text-xs font-bold uppercase tracking-wide text-ink/70">
              Account role
            </dt>
            <dd className="mt-2 font-display text-xl font-extrabold capitalize text-ink">
              {role}
            </dd>
          </div>
          <div className="rounded-2xl bg-butter/60 p-5">
            <dt className="text-xs font-bold uppercase tracking-wide text-ink/70">
              City
            </dt>
            <dd className="mt-2 font-display text-xl font-extrabold text-ink">
              {profile?.city ?? "Not provided"}
            </dd>
          </div>
          <div className="rounded-2xl bg-lime/60 p-5">
            <dt className="text-xs font-bold uppercase tracking-wide text-ink/70">
              Signed-in email
            </dt>
            <dd className="mt-2 break-all text-sm font-semibold text-ink">
              {user?.email}
            </dd>
          </div>
        </dl>

        <div className="mt-8 rounded-[1.5rem] border border-ink/10 bg-ivory p-6">
          <p className="font-display text-xl font-extrabold text-ink">
            Your account is active
          </p>
          <p className="mt-2 text-sm leading-6 text-ink/75">
            Admin moderation tools are not connected yet. No donation or impact
            totals are shown until verified data is available.
          </p>
          {action && (
            <Link
              className="mt-5 inline-flex rounded-full bg-ink px-6 py-3 text-sm font-semibold text-ivory transition hover:bg-tomato"
              to={action.to}
            >
              {action.label}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
