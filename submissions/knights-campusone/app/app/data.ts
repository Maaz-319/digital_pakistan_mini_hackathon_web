export const people: string[][] = [];
export const places = [
  "Room 12",
  "Lab 3",
  "Library",
  "Cafeteria",
  "Student centre",
  "Main courtyard",
  "Lab 1",
  "Lecture hall",
];
export const types = [
  "Projector",
  "Computer",
  "Cleanliness",
  "Furniture",
  "Water supply",
  "Accessibility",
  "Other",
];
export const statuses = [
  "Reported",
  "In progress",
  "Check repair",
  "Reopened",
  "Resolved",
];
export function similar(a: string, b: string) {
  const tokenize = (t: string) =>
    new Set(
      t
        .toLowerCase()
        .replace(/[^\p{L}\p{N} ]/gu, "")
        .split(/\s+/)
        .filter((x) => x.length > 1),
    );
  const l = tokenize(a),
    r = tokenize(b);
  return (
    [...l].filter((s) => r.has(s)).length /
    Math.max(1, new Set([...l, ...r]).size)
  );
}
export function aggregate(scores: number[]) {
  return scores
    .reduce((total, n, i) => total + n * [0.2, 0.3, 0.5][i], 0)
    .toFixed(2);
}
export const seed = () => ({
  issues: [
    {
      id: 147,
      place: "Room 12",
      kind: "Projector",
      title: "Projector has no signal",
      followers: [0],
      stage: 2,
      log: [
        "Talal reported a blank screen during class.",
        "Campus IT started work.",
        "Campus IT replaced the HDMI cable. Please test it.",
      ],
    },
    {
      id: 146,
      place: "Lab 3",
      kind: "Computer",
      title: "Computer 24 won’t start",
      followers: [0, 4],
      stage: 1,
      log: [
        "The power indicator stays off.",
        "IT support is checking the lab.",
      ],
    },
    {
      id: 145,
      place: "Library",
      kind: "Water supply",
      title: "Water cooler leaking",
      followers: [0, 1],
      stage: 4,
      log: [
        "Water collects below the cooler.",
        "Facilities replaced the tap.",
        "Aisha verified the repair.",
      ],
    },
    {
      id: 144,
      place: "Student centre",
      kind: "Cleanliness",
      title: "Bins need emptying",
      followers: [1],
      stage: 0,
      log: ["Bins near the main entrance are full."],
    },
  ].map((x, i) => ({
    ...x,
    priority: undefined as string | undefined,
    due: undefined as number | undefined,
    assigned: undefined as number | undefined,
    assignedName: undefined as string | undefined,
    created: Date.now() - [3, 7, 12, 28][i] * 3600000,
    checked: i === 0 ? Date.now() - 3600000 : 0,
    verified: 0,
    reopens: 0,
    escalated: false,
  })),
  food: [
    ["Chicken biryani", "Green Café", 220],
    ["Chicken biryani", "Campus Bites", 260],
    ["Chicken shawarma", "Green Café", 190],
    ["Chicken shawarma", "Campus Bites", 180],
    ["Lemonade", "Green Café", 60],
    ["Chai", "Campus Bites", 70],
    ["Lemonade", "Campus Bites", 80],
    ["Daal chawal", "Green Café", 160],
  ].map(([name, cafe, price], i) => ({
    name: String(name),
    cafe: String(cafe),
    price: Number(price),
    available: true,
    drink: [4, 5, 6].includes(i),
    ratings: {} as Record<string, number>,
  })),
  events: [
    {
      name: "Campus cleanup",
      club: "Green Society",
      location: "Main courtyard",
      day: 1,
      time: "09:00",
      cap: 15,
      joins: [1, 4],
      attended: [],
      bags: 3,
      need: 5,
      done: false,
    },
    {
      name: "Intro to web development",
      club: "Computing Society",
      location: "Lab 3",
      day: 2,
      time: "13:30",
      cap: 30,
      joins: [0],
      attended: [],
      bags: 0,
      need: 0,
      done: false,
    },
    {
      name: "Photography walk",
      club: "Arts Society",
      location: "Student centre",
      day: 4,
      time: "16:00",
      cap: 10,
      joins: [],
      attended: [],
      bags: 0,
      need: 0,
      done: false,
    },
  ].map((e) => ({
    ...e,
    day: new Date(Date.now() + 86400000 * e.day).toLocaleDateString("sv-SE"),
    attended: [] as number[],
    approved: true,
    photo: "",
  })),
  groups: [
    {
      name: "Programming Fundamentals",
      where: "Lab 1 · Thursday, 1 pm",
      members: [4],
      kind: "Study circle",
    },
    {
      name: "Computing Society",
      where: "Weekly coding sessions and workshops",
      members: [7, 1],
      kind: "Society",
    },
    {
      name: "Green Society",
      where: "Community service on campus",
      members: [1, 4],
      kind: "Society",
    },
    {
      name: "Database Systems",
      where: "Library · Friday, 2 pm",
      members: [0],
      kind: "Study circle",
    },
  ],
  items: [
    {
      name: "Black scientific calculator",
      where: "Library",
      lost: false,
      owner: 1,
      claim: -1,
      state: 0,
      hint: "",
    },
    {
      name: "Brown leather wallet",
      where: "Lab 3",
      lost: true,
      owner: 4,
      claim: -1,
      state: 0,
      hint: "",
    },
  ].map((a) => ({ ...a, day: new Date().toLocaleDateString("sv-SE") })),
  loans: [
    { name: "Graphing calculator", owner: 1, due: "", user: -1, state: 0 },
    {
      name: "Database Systems textbook",
      owner: 4,
      due: "",
      user: -1,
      state: 0,
    },
  ],
  topics: [
    {
      q: "How should I prepare for programming after premedical studies?",
      by: 3,
      answers: [
        {
          by: 4,
          text: "Start with small programs. In the first lab, try reading two marks and printing their average.",
        },
      ],
      flag: false,
      hidden: false,
    },
    {
      q: "What should I include in my first internship portfolio?",
      by: 1,
      answers: [] as { by: number; text: string }[],
      flag: false,
      hidden: false,
    },
  ],
  notes: [
    {
      who: [0],
      text: "Campus IT has requested a repair check in Room 12.",
      page: "reports",
      seen: [] as number[],
    },
    {
      who: [0],
      text: "Your place in Intro to web development is confirmed.",
      page: "events",
      seen: [] as number[],
    },
  ],
  bookings: [] as { by: number; to: number; slot: string; status: string }[],
  universities: [
    {
      name: "University of the Punjab",
      area: "Lahore",
      link: "https://pu.edu.pk/",
      programmes: "Computing at FCIT",
      saved: [] as number[],
    },
    {
      name: "UET Lahore",
      area: "Lahore",
      link: "https://www.uet.edu.pk/",
      programmes: "Engineering and computing",
      saved: [] as number[],
    },
  ],
  lessons: {} as Record<string, boolean>,
  verified: false,
  requested: false,
  adminCafe: true,
});
export type Data = ReturnType<typeof seed>;
export type Issue = Data["issues"][number];
export const openDuplicate = (
  db: Data,
  place: string,
  kind: string,
  title: string,
) =>
  db.issues.find(
    (x) =>
      x.stage !== 4 &&
      x.place === place &&
      x.kind === kind &&
      (kind !== "Other" || similar(x.title, title) > 0.25),
  );
