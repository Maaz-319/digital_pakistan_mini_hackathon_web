import { NavLink, Outlet } from "react-router-dom";
import SignOutButton from "../components/auth/SignOutButton.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const dashboardLinks = [
  { role: "donor", to: "/donor/dashboard", label: "Donor dashboard" },
  { role: "receiver", to: "/receiver/dashboard", label: "Receiver dashboard" },
  { role: "admin", to: "/admin/dashboard", label: "Admin dashboard" },
];

export default function DashboardLayout() {
  const { profile, roles, user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <NavLink
            to="/"
            className="text-lg font-bold tracking-tight text-brand-900"
          >
            FoodShare Pakistan
          </NavLink>
          <nav
            aria-label="Dashboard navigation"
            className="flex flex-wrap items-center gap-4"
          >
            {dashboardLinks
              .filter((link) => roles.includes(link.role))
              .map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    `text-sm font-medium ${
                      isActive ? "text-brand-700" : "text-slate-600"
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            <NavLink
              to="/profile"
              className="text-sm font-medium text-slate-600 hover:text-brand-700"
            >
              Profile
            </NavLink>
            <span className="hidden text-sm text-slate-500 lg:inline">
              {profile?.full_name ?? user?.email}
            </span>
            <SignOutButton className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60" />
          </nav>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
