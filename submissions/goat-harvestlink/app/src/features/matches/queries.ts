import "server-only";
import { z } from "zod";
import { estimateDeal } from "@/features/matching/engine/engine";
import type { Estimate } from "@/features/matching/engine/types";
import { getDealInput, type LotSummary } from "@/features/matching/queries";
import type { Named } from "@/features/reference/queries";
import { pageRange, readPage, type Page } from "@/lib/pagination";
import type { Enums } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { confirmedResult, type ConfirmedCosts } from "./result";
import { storedEstimateSchema, type MatchView } from "./schema";

const names = "code, name_en, name_ur, name_roman";
/** Both sides may read these. The private figures are in getMatchPrivate(). */
const columns =
  `id, lot_id, requirement_id, agent_org_id, buyer_org_id, initiated_by, quantity_kg, price_per_kg, farmer_decision, buyer_decision, status, delivered_kg, confirmed_at, completed_at, created_at, lot:harvest_lots!inner(grade, display_unit, harvest_date, is_sample, crop:crops!inner(${names}), town:locations!inner(${names})), requirement:buyer_requirements!inner(needed_from, purchase_deadline, delivery_mode, town:locations!inner(${names})), agent:organizations!matches_agent_org_id_fkey(name), buyer:organizations!matches_buyer_org_id_fkey(name)` as const;

export type Match = {
  id: string;
  lot_id: string;
  requirement_id: string;
  agent_org_id: string;
  buyer_org_id: string;
  initiated_by: Enums<"user_role">;
  quantity_kg: number;
  price_per_kg: number;
  farmer_decision: Enums<"decision">;
  buyer_decision: Enums<"decision">;
  status: Enums<"match_status">;
  delivered_kg: number | null;
  confirmed_at: string | null;
  completed_at: string | null;
  created_at: string;
  lot: {
    grade: Enums<"quality_grade">;
    display_unit: Enums<"quantity_unit">;
    harvest_date: string;
    is_sample: boolean;
    crop: Named;
    town: Named;
  };
  requirement: {
    needed_from: string;
    purchase_deadline: string;
    delivery_mode: Enums<"delivery_mode">;
    town: Named;
  };
  /** Null when that business was suspended. */
  agent: { name: string } | null;
  buyer: { name: string } | null;
};

export type Reader = { role: "agent" | "buyer"; organizationId: string };
const ownColumn = { agent: "agent_org_id", buyer: "buyer_org_id" } as const;

const statusesOf: Record<Exclude<MatchView, "all">, Enums<"match_status">[]> = {
  open: ["proposed"],
  confirmed: ["confirmed"],
  completed: ["completed"],
  ended: ["declined", "cancelled", "delivery_failed"],
};

export async function listMatches(
  { role, organizationId }: Reader,
  view: MatchView,
  page: number,
): Promise<Page<Match>> {
  const supabase = await createClient();
  let request = supabase
    .from("matches")
    .select(columns, { count: "exact" })
    .eq(ownColumn[role], organizationId);
  if (view !== "all") request = request.in("status", statusesOf[view]);
  return readPage<Match>(
    await request
      .order("updated_at", { ascending: false })
      .order("id")
      .range(...pageRange(page)),
  );
}

const DEALS_SHOWN = 20;

/** The latest offers and sales of one harvest or one requirement. */
export async function listDealsOf(
  { role, organizationId }: Reader,
  record: { lotId: string } | { requirementId: string },
): Promise<Match[]> {
  const supabase = await createClient();
  const request = supabase
    .from("matches")
    .select(columns)
    .eq(ownColumn[role], organizationId);
  const { data, error } = await (
    "lotId" in record
      ? request.eq("lot_id", record.lotId)
      : request.eq("requirement_id", record.requirementId)
  )
    .order("updated_at", { ascending: false })
    .limit(DEALS_SHOWN);
  if (error) throw new Error(`Could not read the matches (${error.code})`);
  return data;
}

