# Business Logic and Matching

## 1. What the engine answers

*"Given this harvest, which buyers should the farmer consider, in what order, and why?"* It is deterministic: the same input always gives the same ranking. There is no AI model, because every rupee must be explainable to a farmer.

The numbers in this document were produced by a small throwaway prototype of these formulas, using the sample data in [SAMPLE_DATA_AND_DEMO.md](SAMPLE_DATA_AND_DEMO.md). They are the expected values for the unit tests.

## 2. Units

| Unit | Kilograms |
|---|---|
| kg | 1 |
| maund | 40 |
| tonne | 1,000 |

Convert at the edge, calculate in kilograms and rupees, round money to two decimals at each named step below, half up. Price per maund ÷ 40 = price per kg.

## 3. Inputs

| Symbol | Meaning | Source |
|---|---|---|
| `A` | Available quantity of the lot | `harvest_lots.quantity_available_kg` |
| `Q` | Remaining quantity of the requirement | `buyer_requirements.quantity_remaining_kg` |
| `p` | Offered price per kg | requirement, or the match when terms were countered |
| `D(x,y)` | Estimated road distance in km | section 5 |
| `l_t`, `l_s` | Loss % per day outside storage, and in storage | `crops` |
| `m` | Days the crop can wait without storage | `crops.max_days_unstored` |
| `h` | Handling cost per kg (default Rs 0.75) | `matching_assumptions` |
| `c` | Commission % (default 2.5) | `matching_assumptions` |

Loss rates, commission, handling, speed, road factor and freight rates are **the team's accepted assumptions, not verified market data**. An administrator can change them.

## 4. Step 1: eligibility

A pair is rejected with the first reason that applies.

| Order | Rule | Reason code |
|---|---|---|
| 1 | Same crop | `CROP` |
| 2 | Lot grade ≥ minimum grade (A > B > C) | `GRADE` |
| 3 | Deadline ≥ today (Pakistan) | `EXPIRED` |
| 4 | Lot ready by the deadline, where ready = later of today and harvest date | `NOT_READY` |
| 5 | Matched quantity `q = min(A, Q)` ≥ `min(minimum lot, Q)` | `MIN_LOT` |
| 6 | Distance ≤ buyer's maximum, if set | `TOO_FAR` |
| 7 | If storage is required, a suitable facility has room | `NO_STORAGE` |

Only open requirements with `Q > 0`, and available lots with `A > 0`, are loaded. Rejected near-misses (`GRADE`, `MIN_LOT`, `TOO_FAR`, `NO_STORAGE`) are listed under "Not possible right now", so an agent learns what would unlock them.

## 5. Step 2: distance and time

```text
D(x, y) = max(10, round1(haversine(x, y) × 1.30))
hours   = D / 35
```

`1.30` is the road factor and `10` km the minimum for a local haul. Speed 35 km/h includes stops. Earth radius 6,371 km.

| From | To | Estimated km |
|---|---|---|
| Okara | Sahiwal | 46.2 |
| Okara | Faisalabad | 100.5 |
| Okara | Lahore | 154.3 |
| Okara | Multan | 257.1 |
| Lahore | Gujranwala | 90.5 |

## 6. Step 3: waiting and storage

```text
wait = max(0, needed_from − ready) in days
storage is required when wait > m
```

When storage is required, evaluate every active facility that accepts the crop and has at least `q` free. Pick the lowest `haul(farm → facility) + haul(facility → buyer) + q × daily rate × wait`. Ties go to the lower id.

## 7. Step 4: costs

**Transport `T`.** For each available vehicle:

```text
n         = ceil(q / capacity)                         trips
reposition= 0 if the vehicle is based at the origin, else D(base, origin)
cost      = n × base_charge + rate_per_km × (reposition + (2n − 1) × D(origin, destination))
```

`2n − 1` counts every loaded trip and the empty returns between them. Take the cheapest. If no vehicle is listed, use `q/1000 × 25 × D`, marked "standard rate". For `buyer_pickup`, `T = 0` for the leg to the buyer.

**Storage `S`** = `q × rate_per_kg_day × wait`, or 0.

**Loss %**

```text
without storage: l_t × (wait + hours/24)
with storage:    l_s × wait + l_t × hours/24
capped at 60
hours covers the whole road the goods travel: farm to facility to buyer when stored
```

With `buyer_pickup`, travel to the buyer adds no loss for the farmer.

**Revenue `R`** = `sellable × p`, where `sellable = q × (1 − loss/100)` rounded to the gram

> Added in Phase 5. The first version of this document gave neither the rounding to the gram nor the two legs in `hours`. Both were found by testing rules against the 14 results in SAMPLE_DATA_AND_DEMO section 6 and the four revenues of H1; only this combination gives all of them. In H5 and H7 the revenue is an exact half paisa, and the documented results are one paisa **lower** than "half up" gives (586,620.45 and 2,083,519.15). The engine keeps the documented results by rounding revenue in plain floating point. Every other step rounds half up.

**Other `O`** = `R × c/100 + q × h`

## 8. Step 5: estimated net return

```text
N = R − T − S − O
N per maund = N / q × 40
```

This is the brief's formula, with expected loss included in revenue because it is what makes speed and distance matter for perishable crops.

## 9. Step 6: ranking

Sort by:
1. `floor(N / 1000)`, highest first. Differences under Rs 1,000 are smaller than the estimate's own error.
2. Fit score, highest first.
3. `N`, highest first.
4. Requirement id, so the order is stable.

**Fit score (0 to 100)** breaks near-ties, orders the buyer's view and never overrides money:

| Part | Weight | Formula |
|---|---|---|
| Quantity | 40 | `0.6 × q/A + 0.4 × q/Q` |
| Distance | 25 | `1 − min(D/400, 1)` |
| Grade | 20 | `1 − 0.2 × grades above the minimum` |
| Timing | 15 | `1 − min(wait/14, 1)` |

Options with `N ≤ 0` are moved to "Not worthwhile". Options below the farmer's minimum price per kg (compared with `N/q`) stay in the ranking with a caution.

**Why total net and not net per maund?** The proposal asks for estimated net return. Total net answers "how much does the farmer take home from this deal". Its weakness is that a small buyer with a high price ranks low, and the split plan below covers that. The list can also be sorted by net per maund.

