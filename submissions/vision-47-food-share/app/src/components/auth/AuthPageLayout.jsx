import { Link } from "react-router-dom";

export default function AuthPageLayout({
  eyebrow,
  title,
  description,
  alternatePrompt,
  alternateLinkLabel,
  alternateLinkTo,
  children,
}) {
  return (
    <section className="mx-auto max-w-6xl px-5 pb-16 pt-28 md:px-12 md:pt-32">
      <div className="grid overflow-hidden rounded-[2rem] border border-ink/10 bg-white shadow-xl lg:grid-cols-[0.88fr_1.12fr]">
        <aside className="relative flex min-h-56 flex-col justify-between overflow-hidden bg-ink p-8 text-ivory sm:p-10 lg:min-h-[620px]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-tomato/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-lime/20 blur-3xl"
          />

          <div className="relative">
            <Link
              className="font-display text-3xl font-extrabold tracking-tight text-ivory"
              to="/"
            >
              Food<span className="text-tomato">Share</span>
            </Link>
          </div>

          <div className="relative mt-10 max-w-md">
            <p className="inline-flex rounded-full bg-lime px-3.5 py-1 text-xs font-bold uppercase tracking-[0.16em] text-ink">
              Good Food. Shared Better.
            </p>
            <h2 className="mt-5 font-display text-4xl font-extrabold leading-[1.02] tracking-tight text-ivory sm:text-5xl">
              A little care brings a community closer.
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-7 text-ivory/80">
              Join a food-sharing community built around clear commitments,
              thoughtful handovers, and respect for everyone at the table.
            </p>
          </div>

          <p className="relative mt-8 text-xs text-ivory/60">
            FoodShare Pakistan · Discipline, duty and public service
          </p>
        </aside>

        <div className="p-6 sm:p-10 lg:p-12">
          <div className="mx-auto max-w-lg">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-tomato">
              {eyebrow}
            </p>
            <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
              {title}
            </h1>
            <p className="mt-3 leading-7 text-ink/75">{description}</p>
            <div className="mt-8">{children}</div>
            <p className="mt-8 border-t border-ink/10 pt-6 text-sm text-ink/75">
              {alternatePrompt}{" "}
              <Link
                className="font-semibold text-tomato underline underline-offset-4 hover:text-ink"
                to={alternateLinkTo}
              >
                {alternateLinkLabel}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
