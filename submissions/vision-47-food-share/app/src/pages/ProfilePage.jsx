import { useAuth } from "../context/AuthContext.jsx";

export default function ProfilePage() {
  const { profile, roles, user } = useAuth();

  return (
    <section className="mx-auto max-w-4xl px-5 pb-20 pt-28 md:px-12 md:pt-32">
      <div className="rounded-[2rem] border border-ink/10 bg-white p-6 shadow-sm sm:p-10">
        <p className="inline-flex rounded-full bg-lime px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-ink">
          Your account
        </p>
        <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
          Profile
        </h1>
        <dl className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-ivory p-5">
            <dt className="text-xs font-bold uppercase tracking-wide text-ink/60">
              Full name
            </dt>
            <dd className="mt-1.5 font-semibold text-ink">
              {profile?.full_name || "Not provided"}
            </dd>
          </div>
          <div className="rounded-2xl bg-ivory p-5">
            <dt className="text-xs font-bold uppercase tracking-wide text-ink/60">
              Email address
            </dt>
            <dd className="mt-1.5 break-all font-semibold text-ink">
              {user?.email}
            </dd>
          </div>
          <div className="rounded-2xl bg-ivory p-5">
            <dt className="text-xs font-bold uppercase tracking-wide text-ink/60">
              Phone number
            </dt>
            <dd className="mt-1.5 font-semibold text-ink">
              {profile?.phone_number || "Not provided"}
            </dd>
          </div>
          <div className="rounded-2xl bg-ivory p-5">
            <dt className="text-xs font-bold uppercase tracking-wide text-ink/60">
              City
            </dt>
            <dd className="mt-1.5 font-semibold text-ink">
              {profile?.city || "Not provided"}
            </dd>
          </div>
          <div className="rounded-2xl bg-butter/60 p-5 sm:col-span-2">
            <dt className="text-xs font-bold uppercase tracking-wide text-ink/70">
              Account role
            </dt>
            <dd className="mt-1.5 font-display text-xl font-extrabold capitalize text-ink">
              {roles.join(", ") || "No role assigned"}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
