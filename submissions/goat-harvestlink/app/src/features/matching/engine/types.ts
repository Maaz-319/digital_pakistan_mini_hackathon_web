// docs/BUSINESS_LOGIC_AND_MATCHING.md section 13. Plain data in and out: no database, clock,
// locale or randomness. Kilograms and rupees per kilogram everywhere.

export type Grade = "A" | "B" | "C";

export type Town = { code: string; latitude: number; longitude: number };

export type Lot = {
  townCode: string;
  cropCode: string;
  grade: Grade;
  harvestDate: string;
  availableKg: number;
  /** The farmer's private minimum. Never sent to a buyer. */
  minPricePerKg: number | null;
};

export type RequirementInput = {
  id: string;
  cropCode: string;
  townCode: string;
  minGrade: Grade;
  remainingKg: number;
  minLotKg: number;
  pricePerKg: number;
  isPickup: boolean;
  maxDistanceKm: number | null;
  neededFrom: string;
  deadline: string;
};

export type VehicleInput = {
  id: string;
  capacityKg: number;
  baseTownCode: string;
  ratePerKm: number;
  baseCharge: number;
};

export type FacilityInput = {
  id: string;
  name: string;
  townCode: string;
  cropCodes: string[];
  availableKg: number;
  ratePerKgDay: number;
};

export type Crop = {
  transitLossPctPerDay: number;
  storageLossPctPerDay: number;
  maxDaysUnstored: number;
};

export type Assumptions = {
  roadFactor: number;
  minHaulKm: number;
  averageSpeedKmh: number;
  fallbackRatePerTonneKm: number;
  handlingCostPerKg: number;
  commissionPct: number;
  maxLossPct: number;
};

export type RankInput = {
  /** The calendar day in Pakistan. */
  today: string;
  lot: Lot;
  requirements: RequirementInput[];
  vehicles: VehicleInput[];
  facilities: FacilityInput[];
  crop: Crop;
  assumptions: Assumptions;
  towns: Town[];
};

export type RejectionCode =
  "CROP" | "GRADE" | "EXPIRED" | "NOT_READY" | "MIN_LOT" | "TOO_FAR" | "NO_STORAGE";

/** Everything needed to explain one amount. Stored as it was shown to the farmer. */
export type Estimate = {
  quantityKg: number;
  pricePerKg: number;
  distanceKm: number;
  waitDays: number;
  lossPct: number;
  revenue: number;
  transport: number;
  storage: number;
  other: number;
  net: number;
  netPerKg: number;
  usesStandardRate: boolean;
  facility: { id: string; name: string } | null;
};

/** Texts are under "matching.reasons" in messages/*.json. */
export type Reason =
  | { code: "BEST_NET" }
  | { code: "HIGHEST_PRICE_NOT_BEST"; cost: number }
  | { code: "LOWER_PRICE_BETTER_NET"; townCode: string; amount: number }
  | { code: "FULL_QUANTITY" }
  | { code: "PARTIAL_QUANTITY"; quantityKg: number; restKg: number }
  | { code: "EXACT_GRADE" }
  | { code: "ABOVE_GRADE" }
  | { code: "NEEDS_STORAGE"; days: number; facility: string }
  | { code: "NEAREST"; km: number }
  | { code: "PERISHABLE_RISK"; loss: number }
  | { code: "DEADLINE_SOON"; date: string }
  | { code: "BELOW_MINIMUM" }
  | { code: "STANDARD_RATE" };

export type RankedOption = {
  requirementId: string;
  rank: number;
  fit: number;
  estimate: Estimate;
  reasons: Reason[];
};

export type RankResult = {
  options: RankedOption[];
  /** Fits, but the costs are higher than the revenue. */
  notWorthwhile: RankedOption[];
  rejected: { requirementId: string; reason: RejectionCode }[];
};

export type SplitPlan = {
  parts: { requirementId: string; estimate: Estimate }[];
  totalNet: number;
  leftKg: number;
};

export interface MatchingEngine {
  version: string;
  rank(input: RankInput): RankResult;
  split(input: RankInput): SplitPlan;
}
