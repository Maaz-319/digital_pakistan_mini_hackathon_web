export type Vendor = {
  managed: boolean;
  name: string;
  owner: number;
  hours: string;
  location: string;
  status: string;
  reviews: { mine: boolean; stars: number; body: string; at: string }[];
};
export type Dish = {
  name: string;
  cafe: string;
  price: number;
  drink: boolean;
  available: boolean;
  ratings: Record<string, number>;
  rating: number;
  count: number;
  serving?: string;
  category?: string;
  special?: boolean;
  updated?: string;
  favorite: boolean;
  photo?: number;
  archived?: boolean;
  history?: { price: number; at: string }[];
};
export type Guide = {
  name: string;
  id: number;
  role: string;
  status: string;
  background: string;
  expertise: string;
  languages: string;
  mode: string;
  bio: string;
  slots: string[];
  rating: number | null;
  completed: number;
};
export type Appointment = {
  by: number;
  to: number;
  slot: string;
  goal?: string;
  status: string;
  mode?: string;
  stars?: number;
};
export type Topic = {
  q: string;
  by: number;
  program?: string;
  saved?: boolean;
  following?: boolean;
  flag: boolean;
  accepted?: number;
  answers: { by: number; text: string; total?: number; voted?: boolean }[];
};
export type Services = {
  muted: string[];
  reviews: {
    index: number;
    q: string;
    answers: string[];
    hidden: boolean;
    appeal: string;
    reason: string;
    final: boolean;
  }[];
  disputes: {
    index: number;
    name: string;
    state: number;
    due: string;
    reason: string;
  }[];
  decisions?: {
    subject: string;
    decision: string;
    reason: string;
    at: string;
    by: string;
  }[];
  activity?: { loans?: number; returned?: number };
  vendors: Vendor[];
  managers: { id: number; name: string }[];
  guides: Guide[];
  reports: { by: number; other: number; closed: boolean; reason: string }[];
  jobs: {
    id: number;
    by: number;
    name: string;
    title: string;
    body: string;
    url: string;
    due: string;
    status: string;
  }[];
  graduates: {
    id: number;
    name: string;
    degree: string;
    year: number;
    status: string;
  }[];
  scores: {
    label: string;
    marks: number[];
    weights: number[];
    target: number;
  }[];
};
export function merit(marks: number[], weights: number[], target: number) {
  if (
    !marks.concat(weights, [target]).every((n) => n >= 0 && n <= 100) ||
    Math.abs(weights.reduce((a, b) => a + b, 0) - 100) > 0.0001 ||
    !weights[2]
  )
    return null;
  const contributions = marks.map((m, i) => (m * weights[i]) / 100);
  const required =
    ((target - contributions[0] - contributions[1]) * 100) / weights[2];
  return {
    aggregate: contributions.reduce((a, b) => a + b, 0).toFixed(2),
    required:
      required > 100.0000001
        ? null
        : Math.max(0, Math.ceil(required * 100 - 1e-8) / 100),
    contributions,
  };
}
export function fit(
  g: Guide,
  subject: string,
  background: string,
  language: string,
  mode: string,
) {
  const queries = [subject, background, language, mode],
    values = [g.expertise, g.background, g.languages, g.mode],
    weights = [30, 25, 15, 10];
  let score = g.slots.length ? 20 : 0,
    total = 20;
  const reasons: string[] = g.slots.length ? ["Available"] : [];
  queries.forEach((q, i) => {
    if (q.trim()) {
      total += weights[i];
      if (values[i].toLowerCase().includes(q.trim().toLowerCase())) {
        score += weights[i];
        reasons.push(["Subject", "Background", "Language", "Format"][i]);
      }
    }
  });
  return { score: Math.round((score * 100) / total), reasons };
}
export function pairs(menu: Dish[], budget: number) {
  const live = menu.filter((x) => x.available && !x.archived);
  return live
    .filter((x) => !x.drink)
    .flatMap((x) =>
      live
        .filter(
          (y) => y.cafe === x.cafe && y.drink && x.price + y.price <= budget,
        )
        .map((y) => ({
          ...x,
          name: x.name + " + " + y.name,
          serving: [x.serving || "Standard", y.serving || "Standard"].join(
            " + ",
          ),
          price: x.price + y.price,
        })),
    )
    .sort((a, b) => a.price - b.price);
}
