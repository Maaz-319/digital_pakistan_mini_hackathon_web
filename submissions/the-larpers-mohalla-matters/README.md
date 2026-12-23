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

This is an early build with a test screen. All data is sample data in your browser; money is simulated.
1. Press the Urdu button.
2. Choose Gulberg, then Resident gbc-2. Press "I see this too" on MM-101: it becomes neighbour-confirmed.
3. Choose Model Town, Resident mtk-2. Confirm the fix on MM-105: the second 50% is recorded.
4. Pledge on MM-104 and join the clean-up. Refresh: changes stay. Reset restores the demo.

## Credits
React, Vite, TypeScript, Tailwind CSS. AI coding help: Claude and Gemini (Antigravity).
