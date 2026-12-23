import { Link } from "react-router-dom";
import Icon from "../components/common/Icon.jsx";

const steps = [
  {
    number: "01",
    icon: "basket",
    title: "Share what you have",
    description:
      "A donor adds a simple listing with food details, quantity, pickup area, and a collection deadline.",
  },
  {
    number: "02",
    icon: "pin",
    title: "Find a nearby match",
    description:
      "A community kitchen or receiver can discover available food and request what they can use.",
  },
  {
    number: "03",
    icon: "check",
    title: "Coordinate with care",
    description:
      "Both sides confirm the handover details and arrange a timely pickup directly.",
  },
];

const categories = [
  {
    icon: "plate",
    title: "Prepared meals",
    description: "Freshly prepared food, ready to be shared.",
    tone: "bg-[#f3e8d8] text-[#7b5536]",
  },
  {
    icon: "produce",
    title: "Fresh produce",
    description: "Fruit and vegetables with more to give.",
    tone: "bg-[#e6eedb] text-[#42663d]",
  },
  {
    icon: "bread",
    title: "Bakery",
    description: "Bread and baked goods for a second home.",
    tone: "bg-[#f5ecd1] text-[#82682a]",
  },
  {
    icon: "basket",
    title: "Pantry staples",
    description: "Packaged essentials ready for a community table.",
    tone: "bg-[#e4ece9] text-[#3d6657]",
  },
];

const demoMetrics = [
  { value: "1,240", label: "meals shared", icon: "plate" },
  { value: "86", label: "community partners", icon: "people" },
  { value: "18", label: "neighbourhoods reached", icon: "pin" },
];

const roles = [
  {
    icon: "leaf",
    label: "For donors",
    title: "Give good food another destination.",
    description:
      "Restaurants, grocers, caterers, and neighbours can share surplus food with clear details and a pickup window.",
    points: [
      "Post food and pickup information",
      "Review requests in one place",
      "Coordinate a confirmed handover",
    ],
    action: "I have food to share",
    to: "/register",
    className: "bg-[#e9efdf]",
  },
  {
    icon: "heart",
    label: "For receivers",
    title: "Find food for your community.",
    description:
      "Community kitchens and local organizations can discover available listings and request food they can collect.",
    points: [
      "Browse what is available",
      "Request a suitable donation",
      "Plan a timely pickup",
    ],
    action: "I’m looking for food",
    to: "/register",
    className: "bg-[#f4eadb]",
  },
];

function SectionEyebrow({ children, light = false }) {
  return (
    <p
      className={`mb-4 text-xs font-bold uppercase tracking-[0.18em] ${
        light ? "text-[#d7e9b4]" : "text-[#66814d]"
      }`}
    >
      {children}
    </p>
  );
}

