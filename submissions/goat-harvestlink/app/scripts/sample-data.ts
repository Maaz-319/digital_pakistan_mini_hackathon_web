import type { Enums } from "@/lib/supabase/database.types";

// docs/SAMPLE_DATA_AND_DEMO.md sections 4 and 5. Every person, business and price is invented.
// Quantities in maund, prices in rupees per maund, days relative to today.

type AccountKey =
  | "admin"
  | "agent"
  | "agent2"
  | "buyer.faisalabad"
  | "buyer.lahore"
  | "buyer.multan"
  | "storage"
  | "transport"
  | "buyer.new";

export type SampleAccount = {
  key: AccountKey;
  role: Enums<"user_role">;
  name: string;
  organization: string;
  town: string;
  /** Approved unless it shows an account that still waits. */
  isWaiting?: boolean;
};

export const accountEmail = ({ key }: Pick<SampleAccount, "key">): string =>
  `${key}@example.com`;

export const accounts: SampleAccount[] = [
  {
    key: "admin",
    role: "admin",
    name: "Ayesha",
    organization: "HarvestLink",
    town: "lahore",
  },
  {
    key: "agent",
    role: "agent",
    name: "Bilal",
    organization: "Okara Kisan Dost (Sample)",
    town: "okara",
  },
  {
    key: "agent2",
    role: "agent",
    name: "Hina",
    organization: "Sheikhupura Agri Point (Sample)",
    town: "sheikhupura",
  },
  {
    key: "buyer.faisalabad",
    role: "buyer",
    name: "Sana",
    organization: "Lyall Foods (Sample)",
    town: "faisalabad",
  },
  {
    key: "buyer.lahore",
    role: "buyer",
    name: "Omar",
    organization: "Ravi Traders (Sample)",
    town: "lahore",
  },
  {
    key: "buyer.multan",
    role: "buyer",
    name: "Zain",
    organization: "Multan Fresh (Sample)",
    town: "multan",
  },
  {
    key: "storage",
    role: "storage_provider",
    name: "Rafiq",
    organization: "Okara Cold Store (Sample)",
    town: "okara",
  },
  {
    key: "transport",
    role: "transport_provider",
    name: "Imran",
    organization: "Sutlej Goods (Sample)",
    town: "okara",
  },
  {
    key: "buyer.new",
    role: "buyer",
    name: "Nadia",
    organization: "Sahiwal Mart (Sample)",
    town: "sahiwal",
    isWaiting: true,
  },
];

const kinds = { farmer: 1, farm: 2, lot: 3, requirement: 4, facility: 5, vehicle: 6 };

/** The same id every time, so that a second run changes the same rows. */
export function sampleId(kind: keyof typeof kinds, number: number): string {
  return `5a3b1e00-0000-4000-8000-${String(kinds[kind] * 1000 + number).padStart(12, "0")}`;
}

/** H1 to H8, each with its own farmer and farm. */
export const harvests: {
  agent: "agent" | "agent2";
  farmer: string;
  crop: string;
  quantity: number;
  grade: Enums<"quality_grade">;
  town: string;
}[] = [
  {
    agent: "agent",
    farmer: "Muhammad Aslam",
    crop: "potato",
    quantity: 250,
    grade: "B",
    town: "okara",
  },
  {
    agent: "agent",
    farmer: "Rehmat Bibi",
    crop: "tomato",
    quantity: 60,
    grade: "A",
    town: "pakpattan",
  },
  {
    agent: "agent",
    farmer: "Ghulam Rasool",
    crop: "onion",
    quantity: 350,
    grade: "B",
    town: "depalpur",
  },
  {
    agent: "agent2",
    farmer: "Tariq Mehmood",
    crop: "wheat",
    quantity: 200,
    grade: "A",
    town: "sheikhupura",
  },
  {
    agent: "agent2",
    farmer: "Abdul Ghafoor",
    crop: "wheat",
    quantity: 150,
    grade: "B",
    town: "nankana_sahib",
  },
  {
    agent: "agent2",
    farmer: "Shabbir Hussain",
    crop: "wheat",
    quantity: 250,
    grade: "B",
    town: "faisalabad",
  },
  {
    agent: "agent2",
    farmer: "Nasreen Akhtar",
    crop: "rice",
    quantity: 225,
    grade: "A",
    town: "gujranwala",
  },
  {
    agent: "agent",
    farmer: "Yousaf Ali",
    crop: "maize",
    quantity: 300,
    grade: "B",
    town: "sahiwal",
  },
];

export const MIN_LOT_MAUND = 20;

