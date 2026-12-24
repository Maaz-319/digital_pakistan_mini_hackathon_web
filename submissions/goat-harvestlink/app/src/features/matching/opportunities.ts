import "server-only";
import { createClient } from "@/lib/supabase/server";
import { matchingEngine } from "./engine/engine";
import type { Estimate } from "./engine/types";
import { getMatchingInput, type BuyerSummary, type LotSummary } from "./queries";

export type Opportunity = {
  lot: LotSummary;
  /** Null when no buyer fits this harvest now. */
  best: { buyer: BuyerSummary; estimate: Estimate } | null;
  buyerCount: number;
};

const SHOWN = 3;

/** The best buyer for each of the agent's latest harvests, from the same engine and data. */
export async function listOpportunities(organizationId: string): Promise<Opportunity[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("harvest_lots")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("status", "available")
    .gt("quantity_available_kg", 0)
    .order("created_at", { ascending: false })
    .limit(SHOWN);
  if (error) throw new Error(`Could not read the harvests (${error.code})`);
  const found = await Promise.all(
    data.map(({ id }) => getMatchingInput(organizationId, id)),
  );
  return found.flatMap((matching) => {
    if (!matching) return [];
    const { options } = matchingEngine.rank(matching.input);
    const [first] = options;
    const buyer = first && matching.buyers.get(first.requirementId);
    return [
      {
        lot: matching.lot,
        best: first && buyer ? { buyer, estimate: first.estimate } : null,
        buyerCount: options.length,
      },
    ];
  });
}
