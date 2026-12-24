# API and Server Actions

## 1. Conventions

- **Reads** happen in Server Components through `features/*/queries.ts`.
- **Writes** are Server Actions in `features/*/actions.ts`.
- **Route Handlers** exist only where a URL is needed.
- Every action follows the same order: authenticate and check role, parse, call the database, revalidate, return.

### Result type

```ts
type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; code: ErrorCode; fieldErrors?: Record<string, string>; params?: Record<string, string | number> };
```

Actions never throw for expected failures and never return translated text. `fieldErrors` holds message keys.

### Standard shape

```ts
"use server";
export async function saveHarvest(input: unknown): Promise<ActionResult<{ id: string }>> {
  const session = await requireRole("agent");           // { ok: false } when not allowed
  if (!session.ok) return session;
  const parsed = harvestSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_harvest_lot", toRpcArgs(parsed.data));
  if (error) return databaseError(error);               // maps to ErrorCode
  revalidatePath("/[locale]/(app)/harvests", "layout");
  return { ok: true, data: { id: data } };
}
```

Navigation after success happens in the client with the locale-aware router, because the action does not know the locale.

## 2. Supabase clients

| File | Factory | Use |
|---|---|---|
| `lib/supabase/client.ts` | `createBrowserClient` | Realtime notifications. Added in Phase 3 with them |
| `lib/supabase/server.ts` | `createServerClient` with `cookies()` | Pages and actions, once per request |
| `lib/supabase/public.ts` | `createClient` without cookies | Cached reference data only |
| `scripts/seed.ts` | `createClient` with the secret key | Local seed only, never imported by `src/` |

### `proxy.ts` composition

1. Run next-intl's middleware to get a response (redirect or rewrite).
2. Create a Supabase server client whose `getAll` reads the request cookies, and whose `setAll` writes to that **same response**, including the headers it receives as its second argument.
3. Call `getClaims()`.
4. If the path is in the signed-in area and there are no claims, redirect to sign-in with a validated `next`, carrying over any cookies already set.
5. Return the response.

Matcher: skip `api`, `auth`, `_next` and paths with a file extension.

Only `GET` requests are redirected to sign-in. Server Actions are `POST` requests: they answer `UNAUTHENTICATED` themselves, so a form keeps its contents. `next` holds the path without the language, because the visitor may change language on the sign-in page.

Two Next.js settings protect this area. `logging.serverFunctions` is `false`, because the development terminal would otherwise print the arguments of every action, passwords included. `lib/supabase/server.ts` awaits `io()` before it creates the client, because the client reads the clock, which Cache Components does not allow while prerendering.

## 3. Server Actions

| Action | Role | Calls | Success refreshes |
|---|---|---|---|
| `signUp`, `signIn`, `signOut`, `requestPasswordReset`, `updatePassword` | public | Auth | session |
| `updateProfile`, `updateOrganization`, `setLocale` | any | update | settings |
| `addFarmer` (farmer and first farm), `saveFarmer`, `saveFarm`, `archiveFarmer`, `archiveFarm` | agent | insert or update | farmers |
| `saveHarvest`, `setHarvestStatus` (publish, withdraw) | agent | `save_harvest_lot` | harvests |
| `saveRequirement`, `setRequirementStatus` | buyer | insert or update | requirements |
| `proposeMatch` | agent, buyer | `create_match` | matches |
| `recordFarmerDecision` | agent | `record_farmer_decision` | matches, harvests |
| `recordBuyerDecision` | buyer | `record_buyer_decision` | matches, requirements |
| `counterOffer` | agent, buyer | `counter_offer` | matches |
| `previewCounterOffer` | agent | reads only | nothing. Returns the estimate for terms that are not sent yet |
| `cancelMatch` | agent, buyer | `cancel_match` | matches, harvests, shipments |
| `completeMatch` | agent | `complete_match` | matches |
| `failDelivery` | agent | `fail_delivery` | matches, requirements |
| `saveFeedback` | agent, buyer | insert | match |
| `saveFacility` | storage provider | insert or update, crops | facilities |
| `requestStorage` | agent | `request_storage` | allocations |
| `respondToStorage` | storage provider | `respond_to_storage` | requests, facilities |
| `releaseStorage` | agent, storage provider | `release_storage` | allocations |
| `saveVehicle` | transport provider | insert or update | vehicles |
| `createShipment`, `cancelShipment` | agent | same-named functions | shipments |
| `assignVehicle` | agent | `assign_vehicle` | shipment |
| `unassignVehicle` | agent, transport provider | `unassign_vehicle` | shipment |
| `startShipment`, `deliverShipment` | agent, transport provider | `advance_shipment` | shipment, match |
| `setOrganizationStatus` | admin | `set_organization_status` | the current page |
| `saveTown`, `saveCrop`, `saveAssumptions` | admin | insert or update | `updateTag("reference")`. A new town or crop gets its code from the English name; a taken code is a field error |
| `markNotificationsRead` | any | update `read_at` | the current page |