## 10. Worked example

250 maund (10,000 kg) of grade B potato at Okara, harvested today. All sample data.

| Rank | Buyer town | Offer / maund | Km | Revenue | Transport | Storage | Other | **Net** | Net / maund | Fit |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Faisalabad, needed in 9 days | 2,190 | 100.5 | 536,564.67 | 28,995.00 | 4,500.00 | 20,914.12 | **482,155.55** | 1,928.62 | 84 |
| 2 | Lahore | 2,130 | 154.3 | 531,032.75 | 33,317.00 | 0 | 20,775.82 | **476,939.93** | 1,907.76 | 90 |
| 3 | Multan | **2,200** | 257.1 | 547,474.90 | 52,849.00 | 0 | 21,186.87 | **473,439.03** | 1,893.76 | 84 |
| 4 | Sahiwal, 100 maund only | 2,080 | 46.2 | 207,828.40 | 12,778.00 | 0 | 8,195.71 | **186,854.69** | 1,868.55 | 79 |
| – | Lahore, grade A needed | 2,350 | | | | | | Rejected: `GRADE` | | |

**The highest price comes third.** Lahore step by step:

```text
q      = 10,000 kg,  p = 2,130 / 40 = 53.25
T      = 1 × 4,000 + 190 × (0 + 1 × 154.3)            = 33,317.00
loss   = 1.5 × (154.3 / 35 / 24)                       = 0.2755 %
R      = 10,000 × (1 − 0.002755) × 53.25               = 531,032.75
O      = 531,032.75 × 0.025 + 10,000 × 0.75            = 20,775.82
N      = 531,032.75 − 33,317.00 − 0 − 20,775.82        = 476,939.93
```

Faisalabad pays about Rs 5,200 more, but only after nine days in cold storage. A farmer who needs money now may sensibly choose Lahore. That is why the system ranks and the farmer decides.

## 11. Split plan for large lots

Greedy, on the quantity still unsold: evaluate every requirement, take the highest net **per kg** above zero, assign `min(left, Q)`, remove that buyer, repeat.

Example: 350 maund of onion at Depalpur gives Lahore 200 maund (net 502,631.48), then Gujranwala 150 maund (net 364,347.86), total **866,979.34**, nothing left over.

Greedy is explainable but not guaranteed to be optimal, because vehicles have fixed charges. The interface says "Suggested plan". It creates nothing; the agent proposes each part separately.

**The other direction.** For a requirement, the buyer's page lists compatible lots by fit score and adds up coverage. Buyers never receive net return or minimum price.

## 12. Explanations

Each option carries codes with parameters, translated by the interface.

| Code | Shown when | English text |
|---|---|---|
| `BEST_NET` | Rank 1 | Best estimated return |
| `HIGHEST_PRICE_NOT_BEST` | Highest offer but not rank 1 | Highest price, but transport of {cost} lowers the return |
| `LOWER_PRICE_BETTER_NET` | Beats an option with a higher price | Lower price than {town}, but keeps {amount} more |
| `FULL_QUANTITY` / `PARTIAL_QUANTITY` | `q = A` / `q < A` | Takes the whole harvest / Takes {q}, leaving {rest} |
| `EXACT_GRADE` / `ABOVE_GRADE` | | Exact grade / Better than the buyer needs |
| `NEEDS_STORAGE` | Storage used | Needs {days} days of storage at {facility} |
| `NEAREST` | Lowest distance | Closest buyer, {km} km |
| `PERISHABLE_RISK` | Loss ≥ 2% | About {loss}% may be lost before delivery |
| `DEADLINE_SOON` | Deadline within 2 days | Buyer needs this by {date} |
| `BELOW_MINIMUM` | Net per kg below the farmer's minimum | Below the farmer's minimum price |
| `STANDARD_RATE` | No vehicle listed | Transport uses a standard rate |

At most four are shown: cautions first, then strengths.

## 13. Engine contract

```ts
interface MatchingEngine {
  version: string; // "net-return-1"
  rank(input: RankInput): RankResult;
  split(input: RankInput): SplitPlan;
}
// RankInput  = { today, lot, requirements, vehicles, facilities, crop, assumptions, towns }
// RankResult = { options: RankedOption[]; rejected: { requirementId, reason }[] }
```

Two helpers use the same calculation: `estimateDeal(costs, terms, quantityKg)` gives the estimate of one offer with its own price and quantity, and `rankLots` in `engine/coverage.ts` orders harvests for one requirement and tells how much of it they cover. Buyers get only the order, the distance and the fit from it, never a net return.

Plain data in and out. No database, clock, locale or randomness: `today` is an input. A future engine, for example with a routing API or learned prices, implements the same interface.

**Performance:** candidates × vehicles × facilities stays small. Compute the cheapest haul once per town pair and quantity.

## 14. Estimated and confirmed

| Figure | Before the sale closes | After |
|---|---|---|
| Quantity | Estimated sellable weight | Delivered weight |
| Revenue | Estimate | Delivered kg × agreed price |
| Transport, storage, other | Estimate | Entered by the agent at completion |
| Net return | Estimate stored at the moment of consent | Confirmed revenue − confirmed costs |

The stored estimate is what the farmer was shown. It is never recalculated afterwards, so the comparison is honest.

## 15. Allocation rules

1. A proposal reserves nothing.
2. Confirmation locks the match, then the lot, then the requirement, always in that order, checks both quantities and increases both committed counters in one transaction.
3. Check constraints make a negative or excess commitment impossible even if a function has a bug.
4. Cancelling a confirmed sale returns quantity to both sides. It is refused after a shipment departs.
5. Storage is reserved when the provider approves, with the facility row locked. The hold lasts until release, whatever the dates. This can only under-use space, never overbook it.
6. Shipments for a sale cannot exceed the sold quantity. Shipments into storage cannot exceed the allocation.
7. A vehicle carries one active shipment per pickup day.
8. On completion, a delivery shortfall returns to the buyer's remaining need. It does not return to the lot, because the goods are gone.
9. When everything that was sent is lost (weight 0 on every load to the buyer, or on every load to the store when none went to the buyer), the agent closes the sale as `delivery_failed` with a reason that the buyer can read. The buyer's whole quantity opens again. The lot stays committed for the whole sale, also for a part that was never sent, and the agent can raise the total of the harvest if some of the crop is still there.

