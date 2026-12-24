# HarvestLink

Agricultural Supply Chain Intelligence & Coordination Platform, by Team GOAT.

Everything about the project is in [docs/README.md](docs/README.md). Progress is in
[docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md).

| Command            | Does                                      |
| ------------------ | ----------------------------------------- |
| `npm ci`           | Installs the exact packages               |
| `npm run dev`      | Starts the site at http://localhost:3000  |
| `npm run verify`   | Lint, types, unit tests, production build |
| `npm run test:e2e` | Browser tests                             |

The browser tests need Chromium once: `npx playwright install chromium --only-shell`.
