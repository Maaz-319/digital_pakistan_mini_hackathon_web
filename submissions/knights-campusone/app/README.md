# CampusOne · Step 10.2

This full release includes Steps 1 through 10.1. Existing Windows users should start with **Upgrade** below. The local portal stays on port 8000. The optional installation for real email starts with an empty database on port 8010.

## Present the project

For a local presentation, first upgrade your working folder or start a fresh Mailpit installation using the instructions below. Then run **PRESENTATION_WINDOWS.bat** and press Y. On Linux or macOS use `docker compose exec app python -m api.presentation`. You do not have to run TEST_ROLES_WINDOWS.bat first.

The setup adds fictional data once to the shared local PUCIT campus. Other local accounts at PUCIT may see the records and notifications. The setup creates eight role accounts and two additional listener accounts as needed. If Step 10.1 already has sample records, rerun the updated presentation launcher once. It adds the listener examples without recreating the original records. Existing role accounts retain their current passwords. Newly generated passwords are printed once in the terminal. Store them privately and close the window before presenting. Use [Forgot password](http://127.0.0.1:8000) and [Mailpit](http://127.0.0.1:8025) for lost passwords. The email installation on port 8010 does not support sample accounts.

### Open panels and copy example values

After setup run **OPEN_ROLE_WINDOWS.bat**. It opens one isolated local Edge or Chrome profile per account and preselects the sample email. Passwords are never placed in URLs. These browser profiles persist under `%LOCALAPPDATA%\CampusOne\Presentation`. Sign out in each window after presenting. If neither browser is available, use separate browser profiles at http://127.0.0.1:8000. Open [the offline sample cards](docs/CampusOne_Demo.html) in a browser for field values to copy. Earlier installations may show different display names. Use the email to identify each account.

### HumRaah walkthrough

1. Choose **1** for Student and **T** for the sample teacher. Open HumRaah as the student, then **Talk to someone → Teacher → Request a chat**. The personal support check-in also leads here. The choice itself stays on the device.
2. As Teacher open **HumRaah → Accept request**. Return to Student, refresh if needed and select **Open chat**. Send the example from the cards. Reply from Teacher. Repeat using **9** for Peer, **7** for Senior or **8** for Alumni. These examples are fictional. They do not contact any real person.
3. With ordinary campus accounts, students, seniors and alumni can volunteer under **Talk to someone → Volunteer to listen**. Teachers start with an applicant account at their own campus, open HumRaah and apply as a Teacher. A campus administrator must independently verify identity, current appointment and suitability in **Administration → Approvals → Listener approvals** before approving. Teacher access is limited to the listener feature. Teacher and peer are listener categories within the existing role system.
4. A request carries the sender's displayed name, without their check-in choice, email or a personal note. The chat opens after the listener accepts. The newest 100 messages are shown. Only the two participants can read them via the application. The server stores the text in PostgreSQL. It is not end-to-end encrypted. Closing or blocking deletes the conversation from the active database for both parties. Backups may retain older records. Blocking prevents future HumRaah contact between the pair. Pausing a listener clears that listener’s conversations. A primary role change or account deactivation clears affected support access and chats.
5. Replies can be delayed. Keep sensitive details out of this demonstration. Professional support remains separate under Support. The app does not monitor emergencies.

**Rehearsal plan**

1. Open [CampusOne](http://127.0.0.1:8000) in separate browser profiles for the student, campus administrator and facilities staff. Two tabs in one profile share a login. Account addresses are in the role table below.
2. As the student, show the four stages in **Report & Resolve**. The lecture hall projector is newly reported. The leaking tap is in progress. The Lab 3 monitor awaits verification. The library chair is already resolved.
3. As the administrator, assign the projector case to the facilities account. As facilities staff, start work and submit a repair note for verification. Return to the student view, refresh and confirm the fix or reopen the case. Download the case history.
4. Show **Administration → Overview** and export the repair summary. Use a new report for later rehearsals. Rerunning setup preserves the state of existing cases.
5. For the other roles, edit an item at Courtyard Kitchen as the café manager. Open the Laptop care workshop under Events as the organizer. In Ask a Senior show the applicant's programming question and the graduate's reply. In HumRaah show the senior's mentoring availability. The event and mentoring slot are scheduled seven and four days after setup respectively.

**Interface**. The shared footer is removed. For photo licences open **Account → About CampusOne → Photo credits**. Internal actions use buttons. External destinations retain normal browser link behaviour.

## First run for judges

For the separate four-account judge exercise on an empty database, run the judge setup before creating presentation accounts. Follow the [Report & Resolve walkthrough](../README.md) for a fresh installation. The optional `docker compose exec app python -m api.demo` command creates four local demo accounts with different random passwords. It never runs at startup. Use it before creating other accounts. If a demo password is lost, use the login page’s reset flow and check [Mailpit](http://127.0.0.1:8025). Keep the credentials private.

## Upgrade from Steps 8 + 9, Step 10 or Step 10.1 on Windows

1. Keep the working portal, database and Mailpit running. Stop entering data until the upgrade finishes. Extract this release to a separate folder.
2. If you have multiple copies, open PowerShell and run the following to locate the folder used to create the running application. Change the container name if your project has a custom name.

```powershell
(docker inspect campusone-app-1 | ConvertFrom-Json).Config.Labels.'com.docker.compose.project.working_dir'
```

3. Check that the old folder has `compose.yaml`, `.env`, `api/community.py` and `api/feed.py`. The nested React source folder is one level too deep. Do not share or commit your settings or database backup.
4. In the new extraction open `submissions/knights-campusone/app`. Double-click **UPGRADE_WINDOWS.bat** once. Paste the old folder path. The script verifies the running PostgreSQL volume, creates a private backup in the original folder, copies your configuration, builds the new app and checks the database before switching. Internet is needed for the build. If the check fails, preserve both folders and the volume. See [recovery instructions](docs/Operator.md).
5. Open [CampusOne](http://127.0.0.1:8000) and sign in with your existing account. Check an old message, a report and any group memberships. For later restarts run **RESUME_WINDOWS.bat** from the new folder with Docker Desktop running.

## Running on Windows

| Launcher | When to use it |
| --- | --- |
| UPGRADE_WINDOWS.bat | Once for the transition from Steps 8 + 9, Step 10 or Step 10.1. |
| RESUME_WINDOWS.bat | Start existing containers in order without rebuilding. |
| START_WINDOWS.bat | First install on an empty machine, rebuild, or switch back to the compiled build at [port 8000](http://127.0.0.1:8000). |
| DEV_WINDOWS.bat | After setup. Opens the live development interface at [port 3000](http://127.0.0.1:3000). |
| PRESENTATION_WINDOWS.bat | Add the eight roles and example records to the local PUCIT campus once. |
| OPEN_ROLE_WINDOWS.bat | Choose a presentation account in a separate Edge or Chrome profile. |
| TEST_ROLES_WINDOWS.bat | Optional. Create eight extra PUCIT accounts in the local installation. |
| START_EMAIL_WINDOWS.bat | Optional. Create or restart an independent installation for real email. |
| STOP_WINDOWS.bat | Stops the local services and leaves the database volume in place. |

Use Docker Desktop with Linux containers and Compose v2. The Dockerfiles build both the frontend and backend. No host Node or Python installation is required for these launchers. Use the exact 127.0.0.1 addresses because sign-in checks the request origin. Mailpit receives demo codes at [port 8025](http://127.0.0.1:8025). Use fictional data only.

The upgrade stops the development web service. Use DEV_WINDOWS.bat again for live edits in VS Code. Frontend saves trigger Fast Refresh. Changing API files restarts the server. Rerun the launcher after changing dependencies or Compose settings.

## Try every role

For the repair walkthrough, prioritize Student, Facilities staff and Campus administrator. For wider coverage, run **TEST_ROLES_WINDOWS.bat** in the upgraded folder and press Y. This creates the following eight fictional accounts at PUCIT once, even if you have other users. Passwords are generated locally and displayed once. Keep the window private. To recover one use **Forgot password** and the [local inbox](http://127.0.0.1:8025). To test another campus, use `docker compose exec app python -m api.role_check pk237` for UET Lahore, or substitute its code from api/directory.json and replace pucit with that code in each address.

| Role | Local login | Check |
| --- | --- | --- |
| Student | student@roles.pucit.test | Submit a fault, follow the case and verify the repair. |
| Facilities staff | facilities@roles.pucit.test | Start an assigned repair and request verification. |
| Campus administrator | admin@roles.pucit.test | Assign the case and review workspace requests. |
| Café manager | cafe@roles.pucit.test | Register a café and add a dish after approval. |
| Event organizer | organizer@roles.pucit.test | Create a society, schedule an event and record attendance. |
| Applicant | applicant@roles.pucit.test | Save an application plan in Explore and ask a question. |
| Senior mentor | senior@roles.pucit.test | Reply in Ask a Senior and try mentoring in HumRaah. |
| Alumni | alumni@roles.pucit.test | Submit a graduate opportunity for review. |

## Add a café to your own account

1. As a student open **Campus Food → Manage a café? Request staff access** or **My account → Request staff access**. Choose **Café manager**, enter your affiliation and send the request.
2. In a second browser profile sign in as an administrator at the same campus. Check the affiliation. Open **Administration → Accounts → Workspace requests** and choose **Approve access**.
3. Refresh the student window. Open **My account → Workspaces** and switch to **Café manager**. Choose **Register café**. The office can approve the listing or assign you an existing café under **Administration → Approvals → Cafeteria approvals**. Choose the correct manager, set Approved and save.
4. Add an item and switch back to **Student** to see the menu. Use a different student for reviews. Managers cannot rate their own menu.
5. Repeat the workspace request for Facilities staff or Event organizer if needed. Each session uses one workspace at a time. Revoking an assignment closes sessions using that workspace. Changing a primary role is a separate action that clears additional assignments. Admin accounts only manage access.

## Send real verification email

The local installation uses Mailpit. No message leaves your computer. To test delivery to a university inbox, use **START_EMAIL_WINDOWS.bat** in the new app folder. See [sender setup and the first campus administrator](docs/Operator.md#real-email-on-windows). The email installation does not import local identities or grant admin access automatically. Keep both configurations private.

## Test Steps 8 and 9

Use separate accounts on the same campus. Wait for the workspace to refresh or reload between roles.

| Area | What to try |
| --- | --- |
| Societies & Study | Create a study circle with approval required. A second student requests to join. The lead opens View group → Members, approves the request and adds a task. The other member claims and finishes it. Try posting an update or transferring leadership. Organizers and admins can also create societies. |
| Events & Volunteering | An organizer can host an event for a group they lead. After admin approval the group is notified and all campus students can register. Try three students with two seats. One joins the waitlist, then moves into a free seat when someone leaves. Hosts can record attendance, complete the event and export volunteer time. |
| Resource Exchange | Offer a book, approve a borrower and let another student reserve it. After the borrower marks it returned, the owner confirms. The next valid request is sent to the owner for approval. Use Report a problem to pause the loan. |
| Administration | Open Overview to filter reports by period and room, inspect overdue repairs and export category totals. Approvals contains café and mentoring decisions. Manage roles in Accounts. Pending events are reviewed under Events & Volunteering. |
| Moderation | Resolve a loan dispute or review a reported Ask a Senior thread. Give a reason. If hidden, the author can submit an appeal. The decision log shows the last 30 actions. |
| Notifications | Open the bell to search, show unread notices or mark them read. Students can mute future groups, events, café and Q&A notices separately. |

Existing groups retain their members. The first remaining member becomes lead for older groups without a stored leader. Admins can transfer leadership. Older loan records retain their current state. Pending reservations are requests, not guaranteed bookings. Waitlist promotion checks available seats and same-start-time conflicts. Event times use Pakistan time. Dashboard filters apply to repairs. Participation totals cover all time.

## Earlier features

Use separate browser profiles for different accounts. Refresh after another account makes a change. Existing admins can continue with the same login. See [Operator notes](docs/Operator.md) to set up the first admin on a fresh installation.

| Area | What to try |
| --- | --- |
| Campus Food | As a student set a budget, compare meal and drink pairs, favourite a dish and review a café. |
| Café management | An admin can grant a verified account the café role. Sign in again, register a café and have the admin approve it under Administration → Approvals → Cafeteria approvals. Add a dish with a photo and change its price. Check the price history as the manager. Daily specials expire at midnight Pakistan time on the next refresh. |
| HumRaah | Try the English or Urdu check-in. Switch tabs to clear it. Open Study plan and tick a task in the eight-week transition plan. |
| Mentoring | Under Mentor profile apply to mentor. After admin approval publish a future slot in Pakistan time. Another student can use Find mentors to request it. Open Sessions to accept, reschedule, complete or review a session. |
| Alumni | Submit a graduate membership request where available. After approval, sign in again. Submit an opportunity through HumRaah → Alumni. Check that students can see it after an admin approves it. |
| Admissions | As an applicant save a practice merit scenario and ask a program question in Ask a Senior. Have a student reply, then accept the useful answer from the applicant account. |

The original local menu may retain an earlier Green Café assignment. New email installations start with empty menus. Admins can review or change assignments. Use fictional information. Merit scenarios use practice weights. Verify admission criteria with the institution.

## Check the existing feed and chat

1. Use two browser profiles or one normal window and one private window. Sign in as two students at the same university. For fresh demo registrations use two different addresses in a test domain shown on the registration screen and collect their codes in Mailpit.
2. In **My profile → Edit profile** enable campus discovery and save on both accounts. Connect through **My network**. Accept the request on the second account.
3. Open **Campus feed**. Select **Project**, describe the role you need, choose **Whole campus** and post. Posts default to **Connections only**. Campus posts require discovery.
4. In the second window refresh the feed, click **I’m interested**, react, add a comment and bookmark the project. Verify it in **Saved**.
5. On the first account open the bell, follow the activity to the post and open the interested student's profile. Try sending a message, checking the read receipt and closing applications. Only the author sees the list of interested students.

The feed shows recent posts. **My circle** limits it to you and accepted connections. **Projects** shows collaboration requests. Refresh to fetch the latest activity. Do not use the social feed for confidential support requests.

## Submission layout

The team folder is `submissions/knights-campusone/`. It contains [the summary](../README.md), [project details](../submission.yml) and this application. The inner `app/` holds the React source. Keep the organizers' `_template`, workflow and root files unchanged. Do not commit private credentials, dumps, dependencies or compiled output.

[Verification and limits](docs/Verification.md) · [University photo credits](public/campuses/credits.html)
