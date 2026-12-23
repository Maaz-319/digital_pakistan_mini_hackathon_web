import { Link } from "react-router-dom";
import Icon from "../common/Icon.jsx";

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
    <section className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
      <div className="grid overflow-hidden rounded-[2rem] border border-[#e5e8df] bg-white shadow-[0_24px_70px_-45px_rgba(27,56,40,0.5)] lg:grid-cols-[0.85fr_1.15fr]">
        <aside className="relative flex min-h-56 flex-col justify-between overflow-hidden bg-[#1c4433] p-7 text-white sm:p-10 lg:min-h-[650px]">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full border border-white/10" />
          <div className="absolute -bottom-28 -left-20 h-72 w-72 rounded-full border border-white/10" />
          <div className="relative">
            <Link to="/" className="inline-flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-[#d9edae]">
                <Icon name="leaf" />
              </span>
              <span className="text-xl font-bold tracking-[-0.04em]">
                FoodShare.
              </span>
            </Link>
          </div>
          <div className="relative mt-10 max-w-md">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#d7e9b4]">
              Share Food. Spread Hope.
            </p>
            <h2 className="mt-4 font-serif text-3xl leading-tight tracking-[-0.035em] sm:text-4xl">
              A little care can bring a community closer.
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-7 text-white/75">
              Join a food-sharing community built around clear commitments,
              thoughtful handovers, and respect for everyone at the table.
            </p>
          </div>
          <p className="relative mt-8 text-xs text-white/55">
            FoodShare Pakistan · Community, trust, and care
          </p>
        </aside>

        <div className="p-6 sm:p-10 lg:p-12">
          <div className="mx-auto max-w-lg">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#66814d]">
              {eyebrow}
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-[#193a2d] sm:text-4xl">
              {title}
            </h1>
            <p className="mt-3 leading-7 text-[#69756b]">{description}</p>
            <div className="mt-8">{children}</div>
            <p className="mt-8 border-t border-[#e9ece5] pt-6 text-sm text-[#69756b]">
              {alternatePrompt}{" "}
              <Link
                className="font-semibold text-[#315d3f] underline decoration-[#b8c8ad] underline-offset-4 hover:text-[#17382b]"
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
