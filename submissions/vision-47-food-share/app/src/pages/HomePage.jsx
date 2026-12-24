import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  Clock,
  HandHeart,
  MapPin,
  Store,
  Users,
  Utensils,
} from "lucide-react";
import {
  Burst,
  Count,
  Magnetic,
  Photo,
} from "../components/common/MotionPrimitives.jsx";
import { formatDonationCategory } from "../components/donations/DonationCard.jsx";
import { listAvailableDonations } from "../services/donationService.js";
import { createDonationImageUrl } from "../services/donationImageService.js";
import {
  getPickupUrgency,
  isDonationEligibleAt,
  sortDonationsByUrgency,
} from "../utils/donationPriority.js";

const categoryOptions = [
  ["", "All"],
  ["prepared_meals", "Prepared Meals"],
  ["bakery", "Bakery"],
  ["fresh_produce", "Fruits & Vegetables"],
  ["pantry_staples", "Pantry Staples"],
  ["other", "Other"],
];

const tones = ["bg-butter", "bg-peach", "bg-lime", "bg-ivory border border-ink/15"];

const journeySteps = [
  {
    icon: Utensils,
    title: "Surplus Food",
    text: "A kitchen, bakery, shop, or home has good food left over.",
  },
  {
    icon: Store,
    title: "Donor",
    text: "The donor lists it with quantity, safety disclosures, and a pickup deadline.",
  },
  {
    icon: MapPin,
    title: "FoodShare",
    text: "The listing appears to nearby receivers with coarse public map markers.",
  },
  {
    icon: HandHeart,
    title: "Recipient",
    text: "A community kitchen or charity requests an amount and confirms handover.",
  },
  {
    icon: Users,
    title: "Less Food Waste",
    text: "Both parties confirm collection so good food gets served instead of wasted.",
  },
];

const roleCards = [
  {
    icon: Store,
    title: "Food Donors",
    description:
      "Restaurants, bakeries, grocers, and households with safe surplus food to spare.",
    cta: "Share food",
    to: "/donor/donations/new",
  },
  {
    icon: HandHeart,
    title: "Food Recipients",
    description:
      "People and volunteer teams looking for available food donations near them.",
    cta: "Find food",
    to: "/donations",
  },
  {
    icon: Users,
    title: "NGOs and Organizations",
    description:
      "Shelters and community kitchens coordinating timely pickups for many.",
    cta: "Join FoodShare",
    to: "/register",
  },
];

