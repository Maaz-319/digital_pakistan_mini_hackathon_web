"use server";

import { revalidatePath } from "next/cache";
import { matchingEngine } from "@/features/matching/engine/engine";
import type { Estimate } from "@/features/matching/engine/types";
import { requireRole } from "@/lib/auth/session";
import { databaseError, fail, validationError, type ActionResult } from "@/lib/errors";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { getCurrentEstimate, getMatch } from "./queries";
import {
  agentCounterSchema,
  buyerDecisionSchema,
  completionSchema,
  farmerDecisionSchema,
  failureSchema,
  feedbackSchema,
  matchIdSchema,
  previewSchema,
  proposalSchema,
} from "./schema";

type Functions = Database["public"]["Functions"];

/** A deal changes harvests, requirements, matches and the dashboard at once. */
function refreshDeals(): void {
  revalidatePath("/[locale]/(app)", "layout");
}

export async function proposeMatch(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const user = await requireRole("agent", "buyer");
  if (!user.ok) return user;
  const parsed = proposalSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const { id, lotId, requirementId, quantityKg, pricePerKg } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_match", {
    p_id: id,
    p_lot_id: lotId,
    p_requirement_id: requirementId,
    p_quantity_kg: quantityKg,
    p_price_per_kg: pricePerKg,
  });
  if (error) return databaseError(error);
  refreshDeals();
  return { ok: true, data: { id: data } };
}

/** Records what the farmer said, together with the estimate that was on the screen. */
export async function recordFarmerDecision(input: unknown): Promise<ActionResult> {
  const user = await requireRole("agent");
  if (!user.ok) return user;
  const parsed = farmerDecisionSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const { matchId, decision, method, note, quantityKg, pricePerKg, net } = parsed.data;

  const reader = { role: "agent", organizationId: user.session.organization.id } as const;
  const match = await getMatch(reader, matchId);
  if (!match) return fail("NOT_FOUND");
  const current = await getCurrentEstimate(match, { quantityKg, pricePerKg });
  if (!current) return fail("NOT_FOUND");
  // A cost changed since the page was opened, so the farmer saw another amount.
  if ((current.estimate?.net ?? null) !== net) return fail("MATCH_CHANGED");

  const supabase = await createClient();
  const { error } = await supabase.rpc("record_farmer_decision", {
    p_match_id: matchId,
    p_decision: decision,
    p_method: method,
    p_note: note,
    p_expected_price: pricePerKg,
    p_expected_quantity: quantityKg,
    p_estimate: current.estimate,
    p_engine_version: matchingEngine.version,
    // The generated types do not know that a note may be null.
  } as Functions["record_farmer_decision"]["Args"]);
  if (error) return databaseError(error);
  refreshDeals();
  return { ok: true, data: undefined };
}

export async function recordBuyerDecision(input: unknown): Promise<ActionResult> {
  const user = await requireRole("buyer");
  if (!user.ok) return user;
  const parsed = buyerDecisionSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const { matchId, decision, quantityKg, pricePerKg } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("record_buyer_decision", {
    p_match_id: matchId,
    p_decision: decision,
    p_expected_price: pricePerKg,
    p_expected_quantity: quantityKg,
  });
  if (error) return databaseError(error);
  refreshDeals();
  return { ok: true, data: undefined };
}

/** What the farmer would keep with other terms. Changes nothing. */
export async function previewCounterOffer(
  input: unknown,
): Promise<ActionResult<Estimate | null>> {
  const user = await requireRole("agent");
  if (!user.ok) return user;
  const parsed = previewSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const { matchId, ...terms } = parsed.data;
  const reader = { role: "agent", organizationId: user.session.organization.id } as const;
  const match = await getMatch(reader, matchId);
  const current = match && (await getCurrentEstimate(match, terms));
  return current ? { ok: true, data: current.estimate } : fail("NOT_FOUND");
}

type CounterTerms = { matchId: string; quantityKg: number; pricePerKg: number };
type AgentConsent = { method: string; note: string | null; estimate: Estimate | null };

