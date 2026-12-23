# Mohalla Matters

Team: The Larpers. Problem 6.

**Live demo:** https://digital-pakistan-mini-hackathon-web.vercel.app

## Quaid's principle
Discipline, duty and public service. Because of it, the second half of the funds stays locked until neighbours confirm the repair or an auditor reviews it, and missed deadlines show publicly. Residents share the duty by confirming fixes and joining clean-ups.

## The problem
Mohalla residents report garbage, broken lights or drains, get no follow-up, and cannot see what was spent.

## Our solution
A bilingual (English/Urdu) civic app following the full loop:
**report → benchmark → 50% simulated escrow → completion proof → 3 neighbour confirmations → remaining 50% released** (or auditor review if rejected/expired).

## Who benefits
Residents (including Urdu-first users), mohalla leaders, municipal workers, and government auditors.

## How to test it
Needs Node 20.19+ or 22.12+.

```bash
cd app
npm ci
npm run dev
```

For a production build: `npm run build` (outputs to `dist`). Roles switch in the persona bar — no passwords.

**Suggested 90-second walk-through (open Demo controls → Reset first):**
1. Switch to **اردو** and back; confirm right-to-left layout while the map stays fixed left-to-right.
2. On **Map**, check the overdue Shadman pin (`MM-102`), tap mohallas for leader cards, and note the dashed cluster edge (`MM-108`).
3. As **Resident `mtk-2`**, open `MM-105` and press **Yes, it is fixed** (3rd confirmation) → second PKR 3,000 is recorded in the budget trail.
4. On **Report**, submit a new issue with a sample photo (or a phone photo); confirm the new pin appears and survives refresh.
5. Switch to **Auditor**, open **Issues**, and review disputed `MM-107` in the Auditor Queue (release remainder or send back for rework).
6. On **Events**, sign up for an event, toggle the **Per 1,000 residents** vs **Raw total** campaign leaderboard, and log a Phase 1 action. Use `+24h` in **Demo controls** to test deadline expiry into **Disputed**.

## Honest limits
- All data is sample/demo data stored in your browser (`localStorage`, key `mohalla_matters_v1`), so it can be edited locally.
- Funds and escrow releases are **simulated** — no real money moves.
- The map is a schematic sample map and the location check is **simulated** (`In mohalla (simulated)`).
- No real authentication, backend, or notifications.

## Intentionally excluded & roadmap
- **Excluded:** Zakat and any mock NADRA database (personal data risk, recipient dignity, ID records do not reflect current need, and Zakat must stay separate from repair funds); real CNIC elections and recall; citizen scoring/social credit; runtime AI.
- **Roadmap:** Server-side identity and location checks, kiosk/volunteer filing and Urdu voice input for residents without smartphones, and SMS updates.

## Credits
React, Vite, TypeScript, Tailwind CSS; sample SVG graphics made by the team. AI coding help: Claude and Gemini (Antigravity). No quotes attributed to Quaid.