function Hero({ liveCount, topDonation }) {
  const navigate = useNavigate();
  const mx = useMotionValue(-500);
  const my = useMotionValue(-500);
  const { scrollY } = useScroll();
  const lift = useTransform(scrollY, [0, 800], [0, -100]);
  const glow = useTransform(
    [mx, my],
    ([a, b]) => `radial-gradient(450px at ${a}px ${b}px, rgba(255,255,255,0.8), transparent)`,
  );

  return (
    <section
      className="relative grid min-h-screen items-center gap-10 overflow-hidden px-5 pb-20 pt-32 md:px-12 lg:grid-cols-[1.25fr_1fr]"
      id="top"
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        mx.set(event.clientX - rect.left);
        my.set(event.clientY - rect.top);
      }}
    >
      {[
        "bg-peach -left-20 -top-20",
        "bg-butter right-0 top-1/3",
        "bg-tomato/40 -bottom-32 left-1/3",
      ].map((cls, index) => (
        <motion.div
          animate={{ x: [0, 60, 0], y: [0, -40, 0] }}
          aria-hidden="true"
          className={`pointer-events-none absolute h-[30rem] w-[30rem] rounded-full blur-3xl ${cls}`}
          key={cls}
          transition={{ duration: 12 + index * 3, repeat: Infinity }}
        />
      ))}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: glow }}
      />

      <div className="relative z-10">
        <h1 className="font-display text-[15.5vw] font-extrabold leading-[0.88] tracking-tight text-ink sm:text-[13vw] lg:text-[7.8vw]">
          {["Good Food.", "Shared", "Better."].map((line, index) => (
            <span className="block overflow-hidden pb-2" key={line}>
              <motion.span
                animate={{ y: 0 }}
                className={`block ${index ? "text-tomato" : ""}`}
                initial={{ y: "110%" }}
                transition={{ delay: index * 0.12, duration: 0.7 }}
              >
                {line}
              </motion.span>
            </span>
          ))}
        </h1>
        <p className="my-7 max-w-md text-lg leading-relaxed text-ink/85">
          Surplus food from Pakistan’s kitchens, bakeries, shops, and homes—matched
          with community kitchens and organizations who can collect it on time.
        </p>
        <div className="flex flex-wrap gap-3">
          <Magnetic
            className="bg-ink text-ivory hover:bg-tomato"
            onClick={() => navigate("/donor/donations/new")}
          >
            Share Food
          </Magnetic>
          <Magnetic
            className="bg-tomato text-white hover:bg-ink"
            onClick={() => navigate("/donations")}
          >
            Discover Food
          </Magnetic>
        </div>
      </div>

      <motion.div
        className="relative z-10 h-[26rem] sm:h-[32rem] md:h-[36rem]"
        style={{ y: lift }}
      >
        <Photo
          alt={
            topDonation
              ? topDonation.title
              : "Warm bowl of authentic Pakistani chicken biryani on ivory linen"
          }
          className="absolute right-0 top-0 h-4/5 w-3/4 rounded-b-3xl rounded-t-full shadow-2xl"
          src={topDonation?.imageUrl || "/images/hero-biryani.jpg"}
        />
        <motion.div
          animate={{ y: [0, -18, 0], rotate: [-6, 0, -6] }}
          className="absolute bottom-0 left-0 aspect-square w-1/2"
          transition={{ duration: 6, repeat: Infinity }}
        >
          <motion.div
            className="h-full w-full cursor-grab"
            drag
            dragSnapToOrigin
            whileHover={{ scale: 1.08 }}
            whileTap={{ rotate: 180, scale: 1.1 }}
          >
            <Photo
              alt="Freshly baked warm tandoori naan flatbreads on a ceramic plate"
              className="pointer-events-none h-full w-full rounded-full border-8 border-ivory shadow-xl"
              src="/images/hero-naan.jpg"
            />
          </motion.div>
        </motion.div>
        <div className="absolute bottom-8 right-4 rotate-3 rounded-2xl bg-lime p-4 font-semibold text-ink shadow-lg">
          {topDonation ? (
            <Link className="block hover:underline" to={`/donations/${topDonation.id}`}>
              {topDonation.available_quantity} {topDonation.unit} in {topDonation.pickup_area}
              <br />
              <span className="text-sm font-normal">
                {liveCount} live {liveCount === 1 ? "listing" : "listings"} available
              </span>
            </Link>
          ) : (
            <>
              0 live listings right now
              <br />
              <span className="text-sm font-normal">Be the first to share food</span>
            </>
          )}
        </div>
      </motion.div>
    </section>
  );
}

function Marquee() {
  const text = "Good food. Shared better. Rescue a meal. Feed a neighbour. ";
  return (
    <div
      aria-hidden="true"
      className="-rotate-2 scale-105 overflow-hidden whitespace-nowrap bg-ink py-5 text-lime"
    >
      <motion.div
        animate={{ x: ["0%", "-50%"] }}
        className="inline-block font-display text-3xl font-extrabold md:text-4xl"
        transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
      >
        {text.repeat(6)}
      </motion.div>
    </div>
  );
}

