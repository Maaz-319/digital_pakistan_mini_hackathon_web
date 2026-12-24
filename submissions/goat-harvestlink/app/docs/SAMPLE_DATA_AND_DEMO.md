# Sample Data and Demonstration

## 1. Honesty rules

1. Every organization, person, price, vehicle and facility below is **invented**. None represents a real business or a verified market price.
2. Sample rows have `is_sample = true`, which users cannot set. The interface shows a "Sample" tag on them. Records created in the application never carry it.
3. A banner appears for sample organizations: "Demonstration data. Prices are not live market rates."
4. Calculated figures always carry the "Estimate" tag. Distances say "estimated road distance".
5. Presenters say it aloud once: "These are sample prices."

For a rough sense of scale only: aggregator sites citing Punjab's market information service listed wheat near Rs 4,900 and maize near Rs 2,700 per 40 kg in December 2026. Our sample prices are round numbers of a similar order for those crops. Potato, onion, tomato and rice figures were not checked against a source. The team accepted these prices as its assumptions. They stay labelled as samples, and are changed only in the seed file.

## 2. Seed strategy

| Part | How | Runs where |
|---|---|---|
| Reference data (towns, crops, assumptions) | Migration `_reference_data.sql` | Every environment |
| Sample users and business data | `npm run seed` (`scripts/seed.ts`) | Development, and the demonstration project on purpose |

`scripts/seed.ts`:
1. Requires `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `DEMO_USER_PASSWORD`, and `SEED_CONFIRM` equal to the project reference, so nobody seeds the wrong project by accident.
2. Creates accounts with `auth.admin.createUser({ email, password, email_confirm: true, user_metadata })`. The normal sign-up trigger creates the organization and profile.
3. Looks up each organization, marks it approved and `is_sample`.
4. Promotes one account to administrator.
5. Upserts farmers, farms, lots, requirements, facilities and vehicles with fixed ids and dates relative to today.
6. `npm run seed -- --reset-sample` removes activity on sample records (matches, shipments, allocations) and restores quantities. It never touches rows where `is_sample` is false, and stops with a report if a non-sample row depends on a sample one.

Running it twice gives the same result. `npm run seed -- --check` only reports whether the target is right and what would be created. The records are in `scripts/sample-data.ts`.

The script marks its accounts in `app_metadata`, which users cannot change, and stops when one of the addresses belongs to an account it did not create. A harvest registered in the application, as in step 1 of the demonstration, is not a sample. Once it has an offer to a sample buyer, `--reset-sample` stops and names that offer.

## 3. Reference data

```sql
-- Coordinates are approximate town centres. Loss rates are planning assumptions.
insert into public.locations (code, name_en, name_ur, name_roman, latitude, longitude) values
  ('lahore',        'Lahore',        'لاہور',        'Lahore',        31.5497, 74.3436),
  ('sheikhupura',   'Sheikhupura',   'شیخوپورہ',     'Sheikhupura',   31.7131, 73.9783),
  ('gujranwala',    'Gujranwala',    'گوجرانوالہ',    'Gujranwala',    32.1617, 74.1883),
  ('hafizabad',     'Hafizabad',     'حافظ آباد',    'Hafizabad',     32.0709, 73.6880),
  ('nankana_sahib', 'Nankana Sahib', 'ننکانہ صاحب',  'Nankana Sahib', 31.4492, 73.7125),
  ('kasur',         'Kasur',         'قصور',         'Kasur',         31.1187, 74.4503),
  ('faisalabad',    'Faisalabad',    'فیصل آباد',    'Faisalabad',    31.4504, 73.1350),
  ('okara',         'Okara',         'اوکاڑہ',       'Okara',         30.8081, 73.4458),
  ('depalpur',      'Depalpur',      'دیپالپور',     'Depalpur',      30.6708, 73.6533),
  ('sahiwal',       'Sahiwal',       'ساہیوال',      'Sahiwal',       30.6682, 73.1114),
  ('pakpattan',     'Pakpattan',     'پاکپتن',       'Pakpattan',     30.3436, 73.3866),
  ('multan',        'Multan',        'ملتان',        'Multan',        30.1575, 71.5249);

