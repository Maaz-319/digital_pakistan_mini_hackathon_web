# Coding Standards

## 1. Structure

Follow the tree in SYSTEM_ARCHITECTURE section 4. A feature folder looks like this:

```text
features/harvests/
├── queries.ts        server-only reads
├── actions.ts        "use server" writes
├── schema.ts         Zod schemas and inferred types
├── components/       UI for this feature
└── harvests.test.ts  or tests beside each file
```

- Create a file when there is something to put in it. No empty layers.
- Share code after the second real use, not in anticipation.
- Import with `@/`. No barrel `index.ts` files, because they slow builds and blur server and client boundaries.

## 2. Naming

| Thing | Style | Example |
|---|---|---|
| Component files and components | PascalCase | `MatchCard.tsx` |
| Other files | kebab-case | `check-messages.ts` |
| Functions, variables | camelCase, functions start with a verb | `rankMatches` |
| Types | PascalCase, no `I` prefix | `RankedOption` |
| Constants | camelCase, or UPPER_SNAKE for codes | `MAX_NODES` |
| Database | snake_case, plural tables | `harvest_lots` |
| Quantities, money, distance | Unit in the name | `quantityKg`, `pricePerKg`, `distanceKm` |
| Message keys | `feature.screen.element` | `harvests.list.empty` |
| Migrations | Verb phrase | `add_lot_photos` |

`shadcn/ui` files keep their generated names.

## 3. TypeScript

- `strict` and `noUncheckedIndexedAccess`.
- No `any`. Use `unknown` and narrow. No `as` except in tests or directly after a runtime check. No `@ts-ignore`.
- Derive types from Zod schemas and generated database types. Do not redefine them by hand.
- Use discriminated unions for results and states, with exhaustive `switch`.
- Explicit return types on exported functions.

## 4. React and Next.js

- Server Components by default. Add `"use client"` at the smallest component that needs interaction.
- Read data in async components inside `<Suspense>` with a matching skeleton. Pages themselves stay thin.
- No data fetching in `useEffect`. No state that can be calculated during render.
- Await `params` and `searchParams` inside the suspended child. Use the generated `PageProps` types.
- Filters, tabs and pages live in the URL.
- `'use cache'` only for reference data.
- Links and redirects come from `@/i18n/navigation`.
- Before using a Next.js API, read the version-matched guide in `node_modules/next/dist/docs/`.

## 5. Components

- Check `components/ui`, then `components/shared`, then add from shadcn, then write your own.
- Generated components may be adjusted for tokens and RTL. Do not fork behaviour.
- Pass data through props. A shared component never fetches.
- Money, quantities, dates and statuses always use the shared components.
- Style with tokens and logical utilities. No raw colours, no physical left or right, no inline styles except in the 3D scene.

## 6. Errors

- Expected failure: return `{ ok: false, code }`. Unexpected: let it throw, log once on the server, show the reference id.
- Never swallow an error. Never show a database message to a user.
- Every new code needs a translation in three languages and a row in API_AND_SERVER_ACTIONS.

## 7. Database access

- Only `queries.ts`, `actions.ts`, `scripts/` and tests talk to Supabase.
- Always as the signed-in user. The secret key appears only in `scripts/seed.ts` and test setup.
- Select named columns. Check `error` every time.
- State, quantity and capacity changes go through functions, never through `update`.
- Schema changes only as migrations. Regenerate types in the same commit.

## 8. Validation

- One schema per form, used by the form and the action.
- Parse at every boundary: action input, URL parameters, environment, engine input.
- Convert units at the boundary. Everything inside is kilograms and rupees per kilogram.
- Messages are keys, not sentences.

## 9. Security

- `requireRole` is the first line of every action.
- `import "server-only"` in server modules.
- No secrets, names, phones or prices in logs.
- No raw HTML from data. Redirects only to checked local paths.
- Security-relevant changes need a test that fails without them.

## 10. Tests

- Name the behaviour: `refuses a second sale of the same produce`.
- Arrange, act, assert. One reason to fail.
- Query by role and label. Avoid snapshots of large trees.
- Fixed clock and fixed data. No sleeping; wait for conditions.
- Do not skip, weaken or delete a failing test to get a green run.

## 11. Comments

Explain why, not what. Complex formulas link to the section of BUSINESS_LOGIC_AND_MATCHING they implement. `TODO` needs an entry in PROJECT_STATUS.

## 12. Git and review

- Git is local to the laptop. There is no remote, so nothing is pushed.
- Small commits, one concern each: `feat(harvests): add unit conversion`. Commit when `npm run verify` passes.
- For a risky change use a branch such as `phase-4/harvest-form` and merge it when it works. `main` is always releasable.
- Review the full diff (`git diff`) before committing anything that touches RLS, functions or money, preferably in a fresh Claude Code session.

## 13. Quality gate

`npm run verify` passes with zero ESLint warnings, no unused code, no `console.log`, and updated documentation.
