# Dastavez Pakistan

**One-line plan:** Integrity → citizens are asked for unclear or extra payments for routine documents → a guide that shows the listed fee, papers and steps, and helps them question an extra charge.

## Quaid's principle
**Integrity**, and the Quaid's call against bribery and corruption.

It changed what we built. A normal guide stops at "here is the fee". Ours starts from the moment someone asks for more. The citizen enters the amount, sees the difference from the listed fee, gets three questions to ask at the counter, and can turn it into a complaint letter in one tap.

Integrity also applies to us. The app shows a fee only where we have a source, says "confirm with provider" where we do not, and never calls a higher amount proof of wrongdoing.

## The problem
A person getting a first CNIC, a learner permit or a child's passport often does not know the official fee, the papers needed or the order of steps. They make repeat trips, pay an agent, or pay extra without knowing whether it is official.

## Our solution
A light web app in Urdu and English with guides to public services, a fee check, a visit planner that combines papers for several services, and complaint letters with a personal tracker. No account is needed. Data stays on the user's device, and the app works offline after the first visit.

## Who benefits
Citizens doing routine paperwork, especially first-time applicants and people who prefer Urdu, and honest officials, because clear fees protect them too.

## How to test it
Easiest: download `app/Open-Dastavez.html` and open it in a browser. No installation or login is needed.

Or, with Node 22 or later, run `node backend/server.mjs` inside `app` and open http://127.0.0.1:4173

Then try this:

1. On the home page, press **Asked to pay extra? Check the fee**.
2. Choose **Learner permit**, enter `2500` and press **Check the fee**.
3. Press **No receipt? Prepare a complaint**. The letter form is already filled in. Choose a province and press **Prepare letter**.
4. Tick that you have filed it and press **Add to my tracker**.
5. Open **Visit planner** from the menu and choose **Child passport** to see one combined packing list.
6. Press **اردو** at the top to switch the whole app to Urdu.

**Limits:** This is an independent guide, not a government service. It does not submit complaints; the citizen sends the letter. Fees can change, and only services with a sourced fee appear in the fee check. Some entries still need confirmation, listed in `app/docs/verification-queue.csv`.

## Credits
- Service information: public agency websites, with sources in `app/data/evidence.json`. The public pages of pakistanos.app were used as a reference inventory; see `app/docs/SOURCES.md`.
- Illustrations are drawn in code (`app/frontend/art.js`). No external libraries are used.
- AI tools are listed in `submission.yml`.
- No quotes from the Quaid are used.
