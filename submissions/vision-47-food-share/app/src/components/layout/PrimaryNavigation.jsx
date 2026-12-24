import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { getDashboardPath } from "../../utils/authAccess.js";
import Icon from "../common/Icon.jsx";
import SignOutButton from "../auth/SignOutButton.jsx";

const navigationLinks = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#food-categories", label: "Food categories" },
  { href: "/#our-community", label: "Our community" },
];

export default function PrimaryNavigation() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { loading, user, roles } = useAuth();

  return (
    <header className="sticky top-0 z-50 border-b border-[#e8e9df] bg-[#fbfaf6]/95 backdrop-blur">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 px-5 py-4 sm:px-8"
      >
        <Link
          to="/"
          className="flex items-center gap-3"
          onClick={() => setMenuOpen(false)}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1f4937] text-[#dcf1ad]">
            <Icon name="leaf" className="h-5 w-5" />
          </span>
          <span className="text-xl font-bold tracking-[-0.04em] text-[#193a2d]">
            FoodShare<span className="text-[#74934f]">.</span>
          </span>
        </Link>
        <button
          aria-controls="primary-navigation-links"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#dce2d6] text-[#193a2d] md:hidden"
          onClick={() => setMenuOpen((open) => !open)}
          type="button"
        >
          <Icon name="menu" />
        </button>
        <div
          id="primary-navigation-links"
          className={`${
            menuOpen ? "flex" : "hidden"
          } w-full flex-col gap-4 pb-2 pt-4 md:flex md:w-auto md:flex-row md:items-center md:gap-8 md:p-0`}
        >
          {navigationLinks.map((link) => (
            <a
              key={link.href}
              className="text-sm font-medium text-[#526258] transition hover:text-[#193a2d]"
              onClick={() => setMenuOpen(false)}
              href={link.href}
            >
              {link.label}
            </a>
          ))}
          {!loading &&
            (user ? (
              <>
                <Link
                  className="text-sm font-semibold text-[#526258] transition hover:text-[#193a2d]"
                  onClick={() => setMenuOpen(false)}
                  to={getDashboardPath(roles)}
                >
                  My dashboard
                </Link>
                <Link
                  className="text-sm font-semibold text-[#526258] transition hover:text-[#193a2d]"
                  onClick={() => setMenuOpen(false)}
                  to="/profile"
                >
                  Profile
                </Link>
                <SignOutButton
                  className="inline-flex items-center justify-center rounded-full border border-[#dce2d6] px-5 py-3 text-sm font-semibold text-[#193a2d] transition hover:bg-[#f2f5ef] disabled:opacity-60"
                  onSignedOut={() => setMenuOpen(false)}
                />
              </>
            ) : (
              <>
                <Link
                  className="text-sm font-semibold text-[#526258] transition hover:text-[#193a2d]"
                  onClick={() => setMenuOpen(false)}
                  to="/login"
                >
                  Sign in
                </Link>
                <Link
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1f4937] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#163829]"
                  onClick={() => setMenuOpen(false)}
                  to="/register"
                >
                  Get involved <Icon name="arrow" className="h-4 w-4" />
                </Link>
              </>
            ))}
        </div>
      </nav>
    </header>
  );
}
