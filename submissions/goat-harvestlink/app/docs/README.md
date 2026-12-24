# HarvestLink

**Agricultural Supply Chain Intelligence & Coordination Platform**
Team GOAT. Hackathon theme: *Digital Pakistan: Quaid's Vision, Today's Tech*. Problem 5: Economy and Self-Reliance.

> **Project state: in development, see [PROJECT_STATUS.md](PROJECT_STATUS.md).** This directory is the approved blueprint. The phases are in [DEVELOPMENT_PHASES.md](DEVELOPMENT_PHASES.md), with Claude Code, in the `harvestlink` folder on the laptop that contains this `docs` folder. The full scope is planned; there are no time-based cuts.

## The problem

In Pakistan's agricultural supply chains, available produce, buyer demand, storage space and transport are often poorly coordinated. Delays in finding a suitable buyer or arranging logistics can reduce the quality and value of perishable crops. Information sits in separate phone contacts and manual records, so options are slow to compare and arrangements are hard to track.

## The solution

An agricultural agent registers a farmer's harvest. HarvestLink finds compatible buyers, estimates transport, storage and other costs, and ranks the options by **estimated net return to the farmer**, not by headline price. The agent explains the options, the farmer decides, and storage and transport are coordinated in the same place.

**The farmer makes the final selling decision.** This is a database constraint, not only a screen: a sale cannot reach `confirmed` until the farmer's acceptance has been recorded.

## Objectives

1. Reach buyers beyond the agent's immediate contacts.
2. Coordinate storage and transport that already exist.
3. Compare prices and estimated costs before a selling decision.
4. Include farmers who have no smartphone, reliable internet or digital experience.

## The six features

| # | Feature | What it does | Built in |
|---|---|---|---|
| 1 | Harvest Registration | Agent records a farmer's crop, quantity, grade, date and location | Phase 4 |
| 2 | Buyer Requirements | Buyer publishes crop, quantity, minimum grade, price and deadline | Phase 4 |
| 3 | Intelligent Matching | Compatible options ranked by estimated net return, each explained | Phase 5 |
| 4 | Storage Management | Facilities, capacity, charges, and allocations that cannot overbook | Phase 6 |
| 5 | Transport Coordination | Vehicles, assignment within capacity, tracked shipments | Phase 7 |
| 6 | 3D Supply Chain Network | Interactive map of farms, buyers, storage, vehicles and routes | Phase 8 |

## Who uses it

| Role | Account | Main job |
|---|---|---|
| Agricultural agent / mandi representative | Yes, primary user | Registers harvests, compares matches, records farmer decisions, arranges logistics |
| Buyer | Yes | Publishes requirements, responds to proposals |
| Storage provider | Yes | Lists facilities, approves allocations |
| Transport provider | Yes | Lists vehicles, moves shipments |
| Platform administrator | Yes, never self-registered | Approves organizations, maintains reference data |
| **Farmer** | **No account needed** | Is represented by an agent and makes the selling decision |

## Architecture in one paragraph

A Next.js 16 App Router application on our own VPS talks to hosted Supabase (PostgreSQL, Auth, Realtime for notifications). Server Components read under Row Level Security as the signed-in user. Simple edits go through Server Actions with column-level grants. Anything that moves quantity, capacity or money state goes through a PostgreSQL function that locks the rows involved. The matching engine is a pure TypeScript module with no I/O, so every calculation can be unit tested. English, Urdu (right to left) and Roman Urdu are built in from Phase 1. Details: [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md).

## Setup (once Phase 0 has been executed)

```bash
npm install
cp .env.example .env.local     # fill in, see MANUAL_SETUP_GUIDE.md
npx supabase db push --remote  # apply migrations to the linked project
npm run seed                   # load clearly labelled sample data
npm run dev                    # http://localhost:3000
```

Phase 0 needs tasks M1 and M2, and the database needs M3 to M7, all in [MANUAL_SETUP_GUIDE.md](MANUAL_SETUP_GUIDE.md).

## Documentation map

| If you want to know | Read |
|---|---|
| What we are building and why | [PRODUCT_REQUIREMENTS.md](PRODUCT_REQUIREMENTS.md), [USER_FLOWS.md](USER_FLOWS.md) |
| How it is put together | [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md), [TECH_STACK.md](TECH_STACK.md) |
| How it looks and reads | [UI_UX_DESIGN_SYSTEM.md](UI_UX_DESIGN_SYSTEM.md), [LOCALIZATION_AND_ACCESSIBILITY.md](LOCALIZATION_AND_ACCESSIBILITY.md) |
| The data and who may touch it | [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md), [DATABASE_RLS_SECURITY.md](DATABASE_RLS_SECURITY.md) |
| The rules and the maths | [BUSINESS_LOGIC_AND_MATCHING.md](BUSINESS_LOGIC_AND_MATCHING.md), [API_AND_SERVER_ACTIONS.md](API_AND_SERVER_ACTIONS.md) |
| How to build it | [DEVELOPMENT_PHASES.md](DEVELOPMENT_PHASES.md), [CODING_STANDARDS.md](CODING_STANDARDS.md), [AI_DEVELOPMENT_INSTRUCTIONS.md](AI_DEVELOPMENT_INSTRUCTIONS.md) |
| How to prove it works | [TESTING_STRATEGY.md](TESTING_STRATEGY.md), [PROJECT_STATUS.md](PROJECT_STATUS.md) |
| How to set up, deploy and demo it | [MANUAL_SETUP_GUIDE.md](MANUAL_SETUP_GUIDE.md), [DEPLOYMENT_VPS.md](DEPLOYMENT_VPS.md), [SAMPLE_DATA_AND_DEMO.md](SAMPLE_DATA_AND_DEMO.md), [HACKATHON_PRESENTATION.md](HACKATHON_PRESENTATION.md) |

**When documents disagree**, precedence is: the team's recorded answers in PROJECT_STATUS, the proposal PDF (`HarvestLink_Proposal_GOAT.pdf` in this folder), then PRODUCT_REQUIREMENTS, then the specialist document for the topic (for example DATABASE_SCHEMA for a column name), then everything else. Fix the losing document in the same change.

## Honesty about data

Sample records, prices, distances and costs in this project are invented for demonstration and labelled as such in the interface. They are not live or verified market data.
