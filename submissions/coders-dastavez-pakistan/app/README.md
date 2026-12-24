# Dastavez Pakistan

## Open the project

Extract the zip. Double-click Open-Dastavez.html for the portable edition. It uses a self-contained snapshot compiled from the source folders. Some browsers restrict storage and clipboard access on local files.

For the local server, install Node 22 or later. Open a terminal beside package.json and run

    node backend/server.mjs

Open http://127.0.0.1:4173 and stop with Ctrl+C. No package installation, credentials or external API key is needed. The development server listens on loopback only. The portable edition and local server have separate browser storage.

## Try the visit planner

1. Select Build my visit on the child passport banner.
2. Review the suggested order of the local birth entry, B-Form and passport guides. Skip documents already held and check the region for each guide.
3. Select Parent ID once. Open each individual guide to check its updated document status.
4. Search for Lahore under shared stops. The list shows which services share a listed location. Call the office to confirm each counter.
5. Print the visit sheet or save it as PDF. Print output includes a shortlist of offices. Use the city filter before printing.

The planner combines identical document labels. Carry separate copies as needed. It cannot tell whether different people on a family application need different IDs. Completion is self-reported. Timelines, costs and public entries may change.

## Source folders

- backend validates the service data, precomputes checklist branches, assembles the public app and enforces read-only routing.
- frontend/pages contains individual guides, Visit Planner, directories and the conditional checklist workflow.
- frontend/features contains life plans, schemes, legal resources, complaints, scam checks and suggestions.
- frontend/core.js, layout.js and router.js hold browser state, common controls, navigation and interactions. art.js provides scalable vector illustrations.
- data holds saved JSON. Service IDs are zero-based. Keep them stable. The server merges the eligibility file with guides by ID.
- scripts/portable.mjs builds the portable HTML from the same frontend and validated data.
- tests contains the Node smoke tests and HTTP handler checks.

After edits restart the server and regenerate the portable page with `node scripts/portable.mjs`. Worker cache names use the build digest. Run npm test and node scripts/review.mjs before release.

## Version 4

Select Urdu for right-to-left navigation, guides, checklists, letters and planning. Place names, postal addresses, links and identifiers retain source spelling where needed for lookup. Browser data is separate for each port and the portable file. On the same origin, older progress ticks for guides 3, 7, 14, 50, 69 and 105 are cleared on migration because their requirements changed. Review those guides again. Saving and history stay on the device.

See docs/verification-notes.md, docs/SECURITY.md and TODO.md for coverage and limitations.