**`recordFarmerDecision` and agent `counterOffer` recompute the estimate on the server** with the current terms and pass it to the function. An estimate sent by the browser is never accepted. The browser sends only the net return that was on the screen, as `net`. If the new calculation gives another net, for example because a freight rate changed, the action answers `MATCH_CHANGED` and nothing is saved. The farmer then decides about the figure that will really be stored.

Every match action refreshes the whole signed-in area, because one decision changes offers, harvests, requirements and the dashboard.

Every storage action refreshes the whole signed-in area. `saveFacility` changes the facility row and its crop list in separate requests. If the second fails, the action reports it and the form stays open. Moving this into a function is a sensible later improvement.

## 4. Input schemas (Zod)

| Schema | Rules |
|---|---|
| `farmerSchema` | name 2 to 120, town code required, phone optional and normalized to `+92…`, notes up to 1,000 |
| `harvestSchema` | farm id, crop code, quantity > 0 with unit, converted ≤ 1,000,000 kg, grade, harvest date within one year either way, minimum price optional and > 0 |
| `requirementSchema` | quantity > 0, minimum lot ≤ quantity, price > 0, needed-from ≥ today when creating, deadline ≥ needed-from and ≥ today, distance optional, minimum lot optional (1 kg when empty) |
| `farmerDecisionSchema` | match id, `accepted` or `declined`, consent method required, expected price and quantity |
| `facilitySchema` | total > 0, external ≥ 0 and ≤ total, at least one crop, daily charge ≥ 0 |
| `vehicleSchema` | registration trimmed and uppercased, capacity > 0, rate > 0 |
| `shipmentSchema` | quantity > 0, pickup date ≥ today |
| `advanceSchema` | delivered weight required when delivering, 0 to loaded weight |

The same schema validates in the form and in the action. The browser chooses the id of a new record at the first attempt and sends the same id again, so a repeated attempt never adds a second record.

## 5. Error codes

Business functions raise SQLSTATE `P0001` with the code as the message. Constraint violations are mapped by constraint name.

| Code | Meaning | User guidance |
|---|---|---|
| `UNAUTHENTICATED` | No session | Sign in again, keep the form |
| `FORBIDDEN` | Wrong role or organization not approved | Explain approval status |
| `VALIDATION` | Input rejected | Field messages |
| `INVALID_CREDENTIALS` | Wrong email or wrong password | One message for both |
| `EMAIL_NOT_CONFIRMED` | The link in the email was not opened | Open it, then sign in |
| `SIGN_UP_FAILED` | Account not created, also when the address is taken | Neutral message with a sign-in link |
| `WEAK_PASSWORD` | Supabase refused the password | Choose another |
| `RATE_LIMITED` | Too many authentication requests | Wait a few minutes |
| `NOT_FOUND`, `FARM_NOT_FOUND` | Missing or not visible | Back to the list |
| `ORG_NOT_APPROVED` | Other party suspended | Choose another option |
| `INSUFFICIENT_QUANTITY` | Not enough produce or need left | Show what remains, refresh |
| `QUANTITY_BELOW_COMMITTED` | Edit below sold quantity | Show the minimum allowed |
| `BELOW_MINIMUM_LOT` | Smaller than the buyer accepts | Show the minimum lot |
| `CROP_MISMATCH`, `GRADE_TOO_LOW` | Incompatible | Refresh matches |
| `LOT_NOT_AVAILABLE`, `LOT_LOCKED` | Withdrawn, or has live proposals | Link to the harvest or its proposals |
| `REQUIREMENT_NOT_OPEN`, `REQUIREMENT_EXPIRED`, `REQUIREMENT_LOCKED` | Paused or closed, past deadline, or in use | Refresh |
| `MATCH_ALREADY_OPEN` | Duplicate proposal | Link to it |
| `MATCH_CHANGED` | Terms moved | Show the new terms |
| `MATCH_NOT_OPEN`, `MATCH_NOT_CONFIRMED` | Wrong stage | Refresh |
| `DECISION_REQUIRED` | Consent method or decision missing | Focus the field |
| `COSTS_REQUIRED`, `NOTHING_DELIVERED`, `DELIVERED_MORE_THAN_AGREED` | Cannot close yet | Say what is missing |
| `REASON_REQUIRED`, `DELIVERY_NOT_FAILED` | Closing as "Delivery failed" needs a reason, and nothing may have arrived | Say what is missing |
| `FACILITY_NOT_AVAILABLE`, `CROP_NOT_SUPPORTED`, `INSUFFICIENT_CAPACITY`, `CAPACITY_BELOW_RESERVED`, `ALLOCATION_NOT_OPEN` | Storage rules | Suggest other facilities |
| `VEHICLE_NOT_AVAILABLE`, `VEHICLE_CAPACITY_EXCEEDED`, `VEHICLE_BUSY`, `VEHICLE_HAS_ACTIVE_SHIPMENT` | Vehicle rules | Suggest another vehicle or a split |
| `INVALID_TRANSITION`, `INVALID_LEG`, `INVALID_DELIVERED_QUANTITY`, `PICKUP_IN_PAST`, `SHIPMENT_IN_PROGRESS` | Shipment rules | Refresh and explain |
| `ALREADY_RATED` | This side has already rated the sale | Show the saved rating |
| `HAS_ACTIVE_HARVEST` | A farmer or farm with an unsold harvest cannot be archived | Withdraw the harvest first |
| `NO_CONNECTION` | The request got no answer. Set in the browser | Try again, the form is kept |
| `INVALID_ROLE` | Sign-up metadata tampered with | Generic failure |
| `UNEXPECTED` | Anything else | Message with a reference id |

