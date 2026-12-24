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
    <div className="min-h-screen bg-ivory text-ink">
      <header className="sticky top-0 z-40 px-3 pt-3 md:px-10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 rounded-3xl border border-white bg-ivory/85 px-5 py-3 shadow-lg backdrop-blur-xl md:px-6">
          <NavLink
            className="font-display text-2xl font-extrabold tracking-tight text-ink"
            to="/"
          >
            Food<span className="text-tomato">Share</span>
          </NavLink>
          <nav
            aria-label="Dashboard navigation"
            className="flex flex-wrap items-center gap-4 md:gap-6"
          >
            <NavLink
              className={({ isActive }) =>
                `text-sm font-semibold transition ${
                  isActive ? "text-tomato" : "text-ink hover:text-tomato"
                }`
              }
              to="/donations"
            >
              Browse food
            </NavLink>
            {dashboardLinks
              .filter((link) => roles.includes(link.role))
              .map((link) => (
                <NavLink
                  className={({ isActive }) =>
                    `text-sm font-semibold transition ${
                      isActive ? "text-tomato" : "text-ink hover:text-tomato"
                    }`
                  }
                  key={link.to}
                  to={link.to}
                >
                  {link.label}
                </NavLink>
              ))}
            <NavLink
              className={({ isActive }) =>
                `text-sm font-semibold transition ${
                  isActive ? "text-tomato" : "text-ink hover:text-tomato"
                }`
              }
              to="/profile"
            >
              Profile
            </NavLink>
            <span className="hidden rounded-full bg-butter px-3 py-1 text-xs font-semibold text-ink lg:inline">
              {profile?.full_name ?? user?.email}
            </span>
            <SignOutButton className="rounded-full border border-ink/20 bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:bg-peach disabled:opacity-60" />
          </nav>
        </div>
      </header>
      <main className="pb-16 pt-6">
        <Outlet />
      </main>
    </div>
  );
}