/** Null when it does not exist or belongs to others. */
export async function getMatch(
  { role, organizationId }: Reader,
  id: string,
): Promise<Match | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("matches")
    .select(columns)
    .eq(ownColumn[role], organizationId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not read the match (${error.code})`);
  return data;
}

export type MatchEvent = {
  id: number;
  event: string;
  price_per_kg: number | null;
  quantity_kg: number | null;
  /** Why it ended, in the words of the person who ended it. */
  reason: string | null;
  created_at: string;
};

export async function listMatchEvents(matchId: string): Promise<MatchEvent[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("match_events")
    .select("id, event, price_per_kg, quantity_kg, reason, created_at")
    .eq("match_id", matchId)
    .order("id");
  if (error) throw new Error(`Could not read the history (${error.code})`);
  return data;
}

export type Consent = {
  /** What the farmer decided on. Null while there is no decision. */
  estimate: Estimate | null;
  method: Enums<"consent_method"> | null;
  note: string | null;
  recordedAt: string | null;
  /** What was really paid. Null until the sale is completed. */
  costs: ConfirmedCosts | null;
};

const toCosts = (row: {
  confirmed_transport_cost: number | null;
  confirmed_storage_cost: number | null;
  confirmed_other_cost: number | null;
}): ConfirmedCosts | null => {
  const {
    confirmed_transport_cost: transport,
    confirmed_storage_cost: storage,
    confirmed_other_cost: other,
  } = row;
  return transport === null || storage === null || other === null
    ? null
    : { transport, storage, other };
};

/** Only the agent's own pages may call this. RLS gives a buyer nothing. */
export async function getMatchPrivate(matchId: string): Promise<Consent> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("match_private")
    .select(
      "estimate, consent_method, consent_note, consent_recorded_at, confirmed_transport_cost, confirmed_storage_cost, confirmed_other_cost",
    )
    .eq("match_id", matchId)
    .single();
  if (error) throw new Error(`Could not read the decision (${error.code})`);
  return {
    estimate: storedEstimateSchema.nullable().catch(null).parse(data.estimate),
    method: data.consent_method,
    note: data.consent_note,
    recordedAt: data.consent_recorded_at,
    costs: toCosts(data),
  };
}

export type CurrentEstimate = { lot: LotSummary; estimate: Estimate | null };

/** Calculated now, for these exact terms. Never taken from the browser. */
export async function getCurrentEstimate(
  match: Pick<Match, "agent_org_id" | "lot_id" | "requirement_id">,
  terms: { quantityKg: number; pricePerKg: number },
): Promise<CurrentEstimate | null> {
  const deal = await getDealInput(match.agent_org_id, match.lot_id, match.requirement_id);
  if (!deal) return null;
  const { lot, costs, requirement } = deal;
  return {
    lot,
    estimate: estimateDeal(
      costs,
      { ...requirement, pricePerKg: terms.pricePerKg },
      terms.quantityKg,
    ),
  };
}

/** The buyer's offer for this harvest that still waits, if there is one. */
export async function findOpenMatch(
  buyerOrganizationId: string,
  lotId: string,
): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("matches")
    .select("id")
    .eq("buyer_org_id", buyerOrganizationId)
    .eq("lot_id", lotId)
    .eq("status", "proposed")
    .limit(1);
  if (error) throw new Error(`Could not read the offers (${error.code})`);
  return data[0]?.id ?? null;
}

export type Feedback = {
  id: string;
  organization_id: string;
  rating: number;
  comment: string | null;
};

export async function listFeedback(matchId: string): Promise<Feedback[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("match_feedback")
    .select("id, organization_id, rating, comment")
    .eq("match_id", matchId);
  if (error) throw new Error(`Could not read the ratings (${error.code})`);
  return data;
}

/** Totals of the completed sales that have both an estimate and confirmed costs. */
export async function getNetComparison(
  organizationId: string,
): Promise<{ sales: number; estimated: number; confirmed: number }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("match_private")
    .select(
      "estimate, confirmed_transport_cost, confirmed_storage_cost, confirmed_other_cost, match:matches!inner(delivered_kg, price_per_kg)",
    )
    .eq("agent_org_id", organizationId)
    .eq("match.status", "completed");
  if (error) throw new Error(`Could not read the results (${error.code})`);
  const total = { sales: 0, estimated: 0, confirmed: 0 };
  for (const { match, ...row } of data) {
    const estimate = storedEstimateSchema.nullable().catch(null).parse(row.estimate);
    const costs = toCosts(row);
    if (!estimate || !costs || match.delivered_kg === null) continue;
    total.sales += 1;
    total.estimated += estimate.net;
    total.confirmed += confirmedResult(match.delivered_kg, match.price_per_kg, costs).net;
  }
  return total;
}
