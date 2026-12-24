# Product Requirements

Source of truth for *what* we build. Derived from `HarvestLink_Proposal_GOAT.pdf` and the master planning brief.

## 1. Product principles

1. **The farmer decides.** Every sale carries a recorded farmer decision. The platform recommends and never commits.
2. **Assisted by design.** The farmer needs no account, phone or reading ability. The agent is the operator.
3. **Net return over headline price.** Ranking uses what the farmer is estimated to keep.
4. **Estimates look like estimates.** Estimated and confirmed figures are labelled differently everywhere.
5. **Explain everything.** No score or rank appears without its reasons.
6. **Three languages, equally.** English, Urdu and Roman Urdu are complete, not partial.

## 2. Personas

**Bilal, agricultural agent (primary).** Works with about 40 farmers around Okara. Uses an inexpensive Android phone on mobile data, speaks Punjabi and Urdu, and types in Roman Urdu. Today he phones buyers one at a time and keeps a paper register. He needs to register a harvest in two minutes in a field, compare options at a glance, and show or read them to the farmer.

**Aslam, farmer (beneficiary, no account).** Grows potatoes near Okara. Owns a basic phone and reads little. He needs to hear, in plain words, what he would receive from each option and why, and to say yes or no.

**Sana, buyer.** Buys for a food processor in Faisalabad. Uses a laptop. Needs reliable quantity and grade by a date, and must not see what farmers' minimum prices are.

**Rafiq, storage provider.** Runs a cold store. Some of his space is sold outside the platform. Needs requests he can approve without risk of overbooking.

**Imran, transport provider.** Owns three trucks. Needs to see assigned loads and update status from a phone.

**Ayesha, platform administrator.** Approves organizations and maintains crops, towns and cost assumptions. Must not be able to browse farmers' personal details.

## 3. Scope

Version 1 is **P0 and P1 together, all of it**. The labels give the order inside a phase: P0 is the core journey, P1 completes it. **P2** follows version 1, each item with its own short design.

| Area | P0 | P1 | P2 |
|---|---|---|---|
| Accounts | Sign up (4 roles), sign in, sign out, admin approval | Password reset (needs SMTP) | Team invitations |
| Farmers | Add, edit, archive farmer and farm | Search | Import list |
| Harvest | Create, edit, list, filter, withdraw | Sort, pagination | Photos |
| Requirements | Create, edit, pause, close, list | Duplicate a requirement | |
| Matching | Ranked list, breakdown, reasons, farmer view, decisions | Split plan, counter-offer, buyer-side view, feedback after completion | |
| Storage | Facilities, request, approve, release | Capacity bar history | Date-based booking |
| Transport | Vehicles, shipment, assign, advance, history | Vehicle swap, partial delivery | Multi-stop loads |
| 3D network | Nodes, routes, filters, details, 2D list equivalent | Live movement for in-transit routes | Terrain or map tiles |
| Languages | All P0 screens in three modes | All P1 screens | Regional languages |
| Admin | Approve and suspend organizations | Reference data and assumptions editing, audit log screen | |

**Out of scope for version 1:** payments, contracts, live market prices, SMS or WhatsApp delivery, GPS tracking, AI price prediction, native mobile apps. Where the interface mentions one, it is labelled "Planned".

## 4. User stories and acceptance criteria

IDs are referenced by tests and phases.

### Accounts
- **US-01** As a new user I register my organization and choose a role. *Accept when:* only agent, buyer, storage provider and transport provider can be chosen; the organization starts as pending; the user sees a clear "waiting for approval" state and cannot publish anything.
- **US-02** As an administrator I approve or suspend an organization. *Accept when:* approval takes effect on the user's next action; suspension hides that organization's market records; the action is in the audit log.
- **US-03** As an administrator I read the audit log. *Accept when:* entries show time, actor, action and record; nobody else can open it; it contains no farmer details.

### Harvest registration
- **US-10** As an agent I add a farmer and farm without creating an account for them. *Accept when:* name and town are enough; phone is optional; the farmer is visible only to my organization.
- **US-11** As an agent I register a harvest. *Accept when:* I can enter kg, maund or tonne and see the conversion; required fields are farm, crop, quantity, grade and harvest date; submitting twice creates one lot.
- **US-12** As an agent I search, filter and edit harvests. *Accept when:* I can filter by crop, status and farmer; I cannot reduce quantity below what is already sold, or change crop or grade while a proposal is live.
- **US-13** As an agent I record the farmer's minimum price. *Accept when:* it is optional and no buyer can ever retrieve it, including through the API.

### Buyer requirements
- **US-20** As a buyer I publish a requirement. *Accept when:* crop, quantity, minimum grade, price, delivery town, delivery mode, needed-from date and deadline are validated; expired requirements stop matching automatically.
- **US-21** As a buyer I see relevant harvests. *Accept when:* I see crop, grade, quantity, town, date and distance, and never the farmer's identity, minimum price or net return.
- **US-22** As a buyer I ask for a harvest. *Accept when:* a proposal is created and the agent is told; nothing is reserved until the farmer accepts.

