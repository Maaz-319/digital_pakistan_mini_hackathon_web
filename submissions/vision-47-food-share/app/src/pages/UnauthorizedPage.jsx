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
    <section className="mx-auto max-w-3xl px-5 pb-20 pt-28 md:px-12 md:pt-32">
      <div className="rounded-[2rem] border border-ink/10 bg-white p-8 shadow-sm sm:p-10">
        <p className="inline-flex rounded-full bg-peach px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-ink">
          Access restricted
        </p>
        <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-ink">
          You don’t have access to this page
        </h1>
        <p className="mt-4 leading-7 text-ink/75">
          This area is limited to accounts with an assigned role. If you think
          you should have access, contact a FoodShare administrator.
        </p>
        <Link
          className="mt-7 inline-flex rounded-full bg-ink px-6 py-3 text-sm font-semibold text-ivory transition hover:bg-tomato"
          to={returnTo}
        >
          {user ? "Go to your dashboard" : "Sign in"}
        </Link>
      </div>
    </section>
  );
}
