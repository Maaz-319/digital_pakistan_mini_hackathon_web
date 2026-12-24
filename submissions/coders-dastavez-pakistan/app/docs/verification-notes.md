# Verification as of 23 December 2026

## What the evidence supports

- Of 146 guides, 145 have at least one field supported. 144 have host evidence. Even a correct host does not establish the procedure. Every guide still has at least one field awaiting independent confirmation.
- Of 59 guide fees and 26 time estimates in the input, 14 fees and 11 times are retained. Separate conditional checklists retain nine fees and six timings. Missing prices do not mean free service.
- Changes include NADRA alternatives, ICT domicile, passport requirements for minors, learner permits, police certificates and HEC online attestation. Recheck exceptional cases with the issuing office.
- Of 35 schemes, 32 have audience support and eight have round-specific notes. Historical dates do not establish current intake.
- 69 of 71 contact numbers have public support. The Balochistan complaint and LESCO HQ entries were withheld. AJK 9121 uses SMS. No live calls were made.
- 196 of 213 department website buttons are enabled. 206 have some source evidence, including older publications. Disabled links require renewed confirmation.
- 703 of 963 office addresses matched a published address after normalization. 322 of 474 hospital names matched. Some unmatched listings remain available as leads. Hours, counters and service availability were not confirmed.
- 284 university names matched the HEC list. The Global Institute Lahore advisory is flagged. Name matching does not prove campus or program accreditation.

## Reproduce the queue

Run node scripts/review.mjs from the project root. The CSV lists 577 records needing follow-up by zero-based source index. It covers guide documents, steps, audience, host, supplied fees and times, unmatched office addresses, hospital names, helplines and disabled department links. It does not measure all possible gaps such as opening hours, scheme availability or individual checklist variants. The script reads saved evidence and does not refresh websites. Revisit the sources in SOURCES.md and the linked JSON before publication.

## Original review log before corrections

The following notes record the initial review. The release totals and corrections above supersede earlier recommendations.

# Verification notes, 23 December 2026

Field evidence is stored in data/evidence.json. Each record identifies its source and the specific fields matched. A source for a host confirms the domain alone. Some historical documents establish agency usage but do not guarantee current availability. A comparison to a published listing does not confirm service hours, eligibility or delivery. No calls, applications or live identity checks were made.

## Helplines

The published emergency contacts cover particular jurisdictions. Index 29 supports SMS at 9121. Use an SMS action. The Gilgit district prefixes at 8 and 15 do not apply throughout Gilgit-Baltistan. Punjab Women Protection uses 1737 at 3. Sindh Police lists 1715 at 31. Punjab Healthline uses 1033 at 41. The Faisalabad consumer FAQ lists 041-118 at 58. Price complaint entry 66 has district evidence only.

Keep 35 and 55 visibly pending. The Balochistan police complaint line appears in secondary reports but the official Quetta form does not substantiate it. The federal power ministry confirms 118 for electricity complaints but does not establish the longer Lahore headquarters UAN.

## Guide corrections and next checks

- Use the evidence URL in guides 74 and 96 to reach the provider's detailed page. Their host values now use Punjab Police and NADRA. The Islamabad traffic, Sindh farmer registration and KPPSC application subdomains were confirmed through links on the corresponding parent site.
- Guide 57 still needs an official web portal link and current fine schedule. Its source describes the police app only.
- Confirm the scope of charges. An ATL lookup is distinct from the late filing surcharge. A registration lookup is distinct from a physical inspection. Application costs are distinct from tuition, penalties and tax liabilities. Do not total these amounts as standard charges.
- Guide 7 needs additional residence and utility evidence per ICT. Guide 50 requires both sides of the CNIC, a photo, and a government doctor's certificate above age 50. The fee is per vehicle category. Guide 69 needs the passport and may require an affidavit. Guide 70 is restricted to the original complainant. Guide 105 needs its workflow checked against HEC's electronic attestation process and per-document charges.
- Scheme openings, closing dates and individual eligibility remain unconfirmed unless independently supported. A portal match does not establish active enrolment.

## Directories

Address checks compare complete address strings against public agency listings after ignoring punctuation and case. They do not confirm service-to-counter mappings. Hospital name comparisons ignore punctuation and common spelling variants of DHQ, THQ and Government. A published name does not establish current operating status or accreditation. No private case details, officer names or personal telephone fields were extracted into the evidence records.