## 16. Workflow to schema cross-check

| Workflow step | Table or column | Guard |
|---|---|---|
| Register farmer | `farmers`, `farms` | RLS, approved agent |
| Save harvest | `harvest_lots` + private half | `save_harvest_lot` |
| Evaluate | none, computed | engine |
| Consult farmer | `match_private.estimate`, `consent_*` | `record_farmer_decision` |
| Buyer accepts | `matches.buyer_decision` | `record_buyer_decision` |
| Reserve | `quantity_committed_kg` × 2 | `confirm_match`, checks |
| Store | `storage_allocations`, `capacity_reserved_kg` | `respond_to_storage` |
| Ship | `shipments`, `shipment_assignments` | `create_shipment`, `assign_vehicle` |
| Track | `shipment_events` | `advance_shipment` |
| Close | `delivered_kg`, `confirmed_*` | `complete_match` |
| Close, nothing arrived | `delivered_kg` = 0, `match_events.reason` | `fail_delivery` |

## Appendix A: harvest and match functions

```sql
-- save_harvest_lot: create or edit a lot plus its private half, atomically.
create function private.save_harvest_lot(
  p_id uuid, p_farm_id uuid, p_crop_code text, p_quantity_kg numeric,
  p_display_unit public.quantity_unit, p_grade public.quality_grade, p_harvest_date date,
  p_min_price_per_kg numeric, p_notes text, p_status public.lot_status
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.require_org('agent');
  v_farm public.farms; v_lot public.harvest_lots;
begin
  select * into v_farm from public.farms
   where id = p_farm_id and organization_id = v_org and archived_at is null;
  if not found then perform private.fail('FARM_NOT_FOUND'); end if;

  select * into v_lot from public.harvest_lots where id = p_id for update;
  if not found then
    insert into public.harvest_lots (id, organization_id, crop_code, location_code,
      quantity_total_kg, display_unit, grade, harvest_date, status)
    values (p_id, v_org, p_crop_code, v_farm.location_code,
      p_quantity_kg, p_display_unit, p_grade, p_harvest_date, p_status);
    insert into public.harvest_lot_private (lot_id, organization_id, farmer_id, farm_id, min_price_per_kg, notes)
    values (p_id, v_org, v_farm.farmer_id, v_farm.id, p_min_price_per_kg, p_notes);
    perform private.audit('lot.created', 'harvest_lot', p_id);
    return p_id;
  end if;

  if v_lot.organization_id <> v_org then perform private.fail('FORBIDDEN'); end if;
  if p_quantity_kg < v_lot.quantity_committed_kg then perform private.fail('QUANTITY_BELOW_COMMITTED'); end if;
  if (p_crop_code, p_grade, v_farm.location_code)
       is distinct from (v_lot.crop_code, v_lot.grade, v_lot.location_code)
     and exists (select 1 from public.matches m where m.lot_id = p_id and m.status in ('proposed','confirmed')) then
    perform private.fail('LOT_LOCKED');
  end if;

  update public.harvest_lots set crop_code = p_crop_code, location_code = v_farm.location_code,
    quantity_total_kg = p_quantity_kg, display_unit = p_display_unit, grade = p_grade,
    harvest_date = p_harvest_date, status = p_status
  where id = p_id;
  update public.harvest_lot_private set farmer_id = v_farm.farmer_id, farm_id = v_farm.id,
    min_price_per_kg = p_min_price_per_kg, notes = p_notes
  where lot_id = p_id;
  perform private.audit('lot.updated', 'harvest_lot', p_id);
  return p_id;
end $$;

create function private.log_match(p_match uuid, p_event text, p_price numeric, p_qty numeric, p_reason text default null)
returns void language sql security definer set search_path = '' as $$
  insert into public.match_events (match_id, event, actor_id, actor_role, price_per_kg, quantity_kg, reason)
  values (p_match, p_event, (select auth.uid()),
    (select role from public.profiles where id = (select auth.uid())), p_price, p_qty, p_reason)
$$;

-- create_match: an agent shortlists a requirement, or a buyer asks for a lot.
-- Nothing is reserved yet. The farmer has not been asked.
create function private.create_match(p_id uuid, p_lot_id uuid, p_requirement_id uuid,
  p_quantity_kg numeric, p_price_per_kg numeric)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_agent uuid := private.approved_org('agent');
  v_buyer uuid := private.approved_org('buyer');
  v_lot public.harvest_lots; v_req public.buyer_requirements;
begin
  -- A retried submission with the same id is a success, not a duplicate.
  if exists (select 1 from public.matches where id = p_id
             and (agent_org_id = v_agent or buyer_org_id = v_buyer)) then return p_id; end if;
  select * into v_lot from public.harvest_lots where id = p_lot_id;
  select * into v_req from public.buyer_requirements where id = p_requirement_id;
  if v_lot.id is null or v_req.id is null then perform private.fail('NOT_FOUND'); end if;
  if (v_lot.organization_id = v_agent) is not true and (v_req.organization_id = v_buyer) is not true then
    perform private.fail('FORBIDDEN');
  end if;
  if not private.is_org_approved(v_lot.organization_id) or not private.is_org_approved(v_req.organization_id) then
    perform private.fail('ORG_NOT_APPROVED');
  end if;
  if v_lot.status <> 'available' then perform private.fail('LOT_NOT_AVAILABLE'); end if;
  if v_req.status <> 'open' then perform private.fail('REQUIREMENT_NOT_OPEN'); end if;
  if v_req.purchase_deadline < private.today_pk() then perform private.fail('REQUIREMENT_EXPIRED'); end if;
  if v_lot.crop_code <> v_req.crop_code then perform private.fail('CROP_MISMATCH'); end if;
  if v_lot.grade < v_req.min_grade then perform private.fail('GRADE_TOO_LOW'); end if;
  if p_quantity_kg > v_lot.quantity_available_kg or p_quantity_kg > v_req.quantity_remaining_kg then
    perform private.fail('INSUFFICIENT_QUANTITY');
  end if;
  if p_quantity_kg < least(v_req.min_lot_kg, v_req.quantity_remaining_kg) then
    perform private.fail('BELOW_MINIMUM_LOT');
  end if;

  begin
    insert into public.matches (id, lot_id, requirement_id, agent_org_id, buyer_org_id, initiated_by,
      quantity_kg, price_per_kg, buyer_decision)
    values (p_id, p_lot_id, p_requirement_id, v_lot.organization_id, v_req.organization_id,
      case when v_lot.organization_id = v_agent then 'agent' else 'buyer' end::public.user_role,
      p_quantity_kg, p_price_per_kg,
      case when v_lot.organization_id = v_agent then 'pending' else 'accepted' end::public.decision);
  exception when unique_violation then perform private.fail('MATCH_ALREADY_OPEN');
  end;
  insert into public.match_private (match_id, agent_org_id) values (p_id, v_lot.organization_id);
  perform private.log_match(p_id, 'proposed', p_price_per_kg, p_quantity_kg);
  perform private.notify_org(
    case when v_lot.organization_id = v_agent then v_req.organization_id else v_lot.organization_id end,
    'match.proposed', jsonb_build_object('crop', v_lot.crop_code, 'quantityKg', p_quantity_kg), '/matches/' || p_id);
  return p_id;
end $$;

-- Both sides have said yes: reserve quantity on both sides or fail completely.
-- Lock order is always match, lot, requirement, so two confirmations cannot deadlock.
create function private.confirm_match(p_match_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_m public.matches; v_lot public.harvest_lots; v_req public.buyer_requirements;
begin
  select * into v_m from public.matches where id = p_match_id for update;
  select * into v_lot from public.harvest_lots where id = v_m.lot_id for update;
  select * into v_req from public.buyer_requirements where id = v_m.requirement_id for update;
  if v_lot.status <> 'available' then perform private.fail('LOT_NOT_AVAILABLE'); end if;
  if v_req.status <> 'open' then perform private.fail('REQUIREMENT_NOT_OPEN'); end if;
  if v_req.purchase_deadline < private.today_pk() then perform private.fail('REQUIREMENT_EXPIRED'); end if;
  if v_m.quantity_kg > v_lot.quantity_available_kg or v_m.quantity_kg > v_req.quantity_remaining_kg then
    perform private.fail('INSUFFICIENT_QUANTITY');
  end if;
  update public.harvest_lots set quantity_committed_kg = quantity_committed_kg + v_m.quantity_kg where id = v_lot.id;
  update public.buyer_requirements set quantity_committed_kg = quantity_committed_kg + v_m.quantity_kg where id = v_req.id;
  update public.matches set status = 'confirmed', confirmed_at = now() where id = p_match_id;
  perform private.log_match(p_match_id, 'confirmed', v_m.price_per_kg, v_m.quantity_kg);
  perform private.audit('match.confirmed', 'match', p_match_id);
  perform private.notify_org(v_m.agent_org_id, 'match.confirmed', '{}', '/matches/' || p_match_id);
  perform private.notify_org(v_m.buyer_org_id, 'match.confirmed', '{}', '/matches/' || p_match_id);
end $$;

-- The agent records what the farmer decided, how they were asked, and the exact
-- estimate they were shown. p_expected_* stops a decision landing on changed terms.
create function private.record_farmer_decision(p_match_id uuid, p_decision public.decision,
  p_method public.consent_method, p_note text, p_expected_price numeric, p_expected_quantity numeric,
  p_estimate jsonb, p_engine_version text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_org uuid := private.require_org('agent'); v_m public.matches;
begin
  select * into v_m from public.matches where id = p_match_id for update;
  if not found or v_m.agent_org_id <> v_org then perform private.fail('NOT_FOUND'); end if;
  if v_m.status <> 'proposed' then perform private.fail('MATCH_NOT_OPEN'); end if;
  if p_decision = 'pending' or p_method is null then perform private.fail('DECISION_REQUIRED'); end if;
  if (v_m.price_per_kg, v_m.quantity_kg) is distinct from (p_expected_price, p_expected_quantity) then
    perform private.fail('MATCH_CHANGED');
  end if;
  update public.match_private set consent_method = p_method, consent_note = p_note,
    consent_recorded_by = (select auth.uid()), consent_recorded_at = now(),
    estimate = p_estimate, engine_version = p_engine_version
  where match_id = p_match_id;
  update public.matches set farmer_decision = p_decision,
    status = case when p_decision = 'declined' then 'declined' else status end
  where id = p_match_id;
  perform private.log_match(p_match_id, 'farmer_' || p_decision, v_m.price_per_kg, v_m.quantity_kg);
  perform private.audit('match.farmer_' || p_decision, 'match', p_match_id, jsonb_build_object('method', p_method));
  if p_decision = 'accepted' and v_m.buyer_decision = 'accepted' then
    perform private.confirm_match(p_match_id);
  else
    perform private.notify_org(v_m.buyer_org_id, 'match.farmer_' || p_decision, '{}', '/matches/' || p_match_id);
  end if;
end $$;

create function private.record_buyer_decision(p_match_id uuid, p_decision public.decision,
  p_expected_price numeric, p_expected_quantity numeric)
returns void language plpgsql security definer set search_path = '' as $$
declare v_org uuid := private.require_org('buyer'); v_m public.matches;
begin
  select * into v_m from public.matches where id = p_match_id for update;
  if not found or v_m.buyer_org_id <> v_org then perform private.fail('NOT_FOUND'); end if;
  if v_m.status <> 'proposed' then perform private.fail('MATCH_NOT_OPEN'); end if;
  if p_decision = 'pending' then perform private.fail('DECISION_REQUIRED'); end if;
  if (v_m.price_per_kg, v_m.quantity_kg) is distinct from (p_expected_price, p_expected_quantity) then
    perform private.fail('MATCH_CHANGED');
  end if;
  update public.matches set buyer_decision = p_decision,
    status = case when p_decision = 'declined' then 'declined' else status end
  where id = p_match_id;
  perform private.log_match(p_match_id, 'buyer_' || p_decision, v_m.price_per_kg, v_m.quantity_kg);
  if p_decision = 'accepted' and v_m.farmer_decision = 'accepted' then
    perform private.confirm_match(p_match_id);
  else
    perform private.notify_org(v_m.agent_org_id, 'match.buyer_' || p_decision, '{}', '/matches/' || p_match_id);
  end if;
end $$;

-- New terms always reopen the other side's decision. An agent can only counter
-- with the farmer's consent, so p_method is required for agents.
create function private.counter_offer(p_match_id uuid, p_price_per_kg numeric, p_quantity_kg numeric,
  p_method public.consent_method, p_note text, p_estimate jsonb, p_engine_version text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_agent uuid := private.approved_org('agent'); v_buyer uuid := private.approved_org('buyer');
  v_m public.matches; v_is_agent boolean; v_avail numeric; v_remaining numeric; v_min numeric;
begin
  select * into v_m from public.matches where id = p_match_id for update;
  v_is_agent := coalesce(v_m.agent_org_id = v_agent, false);
  if v_m.id is null or not (v_is_agent or coalesce(v_m.buyer_org_id = v_buyer, false)) then
    perform private.fail('NOT_FOUND');
  end if;
  if v_m.status <> 'proposed' then perform private.fail('MATCH_NOT_OPEN'); end if;
  if v_is_agent and p_method is null then perform private.fail('DECISION_REQUIRED'); end if;
  select quantity_available_kg into v_avail from public.harvest_lots where id = v_m.lot_id;
  select quantity_remaining_kg, min_lot_kg into v_remaining, v_min
    from public.buyer_requirements where id = v_m.requirement_id;
  if p_quantity_kg > v_avail or p_quantity_kg > v_remaining then perform private.fail('INSUFFICIENT_QUANTITY'); end if;
  if p_quantity_kg < least(v_min, v_remaining) then perform private.fail('BELOW_MINIMUM_LOT'); end if;
  update public.matches set price_per_kg = p_price_per_kg, quantity_kg = p_quantity_kg,
    farmer_decision = case when v_is_agent then 'accepted' else 'pending' end::public.decision,
    buyer_decision = case when v_is_agent then 'pending' else 'accepted' end::public.decision
  where id = p_match_id;
  update public.match_private set
    consent_method = case when v_is_agent then p_method end,
    consent_note = case when v_is_agent then p_note end,
    consent_recorded_by = case when v_is_agent then (select auth.uid()) end,
    consent_recorded_at = case when v_is_agent then now() end,
    estimate = case when v_is_agent then p_estimate end,
    engine_version = case when v_is_agent then p_engine_version end
  where match_id = p_match_id;
  perform private.log_match(p_match_id, case when v_is_agent then 'agent_countered' else 'buyer_countered' end,
    p_price_per_kg, p_quantity_kg);
  perform private.notify_org(case when v_is_agent then v_m.buyer_org_id else v_m.agent_org_id end,
    'match.countered', '{}', '/matches/' || p_match_id);
end $$;

create function private.cancel_match(p_match_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_agent uuid := private.approved_org('agent'); v_buyer uuid := private.approved_org('buyer');
  v_m public.matches;
begin
  select * into v_m from public.matches where id = p_match_id for update;
  if v_m.id is null or not (coalesce(v_m.agent_org_id = v_agent, false) or coalesce(v_m.buyer_org_id = v_buyer, false)) then
    perform private.fail('NOT_FOUND');
  end if;
  if v_m.status not in ('proposed','confirmed') then perform private.fail('MATCH_NOT_OPEN'); end if;
  perform 1 from public.shipments where match_id = p_match_id for update;
  if exists (select 1 from public.shipments where match_id = p_match_id and status in ('in_transit','delivered')) then
    perform private.fail('SHIPMENT_IN_PROGRESS');
  end if;
  if v_m.status = 'confirmed' then
    perform 1 from public.harvest_lots where id = v_m.lot_id for update;
    perform 1 from public.buyer_requirements where id = v_m.requirement_id for update;
    update public.harvest_lots set quantity_committed_kg = quantity_committed_kg - v_m.quantity_kg where id = v_m.lot_id;
    update public.buyer_requirements set quantity_committed_kg = quantity_committed_kg - v_m.quantity_kg where id = v_m.requirement_id;
  end if;
  update public.shipment_assignments a set is_active = false, ended_at = now(), ended_reason = 'match_cancelled'
    from public.shipments s where s.id = a.shipment_id and s.match_id = p_match_id and a.is_active;
  insert into public.shipment_events (shipment_id, from_status, to_status, actor_id, note)
    select id, status, 'cancelled', (select auth.uid()), 'match_cancelled'
    from public.shipments where match_id = p_match_id and status in ('pending','assigned');
  update public.shipments set status = 'cancelled', cancelled_at = now()
    where match_id = p_match_id and status in ('pending','assigned');
  update public.storage_allocations set status = 'cancelled', decided_at = now()
    where match_id = p_match_id and status = 'requested';
  update public.matches set status = 'cancelled' where id = p_match_id;
  perform private.log_match(p_match_id, 'cancelled', v_m.price_per_kg, v_m.quantity_kg, p_reason);
  perform private.audit('match.cancelled', 'match', p_match_id, jsonb_build_object('reason', p_reason));
  perform private.notify_org(case when v_m.agent_org_id = v_agent then v_m.buyer_org_id else v_m.agent_org_id end,
    'match.cancelled', '{}', '/matches/' || p_match_id);
end $$;

-- Closing a match replaces estimates with confirmed figures.
create function private.complete_match(p_match_id uuid, p_transport_cost numeric, p_storage_cost numeric,
  p_other_cost numeric, p_collected_kg numeric)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.require_org('agent'); v_m public.matches;
  v_mode public.delivery_mode; v_delivered numeric;
begin
  select * into v_m from public.matches where id = p_match_id for update;
  if not found or v_m.agent_org_id <> v_org then perform private.fail('NOT_FOUND'); end if;
  if v_m.status <> 'confirmed' then perform private.fail('MATCH_NOT_CONFIRMED'); end if;
  if p_transport_cost is null or p_storage_cost is null or p_other_cost is null then
    perform private.fail('COSTS_REQUIRED');
  end if;
  if exists (select 1 from public.shipments where match_id = p_match_id
             and status in ('pending','assigned','in_transit')) then
    perform private.fail('SHIPMENT_IN_PROGRESS');
  end if;
  select delivery_mode into v_mode from public.buyer_requirements where id = v_m.requirement_id for update;
  if v_mode = 'buyer_pickup' then
    v_delivered := p_collected_kg;
  else
    select sum(delivered_kg) into v_delivered from public.shipments
     where match_id = p_match_id and status = 'delivered' and leg <> 'farm_to_storage';
  end if;
  if coalesce(v_delivered, 0) <= 0 then perform private.fail('NOTHING_DELIVERED'); end if;
  if v_delivered > v_m.quantity_kg then perform private.fail('DELIVERED_MORE_THAN_AGREED'); end if;
  -- A shortfall goes back to the buyer's remaining need so it can be sourced again.
  update public.buyer_requirements
    set quantity_committed_kg = quantity_committed_kg - (v_m.quantity_kg - v_delivered)
    where id = v_m.requirement_id;
  update public.matches set status = 'completed', delivered_kg = v_delivered, completed_at = now()
    where id = p_match_id;
  update public.match_private set confirmed_transport_cost = p_transport_cost,
    confirmed_storage_cost = p_storage_cost, confirmed_other_cost = p_other_cost
    where match_id = p_match_id;
  perform private.log_match(p_match_id, 'completed', v_m.price_per_kg, v_delivered);
  perform private.audit('match.completed', 'match', p_match_id);
  perform private.notify_org(v_m.buyer_org_id, 'match.completed', '{}', '/matches/' || p_match_id);
end $$;

-- Closes a confirmed sale of which nothing reached the buyer. The buyer's need opens again.
-- The harvest stays committed, because the goods are gone and must not be sold twice.
create function private.fail_delivery(p_match_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.require_org('agent'); v_m public.matches;
  v_reason text := nullif(trim(p_reason), '');
  v_to_buyer numeric; v_to_store numeric;
begin
  select * into v_m from public.matches where id = p_match_id for update;
  if not found or v_m.agent_org_id <> v_org then perform private.fail('NOT_FOUND'); end if;
  if v_m.status <> 'confirmed' then perform private.fail('MATCH_NOT_CONFIRMED'); end if;
  if v_reason is null then perform private.fail('REASON_REQUIRED'); end if;
  perform 1 from public.shipments where match_id = p_match_id for update;
  if exists (select 1 from public.shipments where match_id = p_match_id
             and status in ('pending','assigned','in_transit')) then
    perform private.fail('SHIPMENT_IN_PROGRESS');
  end if;
  -- Null when there was no such load. Goods lost on the way to the buyer count even if they
  -- had reached the store before. Without a load to the buyer, the store's loads decide.
  select sum(delivered_kg) filter (where leg <> 'farm_to_storage'),
         sum(delivered_kg) filter (where leg = 'farm_to_storage')
    into v_to_buyer, v_to_store
    from public.shipments where match_id = p_match_id and status = 'delivered';
  if coalesce(v_to_buyer, v_to_store) is distinct from 0 then
    perform private.fail('DELIVERY_NOT_FAILED');
  end if;
  update public.buyer_requirements set quantity_committed_kg = quantity_committed_kg - v_m.quantity_kg
    where id = v_m.requirement_id;
  update public.storage_allocations set status = 'cancelled', decided_at = now()
    where match_id = p_match_id and status = 'requested';
  update public.matches set status = 'delivery_failed', delivered_kg = 0 where id = p_match_id;
  perform private.log_match(p_match_id, 'delivery_failed', v_m.price_per_kg, v_m.quantity_kg, v_reason);
  perform private.audit('match.delivery_failed', 'match', p_match_id, jsonb_build_object('reason', v_reason));
  perform private.notify_org(v_m.buyer_org_id, 'match.delivery_failed', '{}', '/matches/' || p_match_id);
end $$;
```

