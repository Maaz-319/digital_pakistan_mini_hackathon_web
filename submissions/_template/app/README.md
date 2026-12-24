# FixMyArea · Lahore pilot

Report. Repair. Verify.

## Start on Windows

Install the .NET 10 SDK and Windows Desktop runtime, plus SQL Server or a working SQL Server LocalDB instance. The image processor uses Windows WPF codecs. Use an empty, dedicated SQL Server database. Set `ConnectionStrings.DefaultConnection` in `appsettings.json` or override it through `ConnectionStrings__DefaultConnection`. The LocalDB connection is for local development only. Keep passwords out of source control.

Run the following in PowerShell from the solution directory.

```powershell
dotnet restore FixMyArea.slnx
dotnet dev-certs https --trust
.\Start-Pilot.ps1
```

Enter an unused administrator email and a strong password at the first prompt. The launcher passes these to the startup process without saving them in the repository. Subsequent runs can use `dotnet run --project FixMyArea.csproj --launch-profile https`. Open https://localhost:7123. Visual Studio users can set the environment variables `Bootstrap__Email` and `Bootstrap__Password` for the first run instead. Remove them after the account is provisioned. With no bootstrap credentials, schema setup still runs and public registrations are citizens only. No default admin password exists.

EF Core applies all migrations at startup. The SQL user needs schema modification rights during migration. The first launch seeds roles, ten Lahore area options, 16 categories, 12 simulated departments, one head account per government department, and routing rules. Do not use the LocalDB certificate setting for production. The web process needs persistent, private write access to `App_Data/Evidence` and persistent ASP.NET data protection keys. Back up the database and evidence together.

## Accounts and sign-in rules

- Public registration (`/Account/Register`) creates **Citizen** accounts only.
- Citizens can submit requests to become an **NGO** representative from `/Organization/Apply`. Government department accounts are pre-assigned and cannot be requested or approved through applications.
- On the standard sign-in page (`/Account/Login`), users select **Citizen** or one of the active organizations (government departments or NGOs). Credentials must match the selected role or organization.
- Administrators sign in on the dedicated route `/Account/AdminLogin` (not listed in the public sign-in dropdown).

### Default government department head accounts

Sign in through /Account/AdminLogin and open **Organizations** on the admin dashboard. Expand **Add government organization**, enter the name, unique code, service area, head name, sign-in email and a unique password twice. Leave Active checked for immediate access. The department appears in the sign-in selector and in eligible assignment lists. Assign reports during moderation or set up **Routing rules** for automatic assignment. Use the regular sign-in screen, select the department and enter the head email and password to open the work queue.

For an existing department, expand its row and use **Set password**. This replaces the previous password and invalidates old sessions. Share credentials privately. The admin page never displays saved passwords. NGO applications continue through the representative workflow.

### Optional command-line setup

Each pilot department has a preassigned head. New head accounts have no enabled password until provisioned. Use one unique password per account. To set up D03, run the first command in the solution directory. For an existing head created with the previous shared default, use the second command instead. It changes that head’s password and invalidates prior sign-ins. Repeat individually for each affected head from D01 through D12. These commands use the database configured in appsettings.json or the connection string environment override. Verify the database before rotating credentials.

```powershell
.\Set-DepartmentPassword.ps1 -Code D03
.\Set-DepartmentPassword.ps1 -Code D03 -Rotate
```

| Code | Department | Default email |
| --- | --- | --- |
| D01 | Solid Waste Management (pilot) | `d01@fixmyarea.local` |
| D02 | Roads and Infrastructure (pilot) | `d02@fixmyarea.local` |
| D03 | Water and Sanitation (pilot) | `d03@fixmyarea.local` |
| D04 | Municipal Street Lighting (pilot) | `d04@fixmyarea.local` |
| D05 | Electricity Distribution (pilot) | `d05@fixmyarea.local` |
| D06 | Municipal Enforcement (pilot) | `d06@fixmyarea.local` |
| D07 | Traffic Engineering (pilot) | `d07@fixmyarea.local` |
| D08 | Parks and Horticulture (pilot) | `d08@fixmyarea.local` |
| D09 | Environmental Protection (pilot) | `d09@fixmyarea.local` |
| D10 | Municipal Animal Control (pilot) | `d10@fixmyarea.local` |
| D11 | Disaster and Flood Management (pilot) | `d11@fixmyarea.local` |
| D12 | General Municipal Services (pilot) | `d12@fixmyarea.local` |

## Demonstrate the workflow

1. Provision D03 as described above. Register separate citizens and an NGO applicant. Apply from the applicant profile and approve it in the admin portal. The applicant then signs in under the approved organization.
2. As a citizen report an open manhole in Johar Town. Pick the location manually, attach a JPEG or PNG and save. Check the private tracking ID. Approve as administrator. Verify routing to D03 and the two-hour critical response target.
3. Three other citizens confirm existence. Support affects priority. Follow subscribes to updates. The officer can start without waiting for votes.
4. Acknowledge, start work and post progress. Submit repair evidence within 100 metres or use the existing completion form. Three independent citizens must verify the current attempt. A dispute returns the issue to work. After verified closure the reporter can rate the repair.
5. Test a dispute and reopening, another repair attempt, an extension, reassignment and a duplicate or recurring report. Prior confirmations must not close a later repair. Deadlines are illustrative and configurable by severity under `Deadlines`. The worker checks once a minute while the site runs.
6. Try an eligible park cleanup with the NGO. Claim the issue, create an event, approve it in admin, join and leave with citizen accounts, then complete the event. Event completion does not close a complaint.
7. Check analytics, print to PDF, notification privacy, area filters, list mode and local drafts. Drafts are stored in the current browser profile. Maps require Leaflet and OpenStreetMap access. Manual coordinate entry remains available.

## Verification and limits

Run `dotnet test FixMyArea.slnx -m:1`. The in-process MVC tests exercise the real controllers and Razor views using intercepted SQL responses. They do not start SQL Server, prove transaction isolation or verify deployment. Before putting real records on this installation, rehearse the steps above against a clean database, test competing registrations and claims, check backups, review authorization and run a dependency audit with network access. The demonstration is not an emergency service.

The Figma boards are responsive wireframes. The application has a separate illustrated homepage. Urdu support covers navigation and selected labels, with English still used in many forms, messages and reports. Organizations have one enforced area or citywide coverage. Additional requested areas are preserved for review. Browser checks used rendered homepage and login fixtures, without a live SQL connection. No public deployment has been performed.

### Live database checks

Run `.\Test-Sql.ps1` in PowerShell with a working SQL Server, sqlcmd and database creation rights. The launcher checks the configured LocalDB instance, MSSQLLocalDB and local SQL Express. It can also use an explicit FMA_TEST_SQL connection string from your process environment. Use a dedicated test server. The two workflow tests open the real web application on a temporary loopback port, create randomly named FmaTest_ databases, and remove only those test databases on completion. No application database is used for these tests. Results are in Tests/TestResults/pilot.trx. Treat the test report as private and keep it out of deployment packages.