insert into public.crops (code, name_en, name_ur, name_roman,
  transit_loss_pct_per_day, storage_loss_pct_per_day, max_days_unstored, preferred_storage) values
  ('potato', 'Potato', 'آلو',   'Aaloo',  1.50, 0.20,  7, 'cold'),
  ('onion',  'Onion',  'پیاز',  'Pyaaz',  2.00, 0.50,  7, 'ventilated'),
  ('tomato', 'Tomato', 'ٹماٹر', 'Tamatar', 8.00, 2.50, 1, 'cold'),
  ('wheat',  'Wheat',  'گندم',  'Gandum', 0.05, 0.03, 30, 'ambient'),
  ('rice',   'Rice',   'چاول',  'Chawal', 0.05, 0.03, 30, 'ambient'),
  ('maize',  'Maize',  'مکئی',  'Makai',  0.10, 0.05, 20, 'ambient');

insert into public.matching_assumptions default values;
```

## 4. Sample accounts

All use the password from `DEMO_USER_PASSWORD`. Addresses use the reserved `example.com` domain, so no real mailbox can receive mail.

| Role | Email | Person and organization |
|---|---|---|
| Admin | `admin@example.com` | Ayesha, HarvestLink |
| Agent | `agent@example.com` | Bilal, Okara Kisan Dost (Sample) |
| Agent | `agent2@example.com` | Hina, Sheikhupura Agri Point (Sample) |
| Buyer | `buyer.faisalabad@example.com` | Sana, Lyall Foods (Sample) |
| Buyer | `buyer.lahore@example.com` | Omar, Ravi Traders (Sample) |
| Buyer | `buyer.multan@example.com` | Zain, Multan Fresh (Sample) |
| Storage | `storage@example.com` | Rafiq, Okara Cold Store (Sample) |
| Transport | `transport@example.com` | Imran, Sutlej Goods (Sample) |
| New buyer, unapproved | `buyer.new@example.com` | Nadia, Sahiwal Mart (Sample) |

## 5. Business data

Quantities in maund (40 kg), prices in rupees per maund, days relative to today.

**Harvest lots**

| Id | Agent | Farmer (Sample) | Crop | Quantity | Grade | Town |
|---|---|---|---|---|---|---|
| H1 | Okara | Muhammad Aslam | Potato | 250 | B | Okara |
| H2 | Okara | Rehmat Bibi | Tomato | 60 | A | Pakpattan |
| H3 | Okara | Ghulam Rasool | Onion | 350 | B | Depalpur |
| H4 | Sheikhupura | Tariq Mehmood | Wheat | 200 | A | Sheikhupura |
| H5 | Sheikhupura | Abdul Ghafoor | Wheat | 150 | B | Nankana Sahib |
| H6 | Sheikhupura | Shabbir Hussain | Wheat | 250 | B | Faisalabad |
| H7 | Sheikhupura | Nasreen Akhtar | Rice | 225 | A | Gujranwala |
| H8 | Okara | Yousaf Ali | Maize | 300 | B | Sahiwal |

**Buyer requirements** (minimum lot 20 maund, delivered)

| Id | Buyer | Crop | Quantity | Min grade | Price | Town | Needed from | Deadline |
|---|---|---|---|---|---|---|---|---|
| R1 | Ravi Traders | Potato | 250 | B | 2,130 | Lahore | 0 | 7 |
| R2 | Multan Fresh | Potato | 250 | B | 2,200 | Multan | 0 | 7 |
| R3 | Ravi Traders | Potato | 100 | C | 2,080 | Sahiwal | 0 | 5 |
| R4 | Lyall Foods | Potato | 250 | B | 2,190 | Faisalabad | 9 | 16 |
| R5 | Ravi Traders | Potato | 200 | A | 2,350 | Lahore | 0 | 7 |
| R6 | Ravi Traders | Tomato | 60 | B | 4,200 | Lahore | 0 | 2 |
| R7 | Lyall Foods | Tomato | 60 | B | 3,950 | Sahiwal | 0 | 2 |
| R8 | Lyall Foods | Onion | 150 | B | 2,900 | Gujranwala | 0 | 6 |
| R9 | Ravi Traders | Onion | 200 | B | 2,820 | Lahore | 0 | 6 |
| R10 | Lyall Foods | Onion | 120 | C | 2,650 | Faisalabad | 0 | 6 |
| R11 | Ravi Traders | Wheat | 500 | B | 4,300 | Lahore | 0 | 25 |
| R12 | Ravi Traders | Rice | 300 | A | 9,800 | Lahore | 0 | 25 |
| R13 | Lyall Foods | Maize | 400 | C | 2,600 | Faisalabad | 0 | 15 |

**Storage** (operated by the storage account)

| Id | Facility | Type | Town | Crops | Free space | Charge per kg per day |
|---|---|---|---|---|---|---|
| S1 | Okara Cold Store | Cold | Okara | Potato, tomato | 60,000 kg | Rs 0.05 |
| S2 | Sahiwal Onion Shed | Ventilated | Sahiwal | Onion, potato | 30,000 kg | Rs 0.04 |
| S3 | Sheikhupura Godown | Ambient | Sheikhupura | Wheat, rice, maize | 200,000 kg | Rs 0.02 |

**Vehicles** (operated by the transport account)

| Id | Type | Capacity | Base | Rate per km | Base charge |
|---|---|---|---|---|---|
| V1 | Medium truck | 10,000 kg | Okara | 190 | 4,000 |
| V2 | Mini truck | 3,500 kg | Okara | 110 | 2,000 |
| V3 | Pickup | 1,500 kg | Sheikhupura | 75 | 1,000 |
| V4 | Large truck | 20,000 kg | Lahore | 290 | 7,000 |

## 6. Expected results

Calculated with the prototype. Automated tests must reproduce them.

| Lot | Ranking (estimated net return) | What it shows |
|---|---|---|
| H1 potato | R4 482,155.55 · R1 476,939.93 · R2 473,439.03 · R3 186,854.69 | Highest price is third; storage opens the best option |
| H2 tomato | R7 212,180.38 · R6 206,340.91 | Lower price nearby beats a higher price far away for a perishable crop |
| H3 onion | R9 502,631.48 · R8 364,347.86 · R10 270,674.53. Split: R9 + R8 = 866,979.34 | One harvest across two buyers |
| H4 + H5 + H6 wheat | R11 with each: 796,010.64 · 586,620.44 · 988,993.61 | Three farmers can fill one 500-maund buyer |
| H7 rice | R12 2,083,519.14 | High-value crop |
| H8 maize | R13 670,152.59 with two trips of V1 | Load larger than the cheapest vehicle |

If the sample data changes, regenerate this table and section 10 of BUSINESS_LOGIC_AND_MATCHING together.

## 7. Demonstration journey (about 5 minutes)

Two browser profiles are ready: **A** the agent on a phone-sized window, **B** for the other roles. Matches are not pre-created.

| # | Who | Action | Say | Feature |
|---|---|---|---|---|
| 1 | Agent | Register "Muhammad Aslam (Sample)", 250 maund grade B potato at Okara, live. **Withdraw seeded lot H1 beforehand** | "Aslam has no smartphone. Bilal does this for him in under a minute." | 1 |
| 2 | – | Show buyer requirement R4 | "Buyers publish what they need." | 2 |
| 3 | Agent | Open matches | "Multan pays the most, 2,200. It is third. Transport takes 52,849." | 3 |
| 4 | Agent | Open "See calculation" for Faisalabad | "Nothing is hidden. Every rupee is an estimate, and labelled." | 3 |
| 5 | Agent | Switch to Urdu, open the farmer view | "This is what Aslam sees, or what Bilal reads to him." | 3 |
| 6 | Agent | Propose to both Faisalabad and Lahore. On Faisalabad, record "Farmer accepts, in person" | "The database will not confirm a sale without this." | 3 |
| 7 | Buyer | Accept as Lyall Foods | "Both sides agreed. 250 maund is now reserved." | 2, 3 |
| 8 | Agent | Open the Lahore proposal and record "Farmer accepts" there too | "Refused. The same potatoes cannot be sold twice." | 3 |
| 9 | Agent, Storage | Request nine days at Okara Cold Store, approve it, watch capacity drop | "Space can never be overbooked." | 4 |
| 10 | Agent, Transport | Create the farm-to-storage shipment, assign V1, start the trip | "The 3.5-tonne truck is refused: too small." | 5 |
| 11 | Agent | Open the network, select the moving route | "Farm, storage, buyer, truck, in one picture." | 6 |
| 12 | – | Close on estimated against confirmed net return, using a sale completed before the session | "Next season, Aslam compares facts." | all |

**Prepare before presenting:** reset the sample data, complete one tomato sale (H2 with R7) end to end so step 12 has confirmed figures, sign in to all roles, open the site once to wake the database, and record a backup video.

**If something fails:** no internet, play the video. Slow 3D, use the network list view. A role cannot sign in, use the other browser profile and narrate.

## 8. Extra scenarios for questions

- *"What about partial quantities?"* Open onion H3 and the suggested split.
- *"What if a truck breaks down?"* Decline the load as the transporter, then assign another.
- *"What if the farmer refuses?"* Record "Farmer declines". The harvest stays available.
- *"Who checks the users?"* Approve Nadia's pending organization live.