Constraint names: `lot_commitment_within_total` and `requirement_commitment_within_total` → `QUANTITY_BELOW_COMMITTED`; `facility_capacity_not_exceeded` → `CAPACITY_BELOW_RESERVED`. SQLSTATE `42501` → `FORBIDDEN`. SQLSTATE `23505` on a primary key for a retried insert → treat as success after confirming that the row is ours.

## 6. Route Handlers

| Route | Method | Behaviour |
|---|---|---|
| `/auth/confirm` | GET | `verifyOtp({ type, token_hash })`, then redirect to a validated local `next`, or to `/link-expired` |
| `/api/health` | GET | Reads one crop with the public client. `200 {"status":"ok"}` or `503 {"status":"error"}`. No version or configuration details |

## 7. Queries

| Query | Notes |
|---|---|
| `getMatchingInput(lotId)` | Lot, private half, open requirements for the crop, vehicles, facilities with that crop, assumptions. Parallel requests |
| `listHarvests`, `listRequirements`, `listFarmers` | Filters, order and page from URL parameters, 20 rows, total count. A buyer lists its own requirements, an agent those that are open, not expired and not yet filled |
| `getDashboard(role, organizationId)`, `getAdminFigures()` | Only what that dashboard shows. Quantities are added up over at most 1,000 rows |
| `getNetwork(filters)` | Nodes and links, capped at 300 |
| `getReferenceData()` | `'use cache'`, `cacheLife('hours')`, `cacheTag('reference')`, public client |

Select named columns, never `*`, in list queries. PostgreSQL `numeric` values arrive as JSON numbers, and all our ranges are within safe precision.

## 8. Realtime

One subscription per signed-in session, on `notifications` filtered by `user_id`. On insert, refresh the current route and the count. A toast announces whatever is new in the refreshed list, however it was found. If the connection drops, the count still updates on navigation.

Supabase reports `SUBSCRIBED` up to about 3 seconds before it really follows the database, and rows added in between are never delivered. It then sends a `system` message with `extension: "postgres_changes"` and `status: "ok"`. The list is refreshed on that message and not on `SUBSCRIBED`, so nothing is missed.

The texts are in `messages/*.json` under `notifications.items`. A code without a text shows a general one, so each phase adds the texts for the codes it starts to send. A notification links to its record only when that page exists.

## Appendix A: public database functions

