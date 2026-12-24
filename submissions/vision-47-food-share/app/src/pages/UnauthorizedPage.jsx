import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { getDashboardPath } from "../utils/authAccess.js";

export default function UnauthorizedPage() {
  const { user, roles } = useAuth();
  const returnTo = user
    ? roles.length > 0
      ? getDashboardPath(roles)
      : "/profile"
    : "/login";

  return (
    <section className="mx-auto max-w-3xl px-5 py-16 sm:px-8">
      <div className="rounded-3xl border border-[#ead9ca] bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-[#9a5c35]">
          Access restricted
        </p>
        <h1 className="mt-3 text-3xl font-bold text-[#193a2d]">
          You don’t have access to this page
        </h1>
        <p className="mt-4 leading-7 text-[#526258]">
          This area is limited to accounts with an assigned role. If you think
          you should have access, contact a FoodShare administrator.
        </p>
        <Link
          className="mt-7 inline-flex rounded-full bg-[#1f4937] px-5 py-3 text-sm font-semibold text-white hover:bg-[#163829]"
          to={returnTo}
        >
          {user ? "Go to your dashboard" : "Sign in"}
        </Link>
      </div>
    </section>
  );
}
