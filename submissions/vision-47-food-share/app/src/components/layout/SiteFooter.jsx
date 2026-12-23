import { Link } from "react-router-dom";
import Icon from "../common/Icon.jsx";

const footerLinks = [
  { href: "/#how-it-works", label: "How it works" },
  { to: "/donations", label: "Browse donations" },
  { to: "/register", label: "Join the community" },
  { to: "/login", label: "Sign in" },
];

export default function SiteFooter() {
  return (
    <footer className="bg-[#17382b] text-white">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_0.6fr] md:py-16">
        <div>
          <Link to="/" className="inline-flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-[#d9edae]">
              <Icon name="leaf" />
            </span>
            <span className="text-xl font-bold tracking-[-0.04em]">
              FoodShare.
            </span>
          </Link>
          <p className="mt-5 max-w-md text-sm leading-7 text-white/70">
            Share Food. Spread Hope. A community-first idea for making it
            easier to share surplus food with care.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-[#d9edae]">
            Explore
          </h2>
          <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4">
            {footerLinks.map((link) => (
              <li key={link.href || link.to}>
                {link.href ? (
                  <a
                    className="text-sm text-white/75 transition hover:text-white"
                    href={link.href}
                  >
                    {link.label}
                  </a>
                ) : (
                  <Link
                    className="text-sm text-white/75 transition hover:text-white"
                    to={link.to}
                  >
                    {link.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-3 border-t border-white/15 pt-5 text-xs leading-5 text-white/55 md:col-span-2 md:flex-row md:items-center md:justify-between">
          <p>
            A project concept for connecting surplus food with community need.
          </p>
          <p>FoodShare Pakistan · Share Food. Spread Hope.</p>
        </div>
      </div>
    </footer>
  );
}
