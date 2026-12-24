import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

export default function DashboardWelcome({
  role,
  description,
  action,
}) {
  const { profile, user } = useAuth();

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
      <div className="rounded-3xl border border-[#e4e9df] bg-white p-6 shadow-sm sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-wide text-[#66814d]">
          {role} dashboard
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#193a2d] sm:text-4xl">
          Welcome, {profile?.full_name ?? "FoodShare member"}
        </h1>
        <p className="mt-4 max-w-2xl leading-7 text-[#526258]">{description}</p>

        <dl className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-[#f6f7f1] p-5">
            <dt className="text-sm text-[#66736a]">Account role</dt>
            <dd className="mt-2 font-semibold capitalize text-[#193a2d]">
              {role}
            </dd>
          </div>
          <div className="rounded-2xl bg-[#f6f7f1] p-5">
            <dt className="text-sm text-[#66736a]">City</dt>
            <dd className="mt-2 font-semibold text-[#193a2d]">
              {profile?.city ?? "Not provided"}
            </dd>
          </div>
          <div className="rounded-2xl bg-[#f6f7f1] p-5">
            <dt className="text-sm text-[#66736a]">Signed-in email</dt>
            <dd className="mt-2 break-all font-semibold text-[#193a2d]">
              {user?.email}
            </dd>
          </div>
        </dl>

        <div className="mt-8 rounded-2xl border border-[#e4e9df] p-5">
          <p className="font-semibold text-[#193a2d]">Your account is active</p>
          <p className="mt-2 text-sm leading-6 text-[#66736a]">
            Donation management and request tools are being connected. No
            donation or impact totals are shown until verified data is available.
          </p>
          {action && (
            <Link
              className="mt-5 inline-flex rounded-full bg-[#1f4937] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#163829]"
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
