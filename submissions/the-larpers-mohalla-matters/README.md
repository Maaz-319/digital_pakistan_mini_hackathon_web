# Mohalla Matters

Team: The Larpers. Problem 6.

## Quaid's principle
Discipline, duty and public service. We treat it as a shared duty: a report needs neighbours to confirm it, and the second payment waits until neighbours confirm the fix.

## The problem
Residents see garbage, broken roads and dead street lights, but complaints are scattered, easy to ignore, and nobody can see where money goes.

## Our solution
A bilingual (English/Urdu) app where a mohalla confirms issues, tracks their status, follows the budget trail and joins local events.

## Who benefits
Residents, mohalla leaders and local councils.

## How to test it
Needs Node 20.19+ or 22.12+. Run `cd app`, `npm install`, `npm run dev`. No login.

This build completes Phases 0–3: app shell, schematic SVG map, report form with compressed photo upload and duplicate check, issue list/detail views, and the budget trail/ledger. All data is sample data in your browser; money is simulated.
1. Switch language with the Urdu button and verify right-to-left layout (the map stays fixed left-to-right).
2. On the Map tab, tap a mohalla for its leader card or tap a pin to open the issue (MM-108 is a 60/40 shared cluster).
3. On Report, submit a new issue with a photo (or sample photo) and confirm it appears on the map and survives refresh.
4. On Budget, verify seeded totals (PKR 81,000 allocated, 45,000 released, 36,000 locked) and tap any ticket link.

## Credits
React, Vite, TypeScript, Tailwind CSS. AI coding help: Claude and Gemini (Antigravity).
