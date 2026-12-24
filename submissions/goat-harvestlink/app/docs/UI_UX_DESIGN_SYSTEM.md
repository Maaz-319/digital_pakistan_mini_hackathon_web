# UI and UX Design System

## 1. Direction

HarvestLink should feel like a well-kept ledger: calm, legible, exact. Deep forest green carries the brand, warm paper-like neutrals carry the content, and ochre marks what needs attention. Personality comes from typography, clear figures and careful Urdu, not from decoration.

**Avoid:** gradients, neon, glass effects, cartoon farmers, oversized headings, pill-shaped everything, grids of statistic cards that lead nowhere, and animation without a purpose.

**Test for every element:** what does the user learn or do with this? If the answer is nothing, remove it.

## 2. Colour tokens

Defined once as CSS variables in `globals.css` and mapped to shadcn/ui names. Components never use raw hex values. Contrast ratios below were calculated, not estimated.

| Token | Value | Use | Contrast |
|---|---|---|---|
| `--background` | `#F7F9F6` | Page | |
| `--card` | `#FFFFFF` | Raised surfaces | |
| `--muted` | `#F0F4EE` | Table headers, wells | |
| `--foreground` | `#16211B` | Text | 15.6:1 on page |
| `--muted-foreground` | `#55615A` | Secondary text | 6.1:1 on page |
| `--primary` | `#14573A` | Main actions, links | 8.6:1 with white |
| `--secondary-action` | `#2F8F4E` | Icons, focus ring. Not for small text | 4.1:1 with white |
| `--accent-ochre` | `#B7791F` | Storage in the cost bar. Not for small text | 3.4:1 on page |
| `--destructive` | `#A8321F` | Destructive actions | 6.7:1 with white |
| `--border` | `#E1E7DF` | Dividers (decorative) | |
| `--input` | `#828E86` | Input outlines | 3.4:1 on white |
| `--sidebar` | `#0C2F22` | Navigation background | |
| `--sidebar-foreground` | `#E6F0E9` | Navigation text | 12.5:1 |
| `--sidebar-muted` | `#A3C2B1` | Navigation group names | 7.5:1 |
| `--sidebar-accent` | `#7DDC92` | Accent on dark green | 8.7:1 |

### Status colours

Always text plus icon plus colour.

| Meaning | Text | Tint | Contrast | Used for |
|---|---|---|---|---|
| Waiting | `#7A4B00` | `#FCF1D9` | 6.6:1 | Pending, proposed, requested |
| Active | `#1B4F72` | `#E3EFF7` | 7.5:1 | Assigned, in transit, open |
| Good | `#14573A` | `#E2F3E6` | 7.4:1 | Confirmed, delivered, approved, available |
| Problem | `#8E2A1A` | `#FBE8E3` | 7.1:1 | Declined, cancelled, suspended |
| Quiet | `#48534C` | `#EBEFE9` | 6.9:1 | Draft, paused, released, withdrawn |

Version 1 has a light theme only. Agents work outdoors, where light themes read better, and a second theme doubles visual testing.

## 3. Typography

| Script | Font | Where |
|---|---|---|
| Latin | IBM Plex Sans (400, 500, 600) | All English and Roman Urdu |
| Urdu | **Noto Nastaliq Urdu** (400, 500, 600) | **Everything** in Urdu: navigation, buttons, forms, tables, badges, headings, farmer view |

Nastaliq is the style Pakistani readers know from newspapers, books and signs. Naskh-style fonts such as Noto Sans Arabic are not what people expect for Urdu here, so they are not used, not even in tables. Both fonts load with `next/font/google`, served from our own site. The Urdu font is about 240 KB, so set `preload: false` and apply it only in the Urdu layout.

| Style | Latin size / line height | Urdu size / line height | Weight | Use |
|---|---|---|---|---|
| Page title | 26 / 34 | 28 / 64 | 600 | One per page |
| Section | 18 / 28 | 22 / 50 | 600 | |
| Body | 16 / 24 | 18 / 42 | 400 | Default, also inputs (prevents zoom on phones) |
| Table and secondary | 14 / 20 | 16 / 38 | 400 | |
| Caption | 13 / 18 | 15 / 34 | 400 | Minimum size |
| Key figure | 28 / 36 | 28 / 64, because روپے stands beside the digits | 600 | Net return only |

