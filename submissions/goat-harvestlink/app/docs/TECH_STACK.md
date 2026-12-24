# Technology Stack

Versions were read from the npm registry on **23 December 2026**, and the whole set was resolved together with npm. It resolved without peer dependency conflicts or reported vulnerabilities. The deployment files were built and run with Docker on the same day. Pin these exact versions in Phase 0. Re-check only when deliberately upgrading.

## 1. Runtime

| Item | Version | Notes |
|---|---|---|
| Node.js | 24 LTS (22.12 or later also works) | `@supabase/supabase-js` 2.121 needs Node 22 or later. Vitest 5 does not support Node 23 |
| npm | Ships with Node | Keep `package-lock.json` in Git |
| Git | Current | Local history only, no GitHub repository. Releases are packed from commits |
| Docker Engine with Compose | Current from Docker's repository | On the VPS. Optional on the laptop |
| Caddy | 2.11 image | Reverse proxy and automatic HTTPS on the VPS |
| Ubuntu | 24.04 LTS | VPS |

## 2. Application dependencies

| Package | Version | Used for | Phase |
|---|---|---|---|
| next | 16.5.3 | Framework | 0 |
| react, react-dom | 19.3.1 | UI | 0 |
| typescript | **6.0.3** | Types, strict | 0 |
| tailwindcss, @tailwindcss/postcss | 4.3.5 | Styling | 0 |
| radix-ui | 1.9.1 | Accessible primitives | 1 |
| lucide-react | 1.96.0 | Icons | 1 |
| class-variance-authority, clsx, tailwind-merge | 0.7.1, 2.1.1, 3.7.3 | Variants (added by shadcn) | 1 |
| tw-animate-css | 1.5.0 | Component transitions (added by shadcn) | 1 |
| next-intl | 4.17.5 | Localization | 1 |
| sonner | 2.0.8 | Toasts | 1 |
| @supabase/supabase-js | 2.121.0 | Data and auth | 2 |
| @supabase/ssr | 0.12.7 | Cookie sessions | 2 |
| server-only | 0.0.1 | Stops server code reaching the browser | 2 |
| zod | 4.6.7 | Validation | 2 |
| cmdk | 1.1.1 | Searchable list of the farmer and town pickers | 4 |
| recharts, react-is | 3.11.3, 19.3.1 | Cost breakdown and dashboard charts | 5 |
| three | 0.188.0 | 3D | 8 |
| @react-three/fiber | 9.8.2 | React renderer for three | 8 |
| @react-three/drei | 10.7.9 | Controls, labels, lines | 8 |

## 3. Development dependencies

| Package | Version |
|---|---|
| eslint | **9.39.5** |
| eslint-config-next | 16.5.3 |
| prettier | 3.10.3 |
| vitest, vite, @vitejs/plugin-react | 5.1.2, 8.4.5, 6.4.0 |
| jsdom | 29.1.1 |
| @testing-library/react, dom, jest-dom, user-event | 16.3.3, 10.4.2, 8.0.0, 14.6.15 |
| @playwright/test | 1.66.1 |
| @axe-core/playwright | 4.14.1 |
| supabase (CLI) | 3.8.0 |
| tsx | 4.23.16 |
| @types/node, react, react-dom, three | 22.20.8, 19.3.4, 19.3.0, 0.188.0 |

## 4. Compatibility traps found during research

1. **Do not install TypeScript 7.** It is npm's `latest`, but `eslint-config-next` 16.5.3 requires TypeScript below 6.1. npm refuses to install the pair. Use 6.0.3.
2. **ESLint 10 installs with warnings.** `create-next-app` selects it, but `eslint-plugin-react` has not declared support, so npm prints peer warnings. 9.39.5 resolves cleanly.
3. **React Three Fiber 9.8 accepts React below 19.4.** Do not upgrade React past 19.3 until Fiber does.
4. **`middleware.ts` is now `proxy.ts`** with an exported `proxy` function on the Node.js runtime.
5. **`params`, `searchParams`, `cookies()` and `headers()` are asynchronous only.**
6. **`next lint` is gone** and `next build` does not lint. Run ESLint directly.
7. **shadcn/ui no longer implies Radix.** Its CLI supports several bases, and its defaults preset is Base UI. Pass `-b radix`.
8. **TanStack Table 9 renamed its core API.** `useReactTable` is now `useTable`, with features declared through `tableFeatures`. Most online examples are for version 8.
9. **Supabase CLI 3 targets local by default.** Hosted commands need `--remote`. `--linked` and `--project-ref` on data commands are gone.
10. **New Supabase projects do not expose new tables automatically.** Every table needs explicit `GRANT`s. Our migrations include them.
11. **Supabase keys have changed.** Use `sb_publishable_…` in the application and `sb_secret_…` only for the seed script. The older `anon` and `service_role` keys are being deprecated in early 2027.

## 5. Choices and alternatives