function SwipeCard({ item, onSwipe, top, depth, now }) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-18, 18]);
  const yes = useTransform(x, [20, 100], [0, 1]);
  const no = useTransform(x, [-100, -20], [1, 0]);
  const pickup = getPickupUrgency(item.pickup_deadline, now);

  return (
    <motion.div
      animate={{ scale: 1 - depth * 0.06, y: depth * 22 }}
      className="absolute inset-0 cursor-grab touch-pan-y overflow-hidden rounded-[2rem] bg-white text-ink shadow-2xl"
      drag={top ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.9}
      onDragEnd={(_, info) => {
        if (Math.abs(info.offset.x) > 90) onSwipe(info.offset.x > 0);
      }}
      style={{ x, rotate, zIndex: 10 - depth }}
    >
      <Photo
        alt={`Food image for ${item.title}`}
        className="pointer-events-none h-2/3 w-full"
        src={item.imageUrl}
      />
      <div className="space-y-1 p-4 text-left">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            pickup.approaching ? "bg-tomato text-white" : "bg-lime text-ink"
          }`}
        >
          <Clock className="h-3 w-3" />
          {pickup.label} left
        </span>
        <h3 className="truncate font-display text-2xl font-extrabold">
          {item.title}
        </h3>
        <p className="text-sm font-medium text-ink/75">
          {item.available_quantity} {item.unit}, {item.pickup_area}
        </p>
      </div>
      <motion.b
        className="absolute left-4 top-6 -rotate-12 rounded-xl bg-lime px-4 py-2 font-display text-2xl font-extrabold text-ink"
        style={{ opacity: yes }}
      >
        View
      </motion.b>
      <motion.b
        className="absolute right-4 top-6 rotate-12 rounded-xl bg-ink px-4 py-2 font-display text-2xl font-extrabold text-white"
        style={{ opacity: no }}
      >
        Skip
      </motion.b>
    </motion.div>
  );
}

function SwipeDeck({ items, loading, error, onRetry, onOpenDonation, now }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (index >= items.length) {
      setIndex(0);
    }
  }, [index, items.length]);

  const deckCount = Math.min(3, items.length);
  const swipe = (interested) => {
    if (!items.length) return;
    const current = items[index % items.length];
    if (interested) {
      onOpenDonation(current);
      return;
    }
    setIndex((currentIdx) => (currentIdx + 1) % items.length);
  };

  return (
    <section className="overflow-hidden bg-peach px-5 py-24 text-center md:px-12">
      <h2 className="mb-4 font-display text-5xl font-extrabold leading-[0.95] tracking-tight text-ink md:text-7xl">
        Swipe to rescue.
      </h2>
      <p className="mb-10 text-lg text-ink/80">
        {items.length > 0
          ? "Live surplus food listings. Swipe right to open details and request, left to skip."
          : "Only real, active donations appear here — no placeholder food listings."}
      </p>

      {loading ? (
        <div
          className="mx-auto max-w-md rounded-[2rem] bg-white/80 p-10 text-sm font-semibold text-ink/75 shadow-lg"
          role="status"
        >
          Loading live donations…
        </div>
      ) : error ? (
        <div
          className="mx-auto max-w-md rounded-[2rem] bg-white p-8 text-ink shadow-lg"
          role="alert"
        >
          <p className="font-semibold">Could not load live donations.</p>
          <p className="mt-2 text-sm text-ink/70">{error}</p>
          <button
            className="mt-5 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-ivory transition hover:bg-tomato"
            onClick={onRetry}
            type="button"
          >
            Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="mx-auto max-w-md rounded-[2rem] border-2 border-dashed border-ink/25 bg-ivory/80 p-10 text-center">
          <p className="font-display text-2xl font-extrabold text-ink">
            No live donations right now
          </p>
          <p className="mt-2 text-sm text-ink/75">
            When donors publish food, it will appear right here to swipe and request.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-ivory transition hover:bg-tomato"
              to="/donor/donations/new"
            >
              Share food
            </Link>
            <Link
              className="rounded-full border border-ink bg-white px-6 py-3 text-sm font-semibold text-ink transition hover:bg-butter"
              to="/donations"
            >
              Open map & list
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="relative mx-auto mb-20 h-96 w-full max-w-xs">
            {Array.from({ length: deckCount }, (_, depth) => {
              const item = items[(index + depth) % items.length];
              return (
                <SwipeCard
                  depth={depth}
                  item={item}
                  key={`${item.id}-${index + depth}`}
                  now={now}
                  onSwipe={swipe}
                  top={depth === 0}
                />
              );
            })}
          </div>
          <div className="flex flex-wrap justify-center gap-4">
            <Magnetic className="bg-ink text-white" onClick={() => swipe(false)}>
              Skip
            </Magnetic>
            <Magnetic className="bg-tomato text-white" onClick={() => swipe(true)}>
              View & request
            </Magnetic>
          </div>
        </>
      )}
    </section>
  );
}

function LiveDiscover({ items, loading, error, onRetry, now }) {
  const [selectedCat, setSelectedCat] = useState("");
  const [query, setQuery] = useState("");

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (item) =>
        (!selectedCat || item.category === selectedCat) &&
        (!q ||
          `${item.title} ${item.pickup_area}`
            .toLowerCase()
            .includes(q)),
    );
  }, [items, query, selectedCat]);

  return (
    <section className="scroll-mt-10 px-5 py-24 md:px-12" id="discover">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2 className="mb-4 font-display text-5xl font-extrabold leading-[0.95] tracking-tight text-ink md:text-7xl">
              Food looking for
              <br />a table.
            </h2>
            <p className="max-w-lg text-ink/75">
              Live active donations sorted by pickup urgency. Exact pickup
              locations stay private until a request is accepted.
            </p>
          </div>
          <Link
            className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm font-semibold text-ivory transition hover:bg-tomato"
            to="/donations"
          >
            Open map & full list <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <input
          aria-label="Search live food or pickup area"
          className="mb-4 w-full max-w-md rounded-xl border border-ink/20 bg-white p-3 text-ink"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search food or pickup area"
          value={query}
        />

        <div className="mb-8 flex flex-wrap gap-2">
          {categoryOptions.map(([value, label]) => (
            <button
              aria-pressed={selectedCat === value}
              className={`rounded-full border border-ink px-5 py-2 text-sm font-semibold transition ${
                selectedCat === value
                  ? "bg-ink text-ivory"
                  : "bg-ivory text-ink hover:bg-butter"
              }`}
              key={value || "all"}
              onClick={() => setSelectedCat(value)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <p
            className="rounded-[2rem] border border-ink/10 bg-white p-8 text-sm font-medium text-ink/75"
            role="status"
          >
            Loading available donations…
          </p>
        ) : error ? (
          <div
            className="rounded-[2rem] border border-tomato bg-peach/40 p-6 text-sm text-ink"
            role="alert"
          >
            <p className="font-semibold">{error}</p>
            <button
              className="mt-4 rounded-full bg-ink px-5 py-2.5 text-xs font-semibold text-ivory"
              onClick={onRetry}
              type="button"
            >
              Try again
            </button>
          </div>
        ) : shown.length === 0 ? (
          <div className="rounded-[2rem] border-2 border-dashed border-ink/20 bg-white p-10 text-center">
            <p className="font-display text-2xl font-extrabold text-ink">
              {items.length > 0
                ? "No live donations match these filters"
                : "No live donations available right now"}
            </p>
            <p className="mt-2 text-sm text-ink/70">
              {items.length > 0
                ? "Try clearing your search or choosing another category."
                : "Check back soon or publish a surplus-food listing if you have food to share."}
            </p>
            {items.length === 0 ? (
              <Link
                className="mt-5 inline-flex rounded-full bg-tomato px-6 py-3 text-sm font-semibold text-white transition hover:bg-ink"
                to="/donor/donations/new"
              >
                Share food
              </Link>
            ) : null}
          </div>
        ) : (
          <motion.div className="grid gap-6 md:grid-cols-2" layout>
            <AnimatePresence>
              {shown.map((item) => {
                const pickup = getPickupUrgency(item.pickup_deadline, now);
                return (
                  <motion.article
                    animate={{ opacity: 1 }}
                    className={`grid overflow-hidden rounded-[2rem] border bg-white shadow-sm sm:grid-cols-2 ${
                      pickup.approaching
                        ? "border-tomato ring-2 ring-tomato/30"
                        : "border-ink/10"
                    }`}
                    exit={{ opacity: 0 }}
                    initial={{ opacity: 0 }}
                    key={item.id}
                    layout
                    whileHover={{ y: -6, rotate: -0.5 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Photo
                      alt={`Food image for ${item.title}`}
                      className="min-h-56"
                      src={item.imageUrl}
                    />
                    <div className="flex flex-col justify-between gap-4 p-6">
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-block rounded-full bg-butter px-3 py-1 text-xs font-semibold text-ink">
                            {formatDonationCategory(item.category)}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                              pickup.approaching
                                ? "bg-tomato text-white"
                                : "bg-lime text-ink"
                            }`}
                          >
                            <Clock className="h-3 w-3" />
                            {pickup.label} left
                          </span>
                        </div>
                        <h3 className="font-display text-3xl font-extrabold text-ink">
                          {item.title}
                        </h3>
                        <p className="font-semibold text-tomato">
                          {item.available_quantity} {item.unit} available
                        </p>
                        <p className="flex items-center gap-2 text-sm text-ink/80">
                          <MapPin className="h-4 w-4 shrink-0 text-tomato" />
                          {item.pickup_area}
                        </p>
                      </div>
                      <Link
                        className="inline-flex w-fit items-center justify-center rounded-full bg-tomato px-6 py-3 text-sm font-semibold text-white transition hover:bg-ink"
                        to={`/donations/${item.id}`}
                      >
                        View details
                      </Link>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </section>
  );
}