**Rules for Nastaliq.** Its words slope downwards and long strokes reach outside the letter box, so:
1. Keep the line heights above. Never set `line-height` below 2.2 for Urdu words.
2. Use minimum heights (`min-h-11`), never fixed heights, for buttons, inputs, badges and rows. No `overflow-hidden` on a single Urdu line, and no `truncate`: let it wrap.
3. Give table cells and badges at least 12 px of space on both sides.
4. No letter spacing, italics, uppercase or justified text.
5. `Money`, `Quantity` and other digits use IBM Plex Sans with `tabular-nums`, so columns line up.
6. Set the Urdu sizes once as tokens under `[lang="ur"]`, not in individual components. Do not use `:lang(ur)`, because it also matches Roman Urdu (`ur-Latn`).
7. Check every new component in Urdu at 360 px.

These sizes were judged from a test rendering of our own words in Chrome. Confirm them on an Android phone in Phase 1.

## 4. Spacing, radius, elevation

- **Spacing:** 4 px base. Use 4, 8, 12, 16, 24, 32, 48. Card padding 16 on phones, 24 on desktop. Gap between form fields 20.
- **Radius:** 6 px controls, 8 px cards and dialogs, full only for avatars and count dots.
- **Elevation:** level 0 border only (default for cards), level 1 `0 1px 2px rgb(29 38 32 / 0.06)` for sticky bars, level 2 `0 8px 24px rgb(29 38 32 / 0.12)` for menus and dialogs. Nothing else casts a shadow.
- **Content width:** 1200 px maximum, 640 px for forms, 720 px for the farmer view.

## 5. Icons

Lucide, 20 px, 1.75 stroke, always with a text label except for universally understood controls (close, menu), which need an `aria-label`. Direction-carrying icons (arrows, chevrons, back) flip in RTL with `rtl:rotate-180`. Trucks, clocks and check marks do not flip.

| Concept | Icon | Concept | Icon |
|---|---|---|---|
| Harvest | Wheat | Storage | Warehouse |
| Farmer | User | Shipment | Truck |
| Requirement | ClipboardList | Network | Waypoints |
| Match | Handshake | Estimate | Calculator |

## 6. Components

| Component | Rules |
|---|---|
| **Button** | `default` one per view, `secondary`, `outline`, `ghost`, `destructive`. Height 44 on phones, 40 on desktop. Verb labels: "Register harvest", never "Submit". Pending state keeps its width, shows a spinner and disables |
| **Inputs** | Label above, hint below, error replaces the hint with an icon. Required is the default, so mark optional fields "(optional)". `inputmode="decimal"` for quantities and prices |
| **Quantity input** | Number plus unit selector, live conversion below: "250 maund = 10,000 kg" |
| **Farmer and town pickers** | Searchable Command list, matching English, Urdu and Roman names |
| **Table** | Header on `--muted`, numbers aligned to the end, row click opens the record, actions in a menu. Below 768 px each row becomes a card with the same data |
| **Dialog** | Only for confirmation or a short task. Full-height sheet on phones. Longer tasks get a page |
| **Confirmation** | States the consequence: "Cancel this sale? 250 maund returns to available." Confirm button repeats the verb |
| **StatusBadge** | One component, fed by status enum, returns icon, translated label and colour |
| **Toast** | Success and background failures. Never for field errors. 5 seconds, or until dismissed for errors |
| **Skeleton** | Matches the final layout. Appears after 150 ms to avoid flicker |
| **EmptyState** | Says what would be here and offers the first action |
| **Money** | `Rs 476,940`, with "per maund" when it is a rate. Estimates are rounded to the rupee |
| **EstimateLabel** | A small "Estimate" tag with a dotted underline on the figure. Confirmed figures have a check and "Confirmed" |
| **SampleTag** | "Sample" tag on every record with `is_sample = true` |

## 7. Signature screens

### 7.1 Match list (agent)

The most important screen. One harvest summary at the top, then ranked rows.