### Matching
- **US-30** As an agent I see ranked options for a harvest. *Accept when:* options are ordered by estimated net return; each shows revenue, transport, storage, other costs and net; incompatible requirements are absent from the ranking.
- **US-31** As an agent I understand each rank. *Accept when:* each option lists plain-language reasons, and the option with the highest price explains why it is not first when that is the case.
- **US-32** As an agent I see how to split a large harvest. *Accept when:* a suggested plan covers the lot across several buyers without exceeding any of them.
- **US-33** As an agent I show options to the farmer. *Accept when:* a simplified view shows at most three options in the farmer's language with the amount they would receive.
- **US-34** As an agent I record the farmer's decision. *Accept when:* accept or decline needs a consent method; the exact estimate shown is stored; the sale confirms only when both sides have accepted the same price and quantity.
- **US-35** As either party I propose a new price. *Accept when:* the other side must decide again; an agent must record the farmer's consent to the new terms.
- **US-36** Two buyers cannot both be promised the same produce. *Accept when:* the second confirmation fails with a clear message and changes nothing.

### Storage
- **US-40** As a provider I list a facility with supported crops, capacity, charge and space used elsewhere.
- **US-41** As an agent I find suitable storage and request space. *Accept when:* only active facilities that accept the crop and have room are offered.
- **US-42** As a provider I approve or decline. *Accept when:* approval reserves space at once; total use can never exceed capacity, even with simultaneous approvals.

### Transport
- **US-50** As a transporter I list a vehicle with capacity, rate and base town.
- **US-51** As an agent I create a shipment and assign a vehicle. *Accept when:* load cannot exceed capacity; a vehicle cannot be booked twice for the same day; I cannot ship more than was sold.
- **US-52** As a transporter I move a shipment from assigned to in transit to delivered. *Accept when:* steps cannot be skipped; each step has a time and an actor; delivered weight can be lower than loaded weight.
- **US-53** As an agent I close the sale. *Accept when:* I enter confirmed costs and see estimated against confirmed net return.
- **US-54** As either party I rate a completed sale. *Accept when:* one rating from 1 to 5 with an optional comment per side, only after completion.

### Visualization
- **US-60** As any approved user I explore the network I am allowed to see. *Accept when:* node types are distinguishable without colour alone; selecting a node or route shows real record details with a link; filters work; the same information is available as a list.

### Language
- **US-70** As any user I switch language on any page. *Accept when:* I stay on the same page; every visible string changes; Urdu flips the layout; my choice is remembered.

## 5. Functional requirements

| ID | Requirement | Stories |
|---|---|---|
| FR-01 | Authentication, four self-service roles, admin approval, audit log | US-01 to 03 |
| FR-02 | Farmers and farms without farmer accounts | US-10 |
| FR-03 | Harvest lots with unit conversion and guarded edits | US-11 to 13 |
| FR-04 | Buyer requirements with lifecycle and expiry | US-20 to 22 |
| FR-05 | Matching: filters, costs, ranking, reasons, split plan | US-30 to 32 |
| FR-06 | Farmer consultation and recorded consent | US-33 to 35 |
| FR-07 | Transactional reservation of quantity | US-36 |
| FR-08 | Storage facilities, requests, transactional capacity | US-40 to 42 |
| FR-09 | Vehicles, shipments, assignment rules, status history | US-50 to 52 |
| FR-10 | Completion with confirmed costs, feedback | US-53, 54 |
| FR-11 | 3D network with accessible list equivalent | US-60 |
| FR-12 | Three language modes with RTL | US-70 |
| FR-13 | In-app notifications for events that need the user | all |
| FR-14 | Sample records and estimates visibly labelled | all |

## 6. Non-functional requirements

| ID | Requirement | Target |
|---|---|---|
| NFR-01 | Works on small phones | Usable at 360 px wide, no horizontal page scroll |
| NFR-02 | Low bandwidth | Core agent pages stay interactive on throttled "Slow 4G"; 3D code loads only on the network page |
| NFR-03 | Speed | Largest Contentful Paint under 2.5 s on a mid-range phone profile for dashboard and harvest list |
| NFR-04 | Accessibility | WCAG 2.2 AA for P0 screens; zero serious axe violations |
| NFR-05 | Security | RLS on every table; no secret key in the deployed application |
| NFR-06 | Integrity | No oversell, overbooking or double booking under concurrency |
| NFR-07 | Matching speed | Rank 500 requirements for one lot in under 200 ms, excluding database time |
| NFR-08 | Localization | No missing keys in any language; the build check fails otherwise |
| NFR-09 | Browser support | Chrome and Edge 111+, Firefox 111+, Safari 16.4+ (Next.js 16 minimum) |

## 7. Success measures for the demonstration

1. One harvest goes from registration to delivery live, touching all six features.
2. The audience can see the highest price losing to a better net return, and why.
3. A second attempt to sell the same produce is refused live.
4. The same page is shown in Urdu, right to left, without losing the user's place.

## 8. Ambiguities and the decisions taken

| Question | Decision | Why |
|---|---|---|
| Who accepts first, buyer or farmer? | Either. Both must accept the same terms. | Supports agent-led and buyer-led deals |
| When is produce reserved? | Only at confirmation | Proposals should not block a farmer's other options |
| Rank by total net or net per maund? | Total net for the quantity matched, with per-maund shown and sortable | The proposal says "estimated net return"; the split plan handles small, high-priced buyers |
| How heavy is a maund? | 40 kg | Common quoting unit in Punjab mandis. The older 37.32 kg maund is not used |
| Is the "expected selling price" shown to buyers? | No, it is a private minimum | Showing it would weaken the farmer's bargaining position |
| Does an agent charge commission? | Modelled as one platform-wide assumption, default 2.5% | Accepted by the team as an assumption |
| Can admins read farmer details? | No | Not needed for the job |

Open questions for the team are listed in [PROJECT_STATUS.md](PROJECT_STATUS.md).