export function allowed(
  stage: number,
  to: number,
  officer: boolean,
  member: boolean,
) {
  if (officer)
    return (
      ((stage === 0 || stage === 3) && to === 1) || (stage === 1 && to === 2)
    );
  return member && stage === 2 && (to === 3 || to === 4);
}
export function combos(food: Data["food"], limit: number) {
  const available = food.filter((x) => x.available);
  return available
    .filter((f) => !f.drink)
    .flatMap((f) =>
      available
        .filter(
          (d) => d.drink && f.cafe === d.cafe && d.price + f.price <= limit,
        )
        .map((d) => ({
          ...f,
          name: f.name + " + " + d.name,
          price: f.price + d.price,
        })),
    )
    .sort((a, b) => a.price - b.price);
}

export function needsReview(x: Issue, now = Date.now()) {
  return (
    x.stage !== 4 &&
    (x.escalated ||
      x.stage === 3 ||
      ([0, 1].includes(x.stage) && now >= (x.due || x.created + 86400000)))
  );
}
export function matches(a: Data["items"][number], o: Data["items"][number]) {
  return (
    o.owner !== a.owner &&
    o.lost !== a.lost &&
    o.state === 0 &&
    o.where === a.where &&
    Math.abs(Date.parse(o.day) - Date.parse(a.day)) <= 604800000 &&
    similar(o.name, a.name) > 0.2
  );
}