function ShareCallout() {
  return (
    <section className="bg-tomato px-5 py-24 text-white md:px-12" id="share">
      <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <h2 className="mb-6 font-display text-5xl font-extrabold leading-[0.95] tracking-tight md:text-7xl">
            Cooked too much?
            <br />
            Pass it on.
          </h2>
          <p className="max-w-md text-lg leading-relaxed text-white/90">
            Publish surplus food in minutes with quantity, pickup deadline,
            allergen and storage disclosures, and a single pickup pin.
          </p>
        </div>
        <div className="rounded-[2rem] bg-white/15 p-8 backdrop-blur-sm">
          <ul className="space-y-4 text-base font-semibold">
            <li className="flex items-center gap-3">
              <span className="h-3 w-3 rounded-full bg-lime" />
              Exact pickup address stays private until a request is accepted
            </li>
            <li className="flex items-center gap-3">
              <span className="h-3 w-3 rounded-full bg-butter" />
              Draft, publish, edit, or cancel listings anytime
            </li>
            <li className="flex items-center gap-3">
              <span className="h-3 w-3 rounded-full bg-peach" />
              Two-party confirmation keeps pickup records honest
            </li>
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              className="inline-flex items-center gap-2 rounded-full bg-lime px-7 py-4 text-sm font-semibold text-ink transition hover:bg-butter"
              to="/donor/donations/new"
            >
              List a donation <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              className="inline-flex items-center rounded-full border-2 border-white px-7 py-4 text-sm font-semibold text-white transition hover:bg-white hover:text-tomato"
              to="/register"
            >
              Create donor account
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function Journey() {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing) return undefined;
    const timer = setInterval(
      () => setActive((value) => (value + 1) % journeySteps.length),
      2800,
    );
    return () => clearInterval(timer);
  }, [playing]);

  const select = (nextIndex) => {
    setPlaying(false);
    setActive((nextIndex + journeySteps.length) % journeySteps.length);
  };

  const step = journeySteps[active];
  const StepIcon = step.icon;

  return (
    <section
      className="scroll-mt-10 overflow-hidden bg-butter px-5 py-24 md:px-12"
      id="journey"
    >
      <div className="mx-auto max-w-5xl">
        <h2 className="mb-10 font-display text-5xl font-extrabold leading-[0.95] tracking-tight text-ink md:text-7xl">
          From spare to shared.
        </h2>

        <div className="relative mb-10 flex justify-between">
          <div className="absolute inset-x-6 top-1/2 -mt-1 h-2 rounded bg-white">
            <motion.div
              animate={{ width: `${active * 25}%` }}
              className="h-full rounded bg-tomato"
            />
          </div>
          {journeySteps.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.button
                animate={{ scale: active === idx ? 1.25 : 1 }}
                aria-label={item.title}
                aria-pressed={active === idx}
                className={`relative grid h-12 w-12 place-items-center rounded-full border-4 border-white md:h-20 md:w-20 ${
                  idx <= active ? "bg-tomato text-white" : "bg-ivory text-ink"
                }`}
                key={item.title}
                onClick={() => select(idx)}
                type="button"
                whileTap={{ scale: 0.85 }}
              >
                <Icon className="h-5 w-5 md:h-7 md:w-7" />
              </motion.button>
            );
          })}
        </div>

        <motion.div
          animate={{ opacity: 1, x: 0, rotate: 0 }}
          className="mx-auto min-h-72 max-w-xl cursor-grab touch-pan-y rounded-[2rem] bg-ink p-8 text-center text-ivory shadow-xl"
          drag="x"
          dragSnapToOrigin
          initial={{ opacity: 0, x: 70, rotate: 3 }}
          key={active}
          onDragEnd={(_, info) => {
            if (Math.abs(info.offset.x) > 60) {
              select(active + (info.offset.x < 0 ? 1 : -1));
            }
          }}
        >
          <motion.div
            animate={{ y: [0, -12, 0], rotate: [-6, 6, -6] }}
            className="inline-block text-lime"
            transition={{ duration: 2, repeat: Infinity }}
          >
            <StepIcon size={72} />
          </motion.div>
          <h3 className="my-3 font-display text-4xl font-extrabold">{step.title}</h3>
          <p className="text-lg text-ivory/85">{step.text}</p>
        </motion.div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Magnetic className="bg-ivory text-ink" onClick={() => select(active - 1)}>
            Back
          </Magnetic>
          <Magnetic
            className="bg-ink text-ivory"
            onClick={() => setPlaying((current) => !current)}
          >
            {playing ? "Pause" : "Play"}
          </Magnetic>
          <Magnetic
            className="bg-tomato text-white"
            onClick={() => select(active + 1)}
          >
            Next step
          </Magnetic>
        </div>
      </div>
    </section>
  );
}