## Appendix B: storage and transport functions

```sql
create function private.request_storage(p_id uuid, p_facility_id uuid, p_lot_id uuid, p_match_id uuid,
  p_quantity_kg numeric, p_start_date date, p_end_date date)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.require_org('agent');
  v_f public.storage_facilities; v_lot public.harvest_lots; v_held numeric;
begin
  if exists (select 1 from public.storage_allocations where id = p_id and agent_org_id = v_org) then return p_id; end if;
  select * into v_lot from public.harvest_lots where id = p_lot_id and organization_id = v_org for update;
  if not found then perform private.fail('NOT_FOUND'); end if;
  select * into v_f from public.storage_facilities where id = p_facility_id;
  if not found or v_f.status <> 'active' or not private.is_org_approved(v_f.organization_id) then
    perform private.fail('FACILITY_NOT_AVAILABLE');
  end if;
  if not exists (select 1 from public.storage_facility_crops
                 where facility_id = p_facility_id and crop_code = v_lot.crop_code) then
    perform private.fail('CROP_NOT_SUPPORTED');
  end if;
  if p_match_id is not null and not exists (select 1 from public.matches
      where id = p_match_id and lot_id = p_lot_id and status = 'confirmed') then
    perform private.fail('MATCH_NOT_CONFIRMED');
  end if;
  select coalesce(sum(quantity_kg), 0) into v_held from public.storage_allocations
    where lot_id = p_lot_id and status in ('requested','approved');
  if v_held + p_quantity_kg > v_lot.quantity_total_kg then perform private.fail('INSUFFICIENT_QUANTITY'); end if;
  if p_quantity_kg > v_f.capacity_available_kg then perform private.fail('INSUFFICIENT_CAPACITY'); end if;
  insert into public.storage_allocations (id, facility_id, storage_org_id, agent_org_id, lot_id, match_id,
    crop_code, quantity_kg, start_date, end_date, rate_per_kg_day)
  values (p_id, p_facility_id, v_f.organization_id, v_org, p_lot_id, p_match_id,
    v_lot.crop_code, p_quantity_kg, p_start_date, p_end_date, v_f.rate_per_kg_day);
  perform private.notify_org(v_f.organization_id, 'storage.requested',
    jsonb_build_object('crop', v_lot.crop_code, 'quantityKg', p_quantity_kg), '/storage/requests');
  return p_id;
end $$;

-- Capacity moves here and only here, with the facility row locked.
create function private.respond_to_storage(p_allocation_id uuid, p_decision public.decision)
returns void language plpgsql security definer set search_path = '' as $$
declare v_org uuid := private.require_org('storage_provider'); v_a public.storage_allocations; v_free numeric;
begin
  select * into v_a from public.storage_allocations where id = p_allocation_id for update;
  if not found or v_a.storage_org_id <> v_org then perform private.fail('NOT_FOUND'); end if;
  if v_a.status <> 'requested' then perform private.fail('ALLOCATION_NOT_OPEN'); end if;
  if p_decision = 'pending' then perform private.fail('DECISION_REQUIRED'); end if;
  if p_decision = 'accepted' then
    select capacity_available_kg into v_free from public.storage_facilities where id = v_a.facility_id for update;
    if v_a.quantity_kg > v_free then perform private.fail('INSUFFICIENT_CAPACITY'); end if;
    update public.storage_facilities set capacity_reserved_kg = capacity_reserved_kg + v_a.quantity_kg
      where id = v_a.facility_id;
  end if;
  update public.storage_allocations set decided_at = now(),
    status = case when p_decision = 'accepted' then 'approved' else 'declined' end::public.allocation_status
    where id = p_allocation_id;
  perform private.audit('storage.' || p_decision, 'storage_allocation', p_allocation_id);
  perform private.notify_org(v_a.agent_org_id, 'storage.' || p_decision, '{}', '/storage/allocations');
end $$;

-- Agent withdraws a request, or either side releases space that was approved.
create function private.release_storage(p_allocation_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_agent uuid := private.approved_org('agent'); v_store uuid := private.approved_org('storage_provider');
  v_a public.storage_allocations;
begin
  select * into v_a from public.storage_allocations where id = p_allocation_id for update;
  if v_a.id is null or not (coalesce(v_a.agent_org_id = v_agent, false) or coalesce(v_a.storage_org_id = v_store, false)) then
    perform private.fail('NOT_FOUND');
  end if;
  if exists (select 1 from public.shipments where allocation_id = p_allocation_id
             and status in ('pending','assigned','in_transit')) then
    perform private.fail('SHIPMENT_IN_PROGRESS');
  end if;
  if v_a.status = 'requested' and v_a.agent_org_id = v_agent then
    update public.storage_allocations set status = 'cancelled', decided_at = now() where id = p_allocation_id;
  elsif v_a.status = 'approved' then
    perform 1 from public.storage_facilities where id = v_a.facility_id for update;
    update public.storage_facilities set capacity_reserved_kg = capacity_reserved_kg - v_a.quantity_kg
      where id = v_a.facility_id;
    update public.storage_allocations set status = 'released', released_at = now() where id = p_allocation_id;
  else
    perform private.fail('ALLOCATION_NOT_OPEN');
  end if;
  perform private.audit('storage.released', 'storage_allocation', p_allocation_id);
end $$;

create function private.create_shipment(p_id uuid, p_leg public.shipment_leg, p_match_id uuid,
  p_allocation_id uuid, p_quantity_kg numeric, p_pickup_date date)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.require_org('agent');
  v_m public.matches; v_a public.storage_allocations; v_lot public.harvest_lots;
  v_from text; v_to text; v_limit numeric; v_planned numeric;
begin
  if exists (select 1 from public.shipments where id = p_id and agent_org_id = v_org) then return p_id; end if;
  if p_match_id is not null then
    select * into v_m from public.matches where id = p_match_id and agent_org_id = v_org for update;
    if not found then perform private.fail('NOT_FOUND'); end if;
    if v_m.status <> 'confirmed' then perform private.fail('MATCH_NOT_CONFIRMED'); end if;
  end if;
  if p_allocation_id is not null then
    select * into v_a from public.storage_allocations where id = p_allocation_id and agent_org_id = v_org for update;
    if not found then perform private.fail('NOT_FOUND'); end if;
    if v_a.status <> 'approved' then perform private.fail('ALLOCATION_NOT_OPEN'); end if;
    if v_m.id is not null and v_m.lot_id <> v_a.lot_id then perform private.fail('NOT_FOUND'); end if;
  end if;
  if (p_leg = 'farm_to_storage') <> (v_m.id is null or p_leg = 'farm_to_storage')
     or (p_leg <> 'farm_to_buyer') <> (v_a.id is not null) then
    perform private.fail('INVALID_LEG');
  end if;
  if p_pickup_date < private.today_pk() then perform private.fail('PICKUP_IN_PAST'); end if;

  select * into v_lot from public.harvest_lots where id = coalesce(v_m.lot_id, v_a.lot_id);
  if p_leg = 'farm_to_storage' then
    v_limit := v_a.quantity_kg;
    select coalesce(sum(quantity_kg), 0) into v_planned from public.shipments
      where allocation_id = p_allocation_id and leg = 'farm_to_storage' and status <> 'cancelled';
  else
    v_limit := v_m.quantity_kg;
    select coalesce(sum(quantity_kg), 0) into v_planned from public.shipments
      where match_id = p_match_id and leg <> 'farm_to_storage' and status <> 'cancelled';
  end if;
  if v_planned + p_quantity_kg > v_limit then perform private.fail('INSUFFICIENT_QUANTITY'); end if;

  v_from := v_lot.location_code;
  if p_leg = 'storage_to_buyer' then
    select location_code into v_from from public.storage_facilities where id = v_a.facility_id;
  end if;
  if p_leg = 'farm_to_storage' then
    select location_code into v_to from public.storage_facilities where id = v_a.facility_id;
  else
    select delivery_location_code into v_to from public.buyer_requirements where id = v_m.requirement_id;
  end if;

  insert into public.shipments (id, leg, lot_id, match_id, allocation_id, agent_org_id, buyer_org_id,
    crop_code, quantity_kg, origin_code, destination_code, pickup_date)
  values (p_id, p_leg, v_lot.id, p_match_id, p_allocation_id, v_org, v_m.buyer_org_id,
    v_lot.crop_code, p_quantity_kg, v_from, v_to, p_pickup_date);
  insert into public.shipment_events (shipment_id, to_status, actor_id) values (p_id, 'pending', (select auth.uid()));
  return p_id;
end $$;

create function private.assign_vehicle(p_shipment_id uuid, p_vehicle_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_org uuid := private.require_org('agent'); v_s public.shipments; v_v public.vehicles;
begin
  select * into v_s from public.shipments where id = p_shipment_id for update;
  if not found or v_s.agent_org_id <> v_org then perform private.fail('NOT_FOUND'); end if;
  if v_s.status <> 'pending' then perform private.fail('INVALID_TRANSITION'); end if;
  select * into v_v from public.vehicles where id = p_vehicle_id for update;
  if not found or v_v.status <> 'available' or not private.is_org_approved(v_v.organization_id) then
    perform private.fail('VEHICLE_NOT_AVAILABLE');
  end if;
  if v_s.quantity_kg > v_v.capacity_kg then perform private.fail('VEHICLE_CAPACITY_EXCEEDED'); end if;
  begin
    insert into public.shipment_assignments (shipment_id, vehicle_id, transport_org_id, registration_number, pickup_date, assigned_by)
    values (p_shipment_id, p_vehicle_id, v_v.organization_id, v_v.registration_number, v_s.pickup_date, (select auth.uid()));
  exception when unique_violation then perform private.fail('VEHICLE_BUSY');
  end;
  update public.shipments set status = 'assigned', assigned_at = now(), transport_org_id = v_v.organization_id
    where id = p_shipment_id;
  insert into public.shipment_events (shipment_id, from_status, to_status, actor_id)
    values (p_shipment_id, 'pending', 'assigned', (select auth.uid()));
  perform private.notify_org(v_v.organization_id, 'shipment.assigned', '{}', '/shipments/' || p_shipment_id);
end $$;

-- Transporter declines, or the agent swaps vehicles: the shipment returns to pending.
create function private.unassign_vehicle(p_shipment_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_agent uuid := private.approved_org('agent'); v_carrier uuid := private.approved_org('transport_provider');
  v_s public.shipments;
begin
  select * into v_s from public.shipments where id = p_shipment_id for update;
  if v_s.id is null or not (coalesce(v_s.agent_org_id = v_agent, false) or coalesce(v_s.transport_org_id = v_carrier, false)) then
    perform private.fail('NOT_FOUND');
  end if;
  if v_s.status <> 'assigned' then perform private.fail('INVALID_TRANSITION'); end if;
  update public.shipment_assignments set is_active = false, ended_at = now(), ended_reason = p_reason
    where shipment_id = p_shipment_id and is_active;
  update public.shipments set status = 'pending', assigned_at = null, transport_org_id = null where id = p_shipment_id;
  insert into public.shipment_events (shipment_id, from_status, to_status, actor_id, note)
    values (p_shipment_id, 'assigned', 'pending', (select auth.uid()), p_reason);
  perform private.notify_org(case when v_s.agent_org_id = v_agent then v_s.transport_org_id else v_s.agent_org_id end,
    'shipment.unassigned', '{}', '/shipments/' || p_shipment_id);
end $$;

-- Assigned -> In transit -> Delivered. The agent may update for a driver with no phone.
create function private.advance_shipment(p_shipment_id uuid, p_to public.shipment_status, p_delivered_kg numeric, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_agent uuid := private.approved_org('agent'); v_carrier uuid := private.approved_org('transport_provider');
  v_s public.shipments;
begin
  select * into v_s from public.shipments where id = p_shipment_id for update;
  if v_s.id is null or not (coalesce(v_s.agent_org_id = v_agent, false) or coalesce(v_s.transport_org_id = v_carrier, false)) then
    perform private.fail('NOT_FOUND');
  end if;
  if not ((v_s.status = 'assigned' and p_to = 'in_transit') or (v_s.status = 'in_transit' and p_to = 'delivered')) then
    perform private.fail('INVALID_TRANSITION');
  end if;
  if p_to = 'delivered' and (p_delivered_kg is null or p_delivered_kg < 0 or p_delivered_kg > v_s.quantity_kg) then
    perform private.fail('INVALID_DELIVERED_QUANTITY');
  end if;
  update public.shipments set status = p_to,
    departed_at = case when p_to = 'in_transit' then now() else departed_at end,
    delivered_at = case when p_to = 'delivered' then now() end,
    delivered_kg = case when p_to = 'delivered' then p_delivered_kg end
  where id = p_shipment_id;
  if p_to = 'delivered' then
    update public.shipment_assignments set is_active = false, ended_at = now(), ended_reason = 'delivered'
      where shipment_id = p_shipment_id and is_active;
  end if;
  insert into public.shipment_events (shipment_id, from_status, to_status, actor_id, note)
    values (p_shipment_id, v_s.status, p_to, (select auth.uid()), p_note);
  perform private.notify_org(v_s.agent_org_id, 'shipment.' || p_to, '{}', '/shipments/' || p_shipment_id);
  if v_s.buyer_org_id is not null then
    perform private.notify_org(v_s.buyer_org_id, 'shipment.' || p_to, '{}', '/shipments/' || p_shipment_id);
  end if;
end $$;

create function private.cancel_shipment(p_shipment_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_org uuid := private.require_org('agent'); v_s public.shipments;
begin
  select * into v_s from public.shipments where id = p_shipment_id for update;
  if not found or v_s.agent_org_id <> v_org then perform private.fail('NOT_FOUND'); end if;
  if v_s.status not in ('pending','assigned') then perform private.fail('INVALID_TRANSITION'); end if;
  update public.shipment_assignments set is_active = false, ended_at = now(), ended_reason = 'shipment_cancelled'
    where shipment_id = p_shipment_id and is_active;
  update public.shipments set status = 'cancelled', cancelled_at = now() where id = p_shipment_id;
  insert into public.shipment_events (shipment_id, from_status, to_status, actor_id, note)
    values (p_shipment_id, v_s.status, 'cancelled', (select auth.uid()), p_reason);
  if v_s.transport_org_id is not null then
    perform private.notify_org(v_s.transport_org_id, 'shipment.cancelled', '{}', '/shipments/' || p_shipment_id);
  end if;
end $$;

create function private.set_organization_status(p_org_id uuid, p_status public.org_status)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then perform private.fail('FORBIDDEN'); end if;
  update public.organizations set status = p_status where id = p_org_id and kind <> 'admin';
  if not found then perform private.fail('NOT_FOUND'); end if;
  perform private.audit('organization.' || p_status, 'organization', p_org_id);
  perform private.notify_org(p_org_id, 'organization.' || p_status, '{}', '/dashboard');
end $$;
```