export default function HomePage() {
  return (
    <>
      <section className="overflow-hidden bg-[#f7f5ee]">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-16 pt-12 sm:px-8 sm:pb-20 sm:pt-16 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16 lg:pb-24 lg:pt-20">
          <div className="relative z-10">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#d9e1d2] bg-white/70 px-4 py-2 text-sm font-medium text-[#45634d]">
              <span className="h-2 w-2 rounded-full bg-[#82a75a]" />
              A community-powered food rescue idea
            </div>
            <h1 className="max-w-2xl text-[2.85rem] font-semibold leading-[1.08] tracking-[-0.055em] text-[#193a2d] sm:text-6xl lg:text-[4.35rem]">
              Good food belongs{" "}
              <span className="font-serif font-medium italic text-[#718a50]">
                on the table.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-[#59675d]">
              FoodShare brings people with surplus food closer to the
              community kitchens and organizations ready to share it.
            </p>
            <p className="mt-3 text-sm font-semibold tracking-wide text-[#365544]">
              Share Food. Spread Hope.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                className="inline-flex items-center gap-2 rounded-full bg-[#1f4937] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#163829]"
                to="/register"
              >
                Become a food partner <Icon name="arrow" className="h-4 w-4" />
              </Link>
              <a
                className="inline-flex items-center gap-2 rounded-full border border-[#cbd6c8] bg-white/70 px-6 py-3.5 text-sm font-semibold text-[#294b39] transition hover:bg-white"
                href="#how-it-works"
              >
                Explore the idea
              </a>
            </div>
            <div className="mt-8 flex items-center gap-3 text-sm text-[#66736a]">
              <span className="flex -space-x-2" aria-hidden="true">
                <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#f7f5ee] bg-[#dce8ca] text-[#42613b]">
                  <Icon name="leaf" className="h-4 w-4" />
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#f7f5ee] bg-[#f1dfc5] text-[#805a3b]">
                  <Icon name="people" className="h-4 w-4" />
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#f7f5ee] bg-[#d8e6e2] text-[#3d6657]">
                  <Icon name="heart" className="h-4 w-4" />
                </span>
              </span>
              Built around community, trust, and care
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[590px] lg:ml-auto">
            <div className="absolute -right-5 -top-5 h-28 w-28 rounded-full border border-[#cdd9bd] sm:-right-8 sm:-top-8 sm:h-40 sm:w-40" />
            <div className="absolute -bottom-6 -left-5 h-36 w-36 rounded-full bg-[#e8eddd] sm:-bottom-8 sm:-left-8 sm:h-48 sm:w-48" />
            <div className="relative overflow-hidden rounded-[2rem] bg-[#d5dfcc] shadow-[0_28px_70px_-35px_rgba(27,56,40,0.42)]">
              <img
                alt="A colorful, freshly prepared meal ready to be shared."
                className="h-[390px] w-full object-cover sm:h-[500px]"
                fetchPriority="high"
                src="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1400&q=85"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#17382b]/55 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4 sm:bottom-7 sm:left-7 sm:right-7">
                <div className="max-w-xs text-white">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/80">
                    A little more connection
                  </p>
                  <p className="mt-2 text-xl font-semibold leading-snug sm:text-2xl">
                    From extra food to shared possibility.
                  </p>
                </div>
                <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[#1f4937] sm:flex">
                  <Icon name="heart" className="h-5 w-5" />
                </span>
              </div>
            </div>
            <div className="absolute -left-2 top-7 flex items-center gap-3 rounded-2xl border border-white/80 bg-white px-4 py-3 shadow-lg sm:-left-9 sm:top-12">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf3e6] text-[#507345]">
                <Icon name="spark" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-[#213d2e]">
                  Shared with care
                </span>
                <span className="block text-xs text-[#748075]">
                  People first, always
                </span>
              </span>
            </div>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="impact-title"
        className="scroll-mt-24 border-y border-[#ece9df] bg-white"
        id="impact"
      >
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-14">
          <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <SectionEyebrow>Imagine the possibility</SectionEyebrow>
              <h2
                className="text-2xl font-semibold tracking-[-0.04em] text-[#193a2d] sm:text-3xl"
                id="impact-title"
              >
                Small acts can add up.
              </h2>
            </div>
            <p className="w-fit rounded-full bg-[#f5f0e2] px-3 py-1.5 text-xs font-semibold text-[#725d31]">
              Illustrative demo data · Not live results
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {demoMetrics.map((metric) => (
              <div
                className="flex items-center gap-4 rounded-2xl bg-[#f8f8f4] px-5 py-5"
                key={metric.label}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e8efdf] text-[#567448]">
                  <Icon name={metric.icon} />
                </span>
                <div>
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-2xl font-semibold tracking-tight text-[#193a2d]">
                      {metric.value}
                    </span>
                    <span className="text-xs font-semibold uppercase tracking-wide text-[#869083]">
                      demo
                    </span>
                  </div>
                  <p className="text-sm text-[#637065]">{metric.label}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs leading-5 text-[#838b80]">
            Sample figures show how future platform impact might be presented;
            they do not represent actual donations, users, or beneficiaries.
          </p>
        </div>
      </section>

      <section
        className="scroll-mt-24 bg-[#fbfaf6] px-5 py-20 sm:px-8 sm:py-24"
        id="how-it-works"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <SectionEyebrow>A clearer way to share</SectionEyebrow>
            <h2 className="text-3xl font-semibold tracking-[-0.05em] text-[#193a2d] sm:text-4xl">
              Three steps. One more seat at the table.
            </h2>
            <p className="mt-4 leading-7 text-[#69756b]">
              Good coordination helps a willing donor and a local organization
              find each other at the right time.
            </p>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {steps.map((step) => (
              <article
                className="relative rounded-3xl border border-[#e6e8df] bg-white p-7 sm:p-8"
                key={step.number}
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eaf0e2] text-[#4f7043]">
                    <Icon name={step.icon} className="h-6 w-6" />
                  </span>
                  <span className="font-serif text-3xl italic text-[#c2cbb8]">
                    {step.number}
                  </span>
                </div>
                <h3 className="mt-7 text-xl font-semibold tracking-tight text-[#1d3d2e]">
                  {step.title}
                </h3>
                <p className="mt-3 leading-7 text-[#6b776e]">
                  {step.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className="scroll-mt-24 bg-[#f0eee5] px-5 py-20 sm:px-8 sm:py-24"
        id="food-categories"
      >
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
          <div>
            <SectionEyebrow>Everyday food, shared thoughtfully</SectionEyebrow>
            <h2 className="max-w-lg text-3xl font-semibold tracking-[-0.05em] text-[#193a2d] sm:text-4xl">
              There’s more than one way to fill a table.
            </h2>
            <p className="mt-5 max-w-lg leading-7 text-[#647167]">
              Different communities need different things. FoodShare is
              designed to make it easier to describe what is available so
              people can decide what works for them.
            </p>
            <Link
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#315d3f] hover:text-[#17382b]"
              to="/donations"
            >
              Explore available food <Icon name="arrow" className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {categories.map((category) => (
              <article
                className="flex gap-4 rounded-2xl border border-black/[0.04] bg-white p-5 sm:p-6"
                key={category.title}
              >
                <span
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${category.tone}`}
                >
                  <Icon name={category.icon} className="h-6 w-6" />
                </span>
                <div>
                  <h3 className="font-semibold text-[#253e30]">
                    {category.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-[#748075]">
                    {category.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className="scroll-mt-24 bg-white px-5 py-20 sm:px-8 sm:py-24"
        id="our-community"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <SectionEyebrow>There’s room for everyone</SectionEyebrow>
            <h2 className="text-3xl font-semibold tracking-[-0.05em] text-[#193a2d] sm:text-4xl">
              One community, two ways to help.
            </h2>
            <p className="mt-4 leading-7 text-[#69756b]">
              Whether you have food to give or people to serve, a thoughtful
              handover starts with a simple connection.
            </p>
          </div>
          <div className="mt-12 grid gap-5 lg:grid-cols-2">
            {roles.map((role) => (
              <article
                className={`rounded-[1.75rem] p-7 sm:p-9 ${role.className}`}
                key={role.label}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/80 text-[#355b3d]">
                  <Icon name={role.icon} className="h-6 w-6" />
                </span>
                <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-[#6a7d57]">
                  {role.label}
                </p>
                <h3 className="mt-2 max-w-md text-2xl font-semibold tracking-[-0.04em] text-[#1d3d2e] sm:text-3xl">
                  {role.title}
                </h3>
                <p className="mt-4 max-w-xl leading-7 text-[#58675c]">
                  {role.description}
                </p>
                <ul className="mt-6 space-y-3">
                  {role.points.map((point) => (
                    <li
                      className="flex items-center gap-3 text-sm font-medium text-[#385543]"
                      key={point}
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/80">
                        <Icon name="check" className="h-3.5 w-3.5" />
                      </span>
                      {point}
                    </li>
                  ))}
                </ul>
                <Link
                  className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#1f4937] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#163829]"
                  to={role.to}
                >
                  {role.action} <Icon name="arrow" className="h-4 w-4" />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 pb-20 sm:px-8 sm:pb-24">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-[#1c4433] px-7 py-12 sm:px-12 sm:py-16 lg:px-16">
          <div className="absolute -right-20 -top-28 h-80 w-80 rounded-full border border-white/10" />
          <div className="absolute -right-4 -top-12 h-52 w-52 rounded-full border border-white/10" />
          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <SectionEyebrow light>A better kind of abundance</SectionEyebrow>
              <h2 className="text-3xl font-semibold tracking-[-0.05em] text-white sm:text-4xl lg:text-5xl">
                Let’s make sharing the easiest part.
              </h2>
              <p className="mt-5 max-w-xl leading-7 text-white/75">
                Join a growing idea built on practical coordination, local
                relationships, and care for food and one another.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <Link
                className="inline-flex items-center gap-2 rounded-full bg-[#e2f0c5] px-5 py-3.5 text-sm font-semibold text-[#1b3c2b] transition hover:bg-white"
                to="/register"
              >
                Get started <Icon name="arrow" className="h-4 w-4" />
              </Link>
              <Link
                className="inline-flex items-center rounded-full border border-white/30 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
                to="/login"
              >
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