```sql
-- Public entry points. SECURITY INVOKER wrappers: the Data API can call these,
-- while the SECURITY DEFINER bodies stay in the unexposed "private" schema.
create function public.save_harvest_lot(p_id uuid, p_farm_id uuid, p_crop_code text, p_quantity_kg numeric, p_display_unit public.quantity_unit, p_grade public.quality_grade, p_harvest_date date, p_min_price_per_kg numeric, p_notes text, p_status public.lot_status)
returns uuid language sql security invoker set search_path = '' as $$
  select private.save_harvest_lot(p_id, p_farm_id, p_crop_code, p_quantity_kg, p_display_unit, p_grade, p_harvest_date, p_min_price_per_kg, p_notes, p_status)
$$;

create function public.create_match(p_id uuid, p_lot_id uuid, p_requirement_id uuid, p_quantity_kg numeric, p_price_per_kg numeric)
returns uuid language sql security invoker set search_path = '' as $$
  select private.create_match(p_id, p_lot_id, p_requirement_id, p_quantity_kg, p_price_per_kg)
$$;

create function public.record_farmer_decision(p_match_id uuid, p_decision public.decision, p_method public.consent_method, p_note text, p_expected_price numeric, p_expected_quantity numeric, p_estimate jsonb, p_engine_version text)
returns void language sql security invoker set search_path = '' as $$
  select private.record_farmer_decision(p_match_id, p_decision, p_method, p_note, p_expected_price, p_expected_quantity, p_estimate, p_engine_version)
$$;

create function public.record_buyer_decision(p_match_id uuid, p_decision public.decision, p_expected_price numeric, p_expected_quantity numeric)
returns void language sql security invoker set search_path = '' as $$
  select private.record_buyer_decision(p_match_id, p_decision, p_expected_price, p_expected_quantity)
$$;

create function public.counter_offer(p_match_id uuid, p_price_per_kg numeric, p_quantity_kg numeric, p_method public.consent_method, p_note text, p_estimate jsonb, p_engine_version text)
returns void language sql security invoker set search_path = '' as $$
  select private.counter_offer(p_match_id, p_price_per_kg, p_quantity_kg, p_method, p_note, p_estimate, p_engine_version)
$$;

create function public.cancel_match(p_match_id uuid, p_reason text)
returns void language sql security invoker set search_path = '' as $$
  select private.cancel_match(p_match_id, p_reason)
$$;

create function public.complete_match(p_match_id uuid, p_transport_cost numeric, p_storage_cost numeric, p_other_cost numeric, p_collected_kg numeric)
returns void language sql security invoker set search_path = '' as $$
  select private.complete_match(p_match_id, p_transport_cost, p_storage_cost, p_other_cost, p_collected_kg)
$$;

create function public.fail_delivery(p_match_id uuid, p_reason text)
returns void language sql security invoker set search_path = '' as $$
  select private.fail_delivery(p_match_id, p_reason)
$$;

create function public.request_storage(p_id uuid, p_facility_id uuid, p_lot_id uuid, p_match_id uuid, p_quantity_kg numeric, p_start_date date, p_end_date date)
returns uuid language sql security invoker set search_path = '' as $$
  select private.request_storage(p_id, p_facility_id, p_lot_id, p_match_id, p_quantity_kg, p_start_date, p_end_date)
$$;

create function public.respond_to_storage(p_allocation_id uuid, p_decision public.decision)
returns void language sql security invoker set search_path = '' as $$
  select private.respond_to_storage(p_allocation_id, p_decision)
$$;

create function public.release_storage(p_allocation_id uuid)
returns void language sql security invoker set search_path = '' as $$
  select private.release_storage(p_allocation_id)
$$;

create function public.create_shipment(p_id uuid, p_leg public.shipment_leg, p_match_id uuid, p_allocation_id uuid, p_quantity_kg numeric, p_pickup_date date)
returns uuid language sql security invoker set search_path = '' as $$
  select private.create_shipment(p_id, p_leg, p_match_id, p_allocation_id, p_quantity_kg, p_pickup_date)
$$;

create function public.assign_vehicle(p_shipment_id uuid, p_vehicle_id uuid)
returns void language sql security invoker set search_path = '' as $$
  select private.assign_vehicle(p_shipment_id, p_vehicle_id)
$$;

create function public.unassign_vehicle(p_shipment_id uuid, p_reason text)
returns void language sql security invoker set search_path = '' as $$
  select private.unassign_vehicle(p_shipment_id, p_reason)
$$;

create function public.advance_shipment(p_shipment_id uuid, p_to public.shipment_status, p_delivered_kg numeric, p_note text)
returns void language sql security invoker set search_path = '' as $$
  select private.advance_shipment(p_shipment_id, p_to, p_delivered_kg, p_note)
$$;

create function public.cancel_shipment(p_shipment_id uuid, p_reason text)
returns void language sql security invoker set search_path = '' as $$
  select private.cancel_shipment(p_shipment_id, p_reason)
$$;

create function public.set_organization_status(p_org_id uuid, p_status public.org_status)
returns void language sql security invoker set search_path = '' as $$
  select private.set_organization_status(p_org_id, p_status)
$$;
```
