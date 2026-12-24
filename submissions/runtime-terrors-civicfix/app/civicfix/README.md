# CivicFix-Pakistan
Citizen reporting portal with community proof-of-fix. Digital Pakistan Mini Hackathon, Team Runtime Terrors (Hafsa Khan, Rida Maheen).

## Features
- Auto-clustering of duplicate reports (same category, ward and block)
- Proof-of-fix: staff can only claim a fix; 2 citizen photo confirmations close it, 2 rejections reopen it
- Volunteer clean-up drives, upvotes, ward scorecard
- English/Urdu toggle, photos compressed on the device for slow networks

## Tech stack
HTML, CSS, JavaScript | Supabase (PostgreSQL + REST API) | Backend logic in SQL functions with Row Level Security

## Setup
1. Create a Supabase project and run `database.sql` in the SQL Editor.
2. Set a staff PIN: `update settings set admin_pin = 'your-pin' where true;`
3. Put the project URL and publishable key in `config.js`.
4. Host the folder on any static host.

## Limitations
No user accounts yet: repeat votes are blocked per browser only. "Nearby" verification relies on trust.
