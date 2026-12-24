import { useAuth } from "../context/AuthContext.jsx";

export default function ProfilePage() {
  const { profile, roles, user } = useAuth();

  return (
    <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="rounded-3xl border border-[#e4e9df] bg-white p-6 shadow-sm sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-wide text-[#66814d]">
          Your account
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#193a2d]">
          Profile
        </h1>
        <dl className="mt-8 grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-[#66736a]">Full name</dt>
            <dd className="mt-1 font-medium text-[#193a2d]">
              {profile?.full_name}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-[#66736a]">Email address</dt>
            <dd className="mt-1 break-all font-medium text-[#193a2d]">
              {user?.email}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-[#66736a]">Phone number</dt>
            <dd className="mt-1 font-medium text-[#193a2d]">
              {profile?.phone_number}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-[#66736a]">City</dt>
            <dd className="mt-1 font-medium text-[#193a2d]">
              {profile?.city}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-[#66736a]">Account role</dt>
            <dd className="mt-1 font-medium capitalize text-[#193a2d]">
              {roles.join(", ") || "No role assigned"}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