async function sendCounterOffer(
  { matchId, quantityKg, pricePerKg }: CounterTerms,
  consent: AgentConsent | null,
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("counter_offer", {
    p_match_id: matchId,
    p_price_per_kg: pricePerKg,
    p_quantity_kg: quantityKg,
    p_method: consent?.method ?? null,
    p_note: consent?.note ?? null,
    p_estimate: consent?.estimate ?? null,
    p_engine_version: consent ? matchingEngine.version : null,
    // The generated types do not know that a buyer sends none of the last four.
  } as Functions["counter_offer"]["Args"]);
  if (error) return databaseError(error);
  refreshDeals();
  return { ok: true, data: undefined };
}

/** New terms. The other side has to decide again. */
export async function counterOffer(input: unknown): Promise<ActionResult> {
  const user = await requireRole("agent", "buyer");
  if (!user.ok) return user;
  if (user.session.role === "buyer") {
    const parsed = previewSchema.safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    return sendCounterOffer(parsed.data, null);
  }

  const parsed = agentCounterSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const { matchId, method, note, net, quantityKg, pricePerKg } = parsed.data;
  const terms = { quantityKg, pricePerKg };
  const reader = { role: "agent", organizationId: user.session.organization.id } as const;
  const match = await getMatch(reader, matchId);
  const current = match && (await getCurrentEstimate(match, terms));
  if (!current) return fail("NOT_FOUND");
  if ((current.estimate?.net ?? null) !== net) return fail("MATCH_CHANGED");
  return sendCounterOffer(
    { matchId, ...terms },
    { method, note, estimate: current.estimate },
  );
}

export async function cancelMatch(input: unknown): Promise<ActionResult> {
  const user = await requireRole("agent", "buyer");
  if (!user.ok) return user;
  const parsed = matchIdSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_match", {
    p_match_id: parsed.data.matchId,
    p_reason: null,
    // The generated types do not know that a reason may be null.
  } as unknown as Functions["cancel_match"]["Args"]);
  if (error) return databaseError(error);
  refreshDeals();
  return { ok: true, data: undefined };
}

/** Closes the sale with what was really delivered and paid. */
export async function completeMatch(input: unknown): Promise<ActionResult> {
  const user = await requireRole("agent");
  if (!user.ok) return user;
  const parsed = completionSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const { matchId, transport, storage, other, collectedKg } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("complete_match", {
    p_match_id: matchId,
    p_transport_cost: transport,
    p_storage_cost: storage,
    p_other_cost: other,
    // The generated types do not know that this argument may be null.
    p_collected_kg: collectedKg as Functions["complete_match"]["Args"]["p_collected_kg"],
  });
  if (error) return databaseError(error);
  refreshDeals();
  return { ok: true, data: undefined };
}

/** Closes a sale of which nothing arrived. The lost goods are not for sale again. */
export async function failDelivery(input: unknown): Promise<ActionResult> {
  const user = await requireRole("agent");
  if (!user.ok) return user;
  const parsed = failureSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const { matchId, reason } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("fail_delivery", {
    p_match_id: matchId,
    p_reason: reason,
  });
  if (error) return databaseError(error);
  refreshDeals();
  return { ok: true, data: undefined };
}

const UNIQUE_VIOLATION = "23505";

/** One rating per side, only for a completed sale. RLS checks both. */
export async function saveFeedback(input: unknown): Promise<ActionResult> {
  const user = await requireRole("agent", "buyer");
  if (!user.ok) return user;
  const parsed = feedbackSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const { id, matchId, rating, comment } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("match_feedback").insert({
    id,
    match_id: matchId,
    organization_id: user.session.organization.id,
    rating,
    comment,
  });
  if (error?.code === UNIQUE_VIOLATION) return fail("ALREADY_RATED");
  if (error) return databaseError(error);
  refreshDeals();
  return { ok: true, data: undefined };
}
