# User Flows

## 1. How the six features connect

```mermaid
flowchart TD
  F1["1 Harvest registered"] --> F3["3 Matching ranks options"]
  F2["2 Requirement published"] --> F3
  F4["4 Storage capacity"] --> F3
  F5["5 Vehicles and rates"] --> F3
  F3 --> D{"Farmer decides"}
  D -- accepts --> C["Sale confirmed, quantity reserved"]
  D -- declines --> F3
  C --> S["Storage allocated if needed"] --> T["Shipments"]
  C --> T --> Z["Delivered, costs confirmed"]
  F1 & F2 & F4 & F5 & T --> F6["6 3D network"]
```

Storage and transport feed the matching engine as well as following from it. That is why facilities and vehicles need sample data before matching looks convincing.

## 2. Registration and approval (all roles)

1. Choose a language, then "Create account".
2. Pick a role, enter name, organization, town, phone, email and password.
3. Confirm email if the project requires it.
4. See "Waiting for approval". Profile and language can be edited. Publishing is disabled with an explanation.
5. An administrator approves. The user is notified and the dashboard unlocks.

| Edge case | Handling |
|---|---|
| Email already registered | Neutral message that does not reveal whether the account exists, with a sign-in link |
| Role tampered with in the request | Database trigger rejects anything but the four public roles |
| Organization suspended | Can sign in and read its own records, cannot write, and its records leave the market |

## 3. Agent: harvest to sale

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Available: publish
  Available --> Withdrawn: withdraw
  Withdrawn --> Available: publish again
  Available --> Available: part sold, remainder still matching
```

1. **Farmer.** Pick an existing farmer or add one with name and town.
2. **Harvest.** Crop, quantity and unit, grade, harvest date, optional minimum price.
3. **Matches.** Ranked options appear immediately.
4. **Consult.** Open the farmer view and explain up to three options.
5. **Propose** to the buyer, or answer a buyer's request.
6. **Record the farmer's decision** with how they were asked: in person, by phone, by voice message.
7. When both sides have accepted, the sale confirms and quantity is reserved.
8. **Arrange** storage if needed, then shipments and vehicles.
9. **Close** the sale with confirmed costs and review estimated against confirmed.

The farmer can be consulted before proposing or after the buyer accepts. The order does not matter; both acceptances are required.

## 4. Match lifecycle

```mermaid
stateDiagram-v2
  [*] --> Proposed: agent proposes or buyer asks
  Proposed --> Proposed: counter-offer resets the other side
  Proposed --> Confirmed: farmer and buyer both accepted
  Proposed --> Declined: either side declines
  Proposed --> Cancelled
  Confirmed --> Completed: delivered and costs confirmed
  Confirmed --> Cancelled: before any shipment departs
```

| Buyer \ Farmer | Pending | Accepted | Declined |
|---|---|---|---|
| **Pending** | Proposed | Proposed, buyer to answer | Declined |
| **Accepted** | Proposed, ask the farmer | **Confirmed** | Declined |
| **Declined** | Declined | Declined | Declined |

## 5. Buyer

1. Publish a requirement: crop, quantity, smallest acceptable lot, minimum grade, price, town, delivered or pickup, needed-from date and deadline.
2. Browse "Available harvests" for that requirement, ordered by fit and distance, with total coverage such as "3 lots cover 500 of 500 maund".
3. Ask for a harvest or answer an agent's proposal: accept, decline or counter.
4. Follow shipments and see delivered weight.

## 6. Storage provider

1. Register a facility: type, supported crops, total capacity, space used elsewhere, daily charge.
2. Receive a request with crop, quantity and dates.
3. Approve (space is reserved immediately) or decline.
4. Release the space when goods leave.

## 7. Transport provider

```mermaid
stateDiagram-v2
  [*] --> Pending: agent creates shipment
  Pending --> Assigned: vehicle assigned
  Assigned --> Pending: transporter declines or vehicle swapped
  Assigned --> InTransit: goods loaded
  InTransit --> Delivered: weight recorded
  Pending --> Cancelled
  Assigned --> Cancelled
