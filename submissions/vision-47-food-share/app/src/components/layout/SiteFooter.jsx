import { Link } from "react-router-dom";

const footerLinks = [
  { href: "/#journey", label: "How it works" },
  { to: "/donations", label: "Discover food" },
  { to: "/register", label: "Join the community" },
  { to: "/login", label: "Sign in" },
];

export default function SiteFooter() {
  return (
    <footer className="bg-ink text-ivory">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_0.6fr] md:px-12 md:py-16">
        <div>
          <Link
            className="font-display text-3xl font-extrabold tracking-tight text-ivory"
            to="/"
          >
            Food<span className="text-tomato">Share</span>
          </Link>
          <p className="mt-4 max-w-md text-sm leading-7 text-ivory/75">
            Good food. Shared better. Connecting surplus food from kitchens,
            bakeries, shops, and homes with the people and organizations who can
            use it.
          </p>
        </div>

        <div>
          <h2 className="font-display text-sm font-extrabold uppercase tracking-[0.16em] text-lime">
            Explore
          </h2>
          <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3">
            {footerLinks.map((link) => (
              <li key={link.href || link.to}>
                {link.href ? (
                  <a
                    className="text-sm text-ivory/80 transition hover:text-lime"
                    href={link.href}
                  >
                    {link.label}
                  </a>
                ) : (
                  <Link
                    className="text-sm text-ivory/80 transition hover:text-lime"
                    to={link.to}
                  >
                    {link.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-2 border-t border-white/15 pt-5 text-xs text-ivory/60 md:col-span-2 md:flex-row md:items-center md:justify-between">
          <p>
            FoodShare Pakistan · Discipline, duty and public service (Vision 47).
          </p>
          <p>
            All listing and impact counts on the homepage are loaded live from active donations.
          </p>
        </div>
      </div>
    </footer>
  );
}
