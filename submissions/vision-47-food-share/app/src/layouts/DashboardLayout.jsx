import { NavLink, Outlet } from "react-router-dom";

const dashboardLinks = [
  { to: "/donor/dashboard", label: "Donor dashboard" },
  { to: "/receiver/dashboard", label: "Receiver dashboard" },
  { to: "/admin/dashboard", label: "Admin dashboard" },
];

export default function DashboardLayout() {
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
          <nav aria-label="Dashboard navigation" className="flex flex-wrap gap-4">
            {dashboardLinks.map((link) => (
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
          </nav>
        </div>
      </header>
      <main>
        <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
          <p className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
            Preview navigation only. Authentication and role checks are not
            connected yet.
          </p>
        </div>
        <Outlet />
      </main>
    </div>
  );
}
