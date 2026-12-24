import type {
  Assumptions,
  Crop,
  RankInput,
  RequirementInput,
  Town,
} from "@/features/matching/engine/types";
import {
  MIN_LOT_MAUND,
  facilities,
  harvests,
  requirements,
  sampleId,
  vehicles,
} from "../../scripts/sample-data";

// For tests only: the sample records of docs/SAMPLE_DATA_AND_DEMO.md as engine input.
export const today = "2026-12-23";
const KG_PER_MAUND = 40;

export function dayAfter(days: number): string {
  return new Date(Date.parse(today) + days * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

export const towns: Town[] = [
  { code: "lahore", latitude: 31.5497, longitude: 74.3436 },
  { code: "sheikhupura", latitude: 31.7131, longitude: 73.9783 },
  { code: "gujranwala", latitude: 32.1617, longitude: 74.1883 },
  { code: "nankana_sahib", latitude: 31.4492, longitude: 73.7125 },
  { code: "faisalabad", latitude: 31.4504, longitude: 73.135 },
  { code: "okara", latitude: 30.8081, longitude: 73.4458 },
  { code: "depalpur", latitude: 30.6708, longitude: 73.6533 },
  { code: "sahiwal", latitude: 30.6682, longitude: 73.1114 },
  { code: "pakpattan", latitude: 30.3436, longitude: 73.3866 },
  { code: "multan", latitude: 30.1575, longitude: 71.5249 },
];

const crop = (transit: number, storage: number, maxDaysUnstored: number): Crop => ({
  transitLossPctPerDay: transit,
  storageLossPctPerDay: storage,
  maxDaysUnstored,
});
const crops: Record<string, Crop> = {
  potato: crop(1.5, 0.2, 7),
  onion: crop(2, 0.5, 7),
  tomato: crop(8, 2.5, 1),
  wheat: crop(0.05, 0.03, 30),
  rice: crop(0.05, 0.03, 30),
  maize: crop(0.1, 0.05, 20),
};

export const assumptions: Assumptions = {
  roadFactor: 1.3,
  minHaulKm: 10,
  averageSpeedKmh: 35,
  fallbackRatePerTonneKm: 25,
  handlingCostPerKg: 0.75,
  commissionPct: 2.5,
  maxLossPct: 60,
};

export const requirementId = (number: number): string => sampleId("requirement", number);

const allRequirements: RequirementInput[] = requirements.map((requirement, index) => ({
  id: requirementId(index + 1),
  cropCode: requirement.crop,
  townCode: requirement.town,
  minGrade: requirement.minGrade,
  remainingKg: requirement.quantity * KG_PER_MAUND,
  minLotKg: MIN_LOT_MAUND * KG_PER_MAUND,
  pricePerKg: requirement.price / KG_PER_MAUND,
  isPickup: false,
  maxDistanceKm: null,
  neededFrom: dayAfter(requirement.neededFrom),
  deadline: dayAfter(requirement.deadline),
}));

/** H1 to H8 with the requirements for the same crop. */
export function sampleInput(harvestNumber: number): RankInput {
  const harvest = harvests[harvestNumber - 1];
  const harvestCrop = harvest && crops[harvest.crop];
  if (!harvestCrop) throw new Error(`No sample harvest ${harvestNumber}`);
  return {
    today,
    lot: {
      townCode: harvest.town,
      cropCode: harvest.crop,
      grade: harvest.grade,
      harvestDate: today,
      availableKg: harvest.quantity * KG_PER_MAUND,
      minPricePerKg: null,
    },
    requirements: allRequirements.filter(({ cropCode }) => cropCode === harvest.crop),
    vehicles: vehicles.map((vehicle, index) => ({
      id: sampleId("vehicle", index + 1),
      capacityKg: vehicle.capacityKg,
      baseTownCode: vehicle.town,
      ratePerKm: vehicle.ratePerKm,
      baseCharge: vehicle.baseCharge,
    })),
    facilities: facilities.map((facility, index) => ({
      id: sampleId("facility", index + 1),
      name: facility.name,
      townCode: facility.town,
      cropCodes: facility.crops,
      availableKg: facility.capacityKg,
      ratePerKgDay: facility.rate,
    })),
    crop: harvestCrop,
    assumptions,
    towns,
  };
}