function Impact({ items, loading, error }) {
  const stats = useMemo(() => {
    const activeListings = items.length;
    const totalAvailableUnits = Math.round(
      items.reduce((sum, item) => sum + Number(item.available_quantity || 0), 0),
    );
    const uniqueAreas = new Set(
      items.map((item) => (item.pickup_area || "").trim().toLowerCase()).filter(Boolean),
    ).size;
    const uniqueCategories = new Set(
      items.map((item) => item.category).filter(Boolean),
    ).size;

    return [
      { value: activeListings, label: "active donations right now", color: "text-lime" },
      { value: totalAvailableUnits, label: "units currently available", color: "text-peach" },
      { value: uniqueAreas, label: "pickup areas covered", color: "text-butter" },
      { value: uniqueCategories, label: "food categories active", color: "text-tomato" },
    ];
  }, [items]);

  return (
    <section
      className="scroll-mt-10 bg-ink px-5 py-24 text-ivory md:px-12"
      id="impact"
    >
      <div className="mx-auto max-w-7xl">
        <h2 className="mb-4 font-display text-5xl font-extrabold leading-[0.95] tracking-tight md:text-7xl">
          Impact, live.
        </h2>
        <p className="mb-10 text-ivory/75">
          {loading
            ? "Loading live counts from active donations…"
            : error
              ? "Live counts are temporarily unavailable."
              : "Real-time counts calculated directly from currently active published donations."}
        </p>
        <div className="grid gap-x-16 md:grid-cols-2">
          {stats.map((stat) => (
            <div className="border-t border-white/20 py-8" key={stat.label}>
              <p
                className={`font-display text-7xl font-extrabold md:text-9xl ${stat.color}`}
              >
                {loading || error ? "—" : <Count to={stat.value} />}
              </p>
              <p className="text-xl text-ivory/85">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Roles() {
  const [selected, setSelected] = useState(0);

  return (
    <section className="scroll-mt-10 px-5 py-24 md:px-12" id="roles">
      <div className="mx-auto max-w-7xl">
        <h2 className="mb-10 font-display text-5xl font-extrabold leading-[0.95] tracking-tight text-ink md:text-7xl">
          Where do you
          <br />
          come in?
        </h2>
        <div className="flex flex-col gap-4 md:flex-row">
          {roleCards.map((role, index) => {
            const Icon = role.icon;
            return (
              <motion.div
                className={`flex min-h-72 cursor-pointer flex-col justify-between gap-6 rounded-[2rem] p-8 ${tones[index]} ${
                  selected === index ? "md:flex-[2]" : "md:flex-1"
                }`}
                key={role.title}
                layout
                onClick={() => setSelected(index)}
                onFocus={() => setSelected(index)}
                onPointerEnter={() => setSelected(index)}
              >
                <Icon className="h-12 w-12 text-ink" />
                <div>
                  <h3 className="mb-2 font-display text-3xl font-extrabold text-ink">
                    {role.title}
                  </h3>
                  <p className="mb-5 text-ink/80">{role.description}</p>
                  <Link
                    className="inline-flex items-center justify-center rounded-full bg-ink px-6 py-3 text-sm font-semibold text-ivory transition hover:bg-tomato"
                    to={role.to}
                  >
                    {role.cta}
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [burstCount, setBurstCount] = useState(0);

  const loadLiveDonations = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const records = await listAvailableDonations();
      const withImages = await Promise.all(
        records.map(async (donation) => {
          try {
            return {
              ...donation,
              imageUrl: await createDonationImageUrl(donation.image_path),
            };
          } catch {
            return { ...donation, imageUrl: "" };
          }
        }),
      );
      setDonations(withImages);
    } catch (loadError) {
      setError(loadError.message || "Could not load available donations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLiveDonations();
  }, [loadLiveDonations]);

  useEffect(() => {
    const timerId = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timerId);
  }, []);

  const liveDonations = useMemo(
    () =>
      sortDonationsByUrgency(
        donations.filter((donation) => isDonationEligibleAt(donation, now)),
      ),
    [donations, now],
  );

  const handleOpenDonation = (item) => {
    setBurstCount((count) => count + 1);
    navigate(`/donations/${item.id}`);
  };

  return (
    <>
      <Burst trigger={burstCount} />
      <Hero liveCount={liveDonations.length} topDonation={liveDonations[0] || null} />
      <Marquee />
      <SwipeDeck
        error={error}
        items={liveDonations}
        loading={loading}
        now={now}
        onOpenDonation={handleOpenDonation}
        onRetry={() => void loadLiveDonations()}
      />
      <LiveDiscover
        error={error}
        items={liveDonations}
        loading={loading}
        now={now}
        onRetry={() => void loadLiveDonations()}
      />
      <ShareCallout />
      <Journey />
      <Impact error={error} items={liveDonations} loading={loading} />
      <Roles />
    </>
  );
}
