# Step 10.2 verification

## Release checks

- All 52 backend tests passed on a disposable PostgreSQL 17 database. Coverage includes presentation setup on fresh and previously populated role accounts, duplicate prevention, approval, revocation, switching, self-rating restrictions, cross-campus isolation and student enrolment review.
- TypeScript checking, all 11 frontend tests and the production Next.js export passed.
- Chromium opened all ten sample identities with email prefill and exercised the student request, teacher acceptance, two-way messaging and chat closure. Automated tests also checked that messaging before acceptance, cross-campus requests and unrelated readers were denied. The offline guide opened all ten cards at 375 pixels.
- A Step 10.1 presentation database upgraded without altering the original eight password hashes or the campus records. Repeating setup did not duplicate data.
- Earlier release checks follow. An upgrade test initialized the previous release with seven accounts, an existing post and chat. Two schema initializations preserved the account count, post and chat.
- Chromium signed in with all eight role accounts. The presentation check visits each role’s main navigation views at 390 and 1360 pixels, checks for horizontal overflow, verifies the shared credits footer is absent and opens the attribution link in My account. On a mobile viewport a student requested café access, an administrator approved it in a separate browser context, and the student switched to café management and back. The four-account repair walkthrough covered reopening, verification, case history, CSV export and a separate moderation appeal.
- A local TLS SMTP server exercised sender authentication and delivery of a verification code. Mobile browser registration confirmed pending student status. All 286 campuses were available without preapproved domains. Gmail delivery and university authorization were not tested.
- Eleven upgrade scenarios exercised PowerShell logic with simulated Docker operations. The sender wizard and Compose files were checked with temporary settings. Native Windows batch execution, Docker Desktop and the user's actual database were not tested here.

## Repeat local tests

For native testing use Node 24, Python 3.12 and a disposable PostgreSQL database. From the project folder in PowerShell, with a virtual environment selected, run the following. Supply a separate, disposable database connection string when prompted. The integration tests create and drop temporary schemas. They use TCP port 1025 for an isolated local mail catcher.

```powershell
npm.cmd ci
npm.cmd run check
npm.cmd test
npm.cmd run build
python -m pip install -r requirements-test.txt
$env:TEST_DATABASE_URL = Read-Host "Disposable PostgreSQL test URL"
python -m unittest api.test_app api.test_demo
Remove-Item Env:TEST_DATABASE_URL
```

Build before running API tests so the photo checks can load the exported files. See the [judge walkthrough](../../README.md) for the four-account demo.

## Scope

This is a local hackathon demo. Check-in choices stay in component memory and clear when leaving that tab. A submitted mentoring goal is shared with the other participant. Avoid sensitive information. HumRaah offers peer support and links to professional resources. There is no live crisis monitoring, medical assessment, payment processing or external credential verification. Merit simulations do not predict an official admission decision. Production rollout requires a separate security, privacy and operational review.