/** R1 to R13, all delivered to the buyer. */
export const requirements: {
  buyer: "buyer.faisalabad" | "buyer.lahore" | "buyer.multan";
  crop: string;
  quantity: number;
  minGrade: Enums<"quality_grade">;
  price: number;
  town: string;
  neededFrom: number;
  deadline: number;
}[] = [
  {
    buyer: "buyer.lahore",
    crop: "potato",
    quantity: 250,
    minGrade: "B",
    price: 2130,
    town: "lahore",
    neededFrom: 0,
    deadline: 7,
  },
  {
    buyer: "buyer.multan",
    crop: "potato",
    quantity: 250,
    minGrade: "B",
    price: 2200,
    town: "multan",
    neededFrom: 0,
    deadline: 7,
  },
  {
    buyer: "buyer.lahore",
    crop: "potato",
    quantity: 100,
    minGrade: "C",
    price: 2080,
    town: "sahiwal",
    neededFrom: 0,
    deadline: 5,
  },
  {
    buyer: "buyer.faisalabad",
    crop: "potato",
    quantity: 250,
    minGrade: "B",
    price: 2190,
    town: "faisalabad",
    neededFrom: 9,
    deadline: 16,
  },
  {
    buyer: "buyer.lahore",
    crop: "potato",
    quantity: 200,
    minGrade: "A",
    price: 2350,
    town: "lahore",
    neededFrom: 0,
    deadline: 7,
  },
  {
    buyer: "buyer.lahore",
    crop: "tomato",
    quantity: 60,
    minGrade: "B",
    price: 4200,
    town: "lahore",
    neededFrom: 0,
    deadline: 2,
  },
  {
    buyer: "buyer.faisalabad",
    crop: "tomato",
    quantity: 60,
    minGrade: "B",
    price: 3950,
    town: "sahiwal",
    neededFrom: 0,
    deadline: 2,
  },
  {
    buyer: "buyer.faisalabad",
    crop: "onion",
    quantity: 150,
    minGrade: "B",
    price: 2900,
    town: "gujranwala",
    neededFrom: 0,
    deadline: 6,
  },
  {
    buyer: "buyer.lahore",
    crop: "onion",
    quantity: 200,
    minGrade: "B",
    price: 2820,
    town: "lahore",
    neededFrom: 0,
    deadline: 6,
  },
  {
    buyer: "buyer.faisalabad",
    crop: "onion",
    quantity: 120,
    minGrade: "C",
    price: 2650,
    town: "faisalabad",
    neededFrom: 0,
    deadline: 6,
  },
  {
    buyer: "buyer.lahore",
    crop: "wheat",
    quantity: 500,
    minGrade: "B",
    price: 4300,
    town: "lahore",
    neededFrom: 0,
    deadline: 25,
  },
  {
    buyer: "buyer.lahore",
    crop: "rice",
    quantity: 300,
    minGrade: "A",
    price: 9800,
    town: "lahore",
    neededFrom: 0,
    deadline: 25,
  },
  {
    buyer: "buyer.faisalabad",
    crop: "maize",
    quantity: 400,
    minGrade: "C",
    price: 2600,
    town: "faisalabad",
    neededFrom: 0,
    deadline: 15,
  },
];

/** S1 to S3. Capacity in kg, charge per kg per day. */
export const facilities: {
  name: string;
  type: Enums<"storage_type">;
  town: string;
  crops: string[];
  capacityKg: number;
  rate: number;
}[] = [
  {
    name: "Okara Cold Store",
    type: "cold",
    town: "okara",
    crops: ["potato", "tomato"],
    capacityKg: 60_000,
    rate: 0.05,
  },
  {
    name: "Sahiwal Onion Shed",
    type: "ventilated",
    town: "sahiwal",
    crops: ["onion", "potato"],
    capacityKg: 30_000,
    rate: 0.04,
  },
  {
    name: "Sheikhupura Godown",
    type: "ambient",
    town: "sheikhupura",
    crops: ["wheat", "rice", "maize"],
    capacityKg: 200_000,
    rate: 0.02,
  },
];

/** V1 to V4. */
export const vehicles: {
  type: Enums<"vehicle_type">;
  capacityKg: number;
  town: string;
  ratePerKm: number;
  baseCharge: number;
}[] = [
  {
    type: "medium_truck",
    capacityKg: 10_000,
    town: "okara",
    ratePerKm: 190,
    baseCharge: 4000,
  },
  {
    type: "mini_truck",
    capacityKg: 3_500,
    town: "okara",
    ratePerKm: 110,
    baseCharge: 2000,
  },
  {
    type: "pickup",
    capacityKg: 1_500,
    town: "sheikhupura",
    ratePerKm: 75,
    baseCharge: 1000,
  },
  {
    type: "large_truck",
    capacityKg: 20_000,
    town: "lahore",
    ratePerKm: 290,
    baseCharge: 7000,
  },
];