```

1. Register vehicles with capacity, rate and base town.
2. See assigned loads. Decline with a reason, or start the trip.
3. Mark delivered with the delivered weight.

An agent can record the same steps for a driver who has no smartphone. The history shows who recorded each one.

## 8. Administrator

Review pending organizations, approve or suspend, and maintain towns, crops and cost assumptions. Administrators cannot read farmers, minimum prices or net returns, and cannot act on behalf of others.

## 9. Edge cases

"Code" is the stable error the database raises. All were exercised against the schema in this blueprint, except where marked.

| Workflow | Situation | Handling | Code |
|---|---|---|---|
| Harvest | Quantity larger than what remains | Refused, available quantity shown | `INSUFFICIENT_QUANTITY` |
| Harvest | Already sold to another buyer | Second confirmation fails, nothing changes, matches refresh | `INSUFFICIENT_QUANTITY` |
| Harvest | Quantity edited below what is sold | Refused | `QUANTITY_BELOW_COMMITTED` |
| Harvest | Crop, grade or town changed during a live proposal | Refused, cancel the proposal first | `LOT_LOCKED` |
| Harvest | Withdrawn while a proposal is open | Confirmation fails. Existing sales are unaffected | `LOT_NOT_AVAILABLE` |
| Any form | Submitted twice | Same client-generated id, so one record | none |
| Any form | Unknown town | Impossible: towns come from a list and a foreign key | none |
| Requirement | Deadline passed | Disappears from matching the next Pakistani calendar day | `REQUIREMENT_EXPIRED` |
| Requirement | Buyer lowers quantity below confirmed | Refused by a check constraint | `QUANTITY_BELOW_COMMITTED` |
| Match | Duplicate proposal for the same pair | Refused, link to the existing one | `MATCH_ALREADY_OPEN` |
| Match | Terms changed while someone was deciding | Decision refused, new terms shown | `MATCH_CHANGED` |
| Match | Two confirmations at the same moment | Row locks make one wait, then it is refused | `INSUFFICIENT_QUANTITY` |
| Match | Cancelled after confirmation | Quantity returns on both sides, open shipments and pending storage requests are cancelled | none |
| Match | Cancelled after departure | Refused | `SHIPMENT_IN_PROGRESS` |
| Match | Every load arrived with weight 0 | The agent closes the sale as "Delivery failed" with a reason. The buyer's need opens again, the lost crop does not return to sale | none |
| Storage | Request larger than free space | Refused | `INSUFFICIENT_CAPACITY` |
| Storage | Two approvals compete for the last space | Facility row lock, second refused | `INSUFFICIENT_CAPACITY` |
| Storage | Provider reduces capacity below what is reserved | Refused by a check constraint | `CAPACITY_BELOW_RESERVED` |
| Storage | Facility does not accept the crop | Not offered, and refused if forced | `CROP_NOT_SUPPORTED` |
| Transport | Load heavier than the vehicle | Refused, suggest splitting the shipment | `VEHICLE_CAPACITY_EXCEEDED` |
| Transport | Vehicle already booked that day | Refused | `VEHICLE_BUSY` |
| Transport | Breakdown before departure | Unassign with a reason, shipment returns to pending, assign another | none |
| Transport | Vehicle switched off with an active load | Refused until unassigned | `VEHICLE_HAS_ACTIVE_SHIPMENT` |
| Transport | Delivered weight is lower than loaded | Recorded. The shortfall returns to the buyer's remaining need at completion | none |
| Transport | Breakdown after departure | Version 1: record a note and deliver the actual weight, including zero. A mid-route transfer is planned | none |
| Access | User opens another organization's record | "Not found" page | `NOT_FOUND` |