| Need | Chosen | Alternatives | Reason |
|---|---|---|---|
| Component base | shadcn/ui on Radix | Base UI, Mantine | Requested, mature, and shadcn's RTL conversion supports the `radix-nova` style |
| Localization | next-intl | react-i18next, Paraglide | Widely used, first-class App Router support, ICU messages, typed keys |
| Urdu font | Noto Nastaliq Urdu | Gulzar, Jameel Noori Nastaleeq | The Nastaliq style Pakistani readers expect, open licence, four weights. Gulzar has one weight. Jameel Noori is common on Pakistani sites, but we could not confirm its licence for redistribution |
| Hosting | VPS with Docker and Caddy | Vercel | The team's decision. Next.js supports it fully with one server. We take on updates and backups ourselves |
| Database hosting | Supabase cloud | Supabase on the VPS | Avoids running and backing up its many services |
| Database access | supabase-js with generated types | Drizzle, Prisma | Queries run as the user, so RLS always applies |
| Matching | Deterministic TypeScript | LLM or ML model | Explainable, testable, free, and works offline |
| Distance | Haversine × road factor | PostGIS, Google Distance Matrix | Town-level accuracy is enough; no key or billing |
| 3D | React Three Fiber + Drei | Deck.gl, Spline | Matches React, small custom scene |
| Charts | Recharts | visx, ECharts | shadcn/ui chart components wrap it |
| Server state | Server Components + `revalidatePath` | TanStack Query | No client cache needed |
| Client state | React state and URL parameters | Zustand, Redux | Nothing global to manage |

## 6. Evaluated and not installed

| Library | Decision |
|---|---|
| Motion | Not in the base install. CSS transitions and React's View Transitions cover version 1. Revisit in Phase 9 for one specific need (version 15.0.3 is compatible) |
| Magic UI, Aceternity UI | Not used. Their effects suit marketing pages and conflict with the restrained direction and low-end phones |
| react-hook-form, @hookform/resolvers | Planned for Phase 4, not needed. `useActionForm` already checks the Zod schema, focuses the first problem and keeps the input |
| @tanstack/react-table | Planned for Phase 4, not needed. Filters, order and pages are done by the database and kept in the address. `DataTable` only draws rows |
| date-fns | Planned for Phase 4, not needed. `lib/dates.ts` covers calendar days in Pakistan |
| PostGIS | Deferred, see ADR-05 |
| Supabase Storage | Deferred until harvest photos (P2) |

**Rule for a new dependency:** it must replace at least a day of work, be maintained, support React 19, and be recorded here.

## 7. Installation commands (for Phase 0 and 1, do not run during planning)

```bash
# In C:\Users\User\Desktop\Hackathon\harvestlink, which contains only docs/ and .git
npx create-next-app@16.5.3 . --ts --tailwind --eslint --app --src-dir \
  --import-alias "@/*" --cache-components --no-react-compiler \
  --agents-md --no-agent-feedback --use-npm
npm install --save-exact next@16.5.3 react@19.3.1 react-dom@19.3.1
npm install --save-dev --save-exact typescript@6.0.3 eslint@9.39.5 @types/node@22.20.8

# Phase 1. Choose the Nova style if asked.
npx shadcn@4.24.1 init -t next -b radix --rtl
```

The 16.5.3 generator sets up Tailwind through `@tailwindcss/turbopack`. Phase 0 replaced it with the pinned `@tailwindcss/postcss` and a `postcss.config.mjs`.

On Windows PowerShell, put each command on one line or replace `\` with a backtick. `create-next-app` accepts a folder that contains only `docs/`, `.git` and similar files. The shadcn command also installs `cn`, `next-themes` and `shadcn`. Phase 1 removed them: `src/lib/utils.ts` uses `clsx` and `tailwind-merge`, there is one theme, and the two state variants we need are in `globals.css`. After adding a component later, remove them again and import `cn` from `@/lib/utils`. Afterwards confirm `components.json` contains `"style": "radix-nova"` and `"rtl": true`.

## 8. Sources

- Next.js: [upgrading to 16](https://nextjs.org/docs/app/guides/upgrading/version-16), [16.4 release](https://nextjs.org/blog/next-16-4), [create-next-app](https://nextjs.org/docs/app/api-reference/cli/create-next-app), [Cache Components](https://nextjs.org/docs/app/guides/migrating-to-cache-components)
- Supabase: [SSR clients](https://supabase.com/docs/guides/auth/server-side/creating-a-client), [API keys](https://supabase.com/docs/guides/getting-started/api-keys), [explicit grants](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically), [CLI v3](https://supabase.com/docs/guides/local-development/cli/migrating-to-v3), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
- shadcn/ui: [CLI](https://ui.shadcn.com/docs/cli), [RTL](https://ui.shadcn.com/docs/rtl)
- next-intl: [locale routing](https://next-intl.dev/docs/routing/setup), [root params](https://next-intl.dev/blog/nextjs-root-params)
- TanStack Table: [version 9 migration](https://tanstack.com/table/latest/docs/framework/react/guide/migrating)
- Hosting: links in [DEPLOYMENT_VPS.md](DEPLOYMENT_VPS.md) section 11
- Fonts: [Noto Nastaliq Urdu](https://fonts.google.com/noto/specimen/Noto+Nastaliq+Urdu/about), [Next.js fonts](https://nextjs.org/docs/app/getting-started/fonts)
