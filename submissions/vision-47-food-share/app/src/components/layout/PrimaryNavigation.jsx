import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { getDashboardPath } from "../../utils/authAccess.js";
import SignOutButton from "../auth/SignOutButton.jsx";

const navigationLinks = [
  { to: "/donations", label: "Discover" },
  { href: "/#journey", label: "How it works" },
  { href: "/#impact", label: "Impact" },
  { href: "/#roles", label: "Join" },
];

export default function PrimaryNavigation() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { loading, user, roles } = useAuth();

  return (
    <header className="fixed inset-x-3 top-3 z-50 md:inset-x-10">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 rounded-3xl border border-white bg-ivory/80 px-5 py-3 shadow-lg backdrop-blur-xl md:px-6"
      >
        <Link
          className="font-display text-2xl font-extrabold tracking-tight text-ink"
          onClick={() => setMenuOpen(false)}
          to="/"
        >
          Food<span className="text-tomato">Share</span>
        </Link>

        <button
          aria-controls="primary-navigation-links"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 bg-white/80 text-ink md:hidden"
          onClick={() => setMenuOpen((open) => !open)}
          type="button"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        <div
          id="primary-navigation-links"
          className={`${
            menuOpen ? "flex" : "hidden"
          } w-full flex-col gap-3 pb-2 pt-4 font-semibold md:flex md:w-auto md:flex-row md:items-center md:gap-7 md:p-0`}
        >
          {navigationLinks.map((link) =>
            link.to ? (
              <Link
                className="text-sm text-ink transition hover:text-tomato"
                key={link.to}
                onClick={() => setMenuOpen(false)}
                to={link.to}
              >
                {link.label}
              </Link>
            ) : (
              <a
                className="text-sm text-ink transition hover:text-tomato"
                href={link.href}
                key={link.href}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </a>
            ),
          )}

          {!loading &&
            (user ? (
              <>
                <Link
                  className="text-sm text-ink transition hover:text-tomato"
                  onClick={() => setMenuOpen(false)}
                  to={getDashboardPath(roles)}
                >
                  Dashboard
                </Link>
                <Link
                  className="text-sm text-ink transition hover:text-tomato"
                  onClick={() => setMenuOpen(false)}
                  to="/profile"
                >
                  Profile
                </Link>
                <SignOutButton
                  className="inline-flex items-center justify-center rounded-full border border-ink/20 bg-white px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-butter disabled:opacity-60"
                  onSignedOut={() => setMenuOpen(false)}
                />
              </>
            ) : (
              <>
                <Link
                  className="text-sm text-ink transition hover:text-tomato"
                  onClick={() => setMenuOpen(false)}
                  to="/login"
                >
                  Sign in
                </Link>
                <Link
                  className="inline-flex items-center justify-center rounded-full bg-tomato px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-ink"
                  onClick={() => setMenuOpen(false)}
                  to="/register"
                >
                  Get involved
                </Link>
              </>
            ))}
        </div>
      </nav>
    </header>
  );
}