```text
Potato · Grade B · 250 maund · Okara              Farmer: M. Aslam (Sample)
------------------------------------------------------------------------------
1  Faisalabad processor        Net to farmer            Rs 482,156  Estimate
   Rs 2,190 / maund            Rs 1,929 / maund
   [revenue ███████████████████ | transport ▌| storage ▏| other ▌]
   ✓ Best estimated return   ✓ Exact grade   ! Needs 9 days of cold storage
   [Show to farmer]  [Propose to buyer]  [See calculation]
------------------------------------------------------------------------------
3  Multan trader               Net to farmer            Rs 473,439  Estimate
   Rs 2,200 / maund  Highest price
   ! Highest price, but 257 km of transport costs Rs 52,849
```

- Net return is the largest figure in the row. Offered price is secondary.
- A single stacked bar shows where the money goes. The table under "See calculation" has the same numbers.
- Reasons are short sentences with an icon: ✓ helps, ! caution.
- Options below the farmer's minimum price show a caution instead of disappearing.

### 7.2 Farmer view (`/matches/[id]/farmer` and "Show to farmer")

Designed to be turned toward the farmer or read aloud. No navigation, large type, the farmer's preferred language, at most three options. Each option states buyer town, **amount you would receive**, amount per maund, when the money is expected to follow delivery, and one sentence about risk. Two equal-sized buttons: "Farmer accepts" and "Farmer declines". They are never styled to push acceptance. The agent then records how the farmer was asked.

### 7.3 Dashboards

Not a wall of statistics. Each role sees, in order: one main action, at most four figures that open the records behind them, **things waiting for you** (with direct actions), **work in progress**, then the latest records and recent activity. A figure without records behind it is not shown.

| Role | Waiting for you | Figures |
|---|---|---|
| Agent | Offers needing a farmer decision, shipments without a vehicle | Available quantity, open requirements, free storage, available vehicles; best buyer for the latest harvests; estimated against confirmed net |
| Buyer | Proposals to answer, expiring requirements | Available harvests, required, confirmed, delivered |
| Storage | Requests to approve | Free space, total space, storage places; capacity used by facility |
| Transport | Loads assigned, loads in transit | Vehicles available today, all vehicles, loads delivered |
| Admin | Organizations to approve | Organizations by role, active lots and requirements |

## 8. Layout and responsive behaviour

| Breakpoint | Width | Layout |
|---|---|---|
| Base | 360 to 767 | Top bar, bottom navigation with up to 4 items plus "More", single column, sticky primary action |
| `md` | 768 to 1023 | Collapsible side navigation, tables appear |
| `lg` | 1024 and up | Fixed side navigation on the inline-start edge, detail pages in two columns |

Touch targets are at least 44 × 44 px. Forms have three short sections at most, visible on one page: for harvest these are *Farmer and farm*, *Crop*, *Price and notes*.

## 9. Interaction standards

| Situation | Behaviour |
|---|---|
| Page navigation | Shell appears at once, content streams into skeletons, no full reload |
| Submit | Disable the button, keep the form visible, then toast and navigate |
| Failure | Keep all input. Say what happened and what to do next |
| Stale terms (`MATCH_CHANGED`) | Explain that the buyer changed the offer, reload the new terms, require a new decision |
| Destructive action | Confirmation dialog, focus starts on the safe option |
| Unsaved form | Browser warning when leaving |
| Offline | Banner: "No connection. Your form is safe on this page." |

**Motion:** 150 ms for controls, 200 ms for dialogs and sheets, `ease-out`. The only continuous motion in the product is the marker on an in-transit route. `prefers-reduced-motion` removes all of it.

## 10. Accessibility baseline

Visible 2 px focus ring with offset, logical heading order, landmarks, skip link, labels tied to inputs, errors announced through `aria-live`, dialogs that trap and return focus (Radix provides this). Full requirements: [LOCALIZATION_AND_ACCESSIBILITY.md](LOCALIZATION_AND_ACCESSIBILITY.md).

## 11. RTL rules

Use logical utilities only: `ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `text-end`, `border-s`, `rounded-s`. Physical left and right classes are not allowed outside the 3D scene. shadcn converts most generated components when `rtl` is true. Calendar, Pagination and Sidebar need the manual steps in their documentation. Known issue: logical slide animations misbehave in `tw-animate-css`, so pass `dir` to portalled content such as popovers, tooltips and menus.

## 12. Review checklist

- [ ] One primary action
- [ ] Purpose clear without reading help text
- [ ] Loading, empty, error and success states exist
- [ ] Works at 360 px and in Urdu
- [ ] Estimates and sample records labelled
- [ ] Keyboard path complete
