import { z } from "zod";
import { toPricePerKg } from "@/lib/money";
import { quantityUnits, toKilograms } from "@/lib/units";
import {
  isStorableQuantity,
  message,
  numberSchema,
  optionalTextSchema,
} from "@/lib/validation";

export const consentMethods = ["in_person", "phone_call", "voice_message"] as const;

/** Price and quantity in the unit people trade in. */
const terms = z.object({
  quantity: numberSchema({ min: 0, max: 999_999_999, problem: "positive" }),
  unit: z.enum(quantityUnits),
  price: numberSchema({ min: 0.01, max: 9_999_999, problem: "positive" }),
});
type Terms = z.infer<typeof terms>;

const isStorable = ({ quantity, unit }: Terms) =>
  isStorableQuantity(toKilograms(quantity, unit));
const quantityProblem = { path: ["quantity"], ...message("positive") };

/** Kilograms and rupees per kilogram from here on. */
function toStoredTerms<Value extends Terms>({ quantity, unit, price, ...rest }: Value) {
  return {
    ...rest,
    quantityKg: toKilograms(quantity, unit),
    pricePerKg: toPricePerKg(price, unit),
  };
}

export const termsFormSchema = terms.refine(isStorable, quantityProblem);

export const requestFormSchema = terms
  .extend({ requirementId: z.uuid(message("required")) })
  .refine(isStorable, quantityProblem);

export const proposalSchema = terms
  .extend({ id: z.uuid(), lotId: z.uuid(), requirementId: z.uuid(message("required")) })
  .refine(isStorable, quantityProblem)
  .transform(toStoredTerms);

/**
 * What was on the screen when the decision was made. It is only compared with the server's
 * own figures, so that nobody agrees to something they did not see. It is never stored.
 */
const seen = { net: z.number().nullable() };
const consent = {
  method: z.enum(consentMethods, message("required")),
  note: optionalTextSchema(1000),
};

export const farmerDecisionFormSchema = z.object({
  decision: z.enum(["accepted", "declined"], message("chooseAnswer")),
  ...consent,
});

const expected = { matchId: z.uuid(), quantityKg: z.number(), pricePerKg: z.number() };

export const farmerDecisionSchema = farmerDecisionFormSchema.extend({
  ...expected,
  ...seen,
});

export const buyerDecisionSchema = z.object({
  ...expected,
  decision: z.enum(["accepted", "declined"]),
});

export const previewSchema = terms
  .extend({ matchId: z.uuid() })
  .refine(isStorable, quantityProblem)
  .transform(toStoredTerms);

export const agentCounterFormSchema = terms
  .extend(consent)
  .refine(isStorable, quantityProblem);

export const agentCounterSchema = terms
  .extend({ matchId: z.uuid(), ...consent, ...seen })
  .refine(isStorable, quantityProblem)
  .transform(toStoredTerms);

const cost = numberSchema({ min: 0, max: 9_999_999_999, problem: "notNegative" });
/** What was really paid. An empty field is not the same as nothing paid. */
export const completionFormSchema = z.object({
  transport: cost,
  storage: cost,
  other: cost,
});
/** A buyer who collected the goods has no load, so the agent writes the quantity. */
export const collectionFormSchema = completionFormSchema.extend({
  quantity: numberSchema({ min: 0.001, max: 999_999_999, problem: "positive" }),
  unit: z.enum(quantityUnits),
});
export const completionSchema = completionFormSchema
  .extend({
    matchId: z.uuid(),
    quantity: collectionFormSchema.shape.quantity.optional(),
    unit: collectionFormSchema.shape.unit.optional(),
  })
  .transform(({ quantity, unit, ...rest }) => ({
    ...rest,
    collectedKg:
      quantity !== undefined && unit !== undefined ? toKilograms(quantity, unit) : null,
  }));

/** The other side reads it, so it cannot be empty. */
export const failureFormSchema = z.object({
  reason: z.string().trim().min(1, message("required")).max(500, message("tooLong")),
});
export const failureSchema = failureFormSchema.extend({ matchId: z.uuid() });

export const ratings = [1, 2, 3, 4, 5] as const;
export const feedbackFormSchema = z.object({
  rating: z.enum(["1", "2", "3", "4", "5"], message("chooseRating")).transform(Number),
  comment: optionalTextSchema(1000),
});
export const feedbackSchema = feedbackFormSchema.extend({
  id: z.uuid(),
  matchId: z.uuid(),
});

export const matchIdSchema = z.object({ matchId: z.uuid() });

export const matchViews = ["all", "open", "confirmed", "completed", "ended"] as const;
export type MatchView = (typeof matchViews)[number];
export const matchViewSchema = z.enum(matchViews).catch("all");

/** Stored with the farmer's decision. Checked when read, because the column is free JSON. */
export const storedEstimateSchema = z.object({
  quantityKg: z.number(),
  pricePerKg: z.number(),
  distanceKm: z.number(),
  waitDays: z.number(),
  lossPct: z.number(),
  revenue: z.number(),
  transport: z.number(),
  storage: z.number(),
  other: z.number(),
  net: z.number(),
  netPerKg: z.number(),
  usesStandardRate: z.boolean(),
  facility: z.object({ id: z.string(), name: z.string() }).nullable(),
});
