# Manual Setup Guide

Tasks that need a person, in order. Checked against official documentation on 23 December 2026. Dashboards change, so if a label differs, look for the nearest equivalent and correct this file.

## Never share secrets

Do not paste passwords, `sb_secret_…` keys, database passwords or access tokens into any chat, including with Claude, or into Git, screenshots or slides. Put them in `.env.local` or a password manager yourself. Claude only needs to hear "done".

The project URL and the `sb_publishable_…` key are public by design, but there is still no need to paste them in chat.

## Who does what

| Task | Human | Claude |
|---|---|---|
| Accounts, billing, plan choice | ✔ | |
| Creating Supabase projects, renting the VPS, buying a domain | ✔ | |
| Copying keys into `.env.local` and the VPS `.env` | ✔ | |
| Commands on the VPS | ✔ | Explains them |
| Dashboard authentication settings | ✔ | |
| `supabase login` (browser) | ✔ | |
| Approving a push to a hosted database | ✔ | |
| Writing code, migrations, tests, seed scripts | | ✔ |
| Preparing `.env.example`, `Dockerfile` and the `deploy/` files | | ✔ |
| Reading the Urdu once as a user | ✔ | Writes it |

## Order at a glance

| Task | Needed before |
|---|---|
| M1 Tools, M2 Project folder, M14 Backup | Phase 0 |
| M3 Supabase project, M4 Environment file, M5 Authentication, M6 CLI link | Phase 2 |
| M7 First migration push, M8 Seed | End of Phase 2, Phase 4 |
| M9 VPS, M10 Domain and first staging release | End of Phase 3 |
| M11 Production database, M12 Production release | Phase 11 |
| M13 Email sender (needed for password recovery) | Phase 11 |
| M15 Language and price review | Phases 1 and 9 |

---

## M1. Install tools

1. **Why:** the application and its tests need Node.js and Git.
2. **Where:** your Windows laptop.
3. **Steps:** install Node.js 24 LTS from nodejs.org and Git from git-scm.com. On Windows keep "Add to PATH" selected. Open a new PowerShell window. Git works only on your laptop here, so no account is needed. Optional: install Docker Desktop if you have at least 16 GB of memory, for a local Supabase.
4. **Obtain:** nothing.
5. **Used in:** everything.
6. **Verify:** `node -v` prints v24, `git --version` prints a version.
7. **Common problems:** PowerShell says running scripts is disabled when you type `npm`: run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or type `npm.cmd`. An old Node in PATH: uninstall it and reopen the terminal. Avoid Node 23, which the test runner does not support. Keep the project outside OneDrive, because syncing `node_modules` causes locked files.

## M2. Prepare the project folder

1. **Why:** the application is built inside one clean folder on your laptop, and local Git lets you undo any change. There is no GitHub repository.
2. **Where:** `C:\Users\User\Desktop\Hackathon\harvestlink`. It already contains `docs`.
3. **Steps:** open PowerShell in that folder and run:

   ```powershell
   git init
   git config user.name "Your name"
   git config user.email "you@example.com"
   git add docs
   git commit -m "docs: planning documents"
   ```

   Then start Claude Code **in this same folder** and give it the Phase 0 prompt from AI_DEVELOPMENT_INSTRUCTIONS section 9.
4. **Obtain:** nothing.
5. **Used in:** every phase.
6. **Verify:** `git log --oneline` shows one commit, and `dir` shows only `docs`.
7. **Common problems:** building directly in `Hackathon` fails, because the project generator refuses capital letters in the name and a folder that contains other files. Older copies of the documents beside this folder are outdated, so do not open Claude Code there.

## M3. Create the Supabase development project

1. **Why:** it provides the database and authentication.
2. **Where:** supabase.com dashboard.
3. **Steps:**
   1. Create an account and an organization on the Free plan.
   2. Choose to create a new project named `harvestlink-dev`.
   3. Generate a strong database password and save it in a password manager.
   4. Region: **South Asia (Mumbai)**. **This cannot be changed later.**
   5. If there is an option to automatically expose new tables, leave it **off**. Our migrations grant access explicitly. If "Enable Data API" is offered, keep it **on**.
   6. Wait until the project is ready.
4. **Obtain:** database password, project reference (the 20 letters in the project's address).
5. **Used in:** M4, M6.
6. **Verify:** the dashboard shows the project as healthy.
7. **Common problems:** a limit of two active free projects per person across organizations they own or administer: pause an old one.

## M4. Fill in `.env.local`

1. **Why:** the application must know which project to use.
2. **Where:** Supabase **Connect** dialog, or **Settings > API Keys**, and the project folder on your computer.
3. **Steps:** copy `.env.example` to `.env.local`. Paste the **Project URL** and **Publishable key**. Set `NEXT_PUBLIC_SITE_URL=http://localhost:3000`. Never fill in `.env.example` itself, because Git saves it. Only the person who runs the database tests or the seed also adds `SUPABASE_SECRET_KEY` (from the secret keys section), `DEMO_USER_PASSWORD` (at least 12 characters, chosen by you) and `SEED_CONFIRM` (the project reference).
4. **Obtain:** project URL, `sb_publishable_…` key.
5. **Used in:** the application and the seed script.
6. **Verify:** `git status` does **not** list `.env.local`. `npm run dev` starts without an environment error.
7. **Common problems:** a key starting with `eyJ` is a legacy key, so take the new one. Restart the server after changing the file. No quotes or trailing spaces.

## M5. Configure authentication

1. **Why:** links in emails must return to our site, and the built-in email sender is too limited for sign-ups during a demonstration.
2. **Where:** Supabase dashboard, **Authentication**.
3. **Steps:**
   1. **URL Configuration:** Site URL `http://localhost:3000`. Add redirect URL `http://localhost:3000/**`.
   2. **Providers page:** make sure the Email provider is enabled. For development and the demonstration, turn **off** email confirmation. New organizations still need an administrator's approval.
   3. Set the minimum password length to 10 or more.
   4. **Email Templates**, *Confirm signup*, set the link to:
      `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next={{ .RedirectTo }}`
   5. *Reset password*:
      `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next={{ .RedirectTo }}`
4. **Obtain:** nothing.
5. **Used in:** Phase 2.
6. **Verify:** after Phase 2, sign up with a new address and reach "Waiting for approval".
7. **Common problems:** "Email address not authorized" means confirmation is still on and the address is not a member of your Supabase organization. The built-in sender also allows only about two emails per hour.

## M6. Connect the Supabase CLI

1. **Why:** migrations are applied from files, not by hand.
2. **Where:** terminal in the project folder, after Phase 0.
3. **Steps:** `npx supabase login` and finish in the browser. `npx supabase link --project-ref <reference>`, entering the database password if asked.
4. **Obtain:** nothing. The token stays on your computer.
5. **Used in:** M7, type generation.
6. **Verify:** `npx supabase migration list --remote` runs without an error.
7. **Common problems:** network blocks the database port: try another network or a phone hotspot. On Windows, run in PowerShell or Windows Terminal.

## M7. Apply migrations to the development project

1. **Why:** creates the tables, rules and functions.
2. **Where:** terminal. Claude writes the files, **a person approves the push**.
3. **Steps:** `npx supabase db push --remote --dry-run`, read the list, check that the reference is the development project, then `npx supabase db push --remote`.
4. **Obtain:** nothing.
5. **Used in:** every later phase.
6. **Verify:** **Table Editor** shows 23 tables. **Advisors > Security** shows no errors.
7. **Common problems:** a failed migration: do not fix it in the dashboard. Correct the file and push again. If only part of the history was recorded, ask before using `migration repair`.

### M7b. Create the first administrator (only if the seed has not run yet)

There is deliberately no screen for this. Sign up normally in the application, then open the **SQL Editor** in the correct Supabase project, replace the address and run:

```sql
with target as (
  select p.id, p.organization_id from public.profiles p
  join auth.users u on u.id = p.id
  where u.email = 'you@example.com'
), org as (
  update public.organizations o set kind = 'admin', status = 'approved'
  from target where o.id = target.organization_id returning o.id
)
update public.profiles p set role = 'admin'
from target where p.id = target.id;
```

Verify: sign in again and see the administrator dashboard. This changes data, not the schema, so it does not disturb migrations.

## M8. Load sample data

1. **Why:** the demonstration needs realistic records.
2. **Where:** terminal of the person who has the secret key.
3. **Steps:** check that `SEED_CONFIRM` is the development reference, then `npm run seed`.
4. **Obtain:** nothing.
5. **Used in:** Phase 4 onward.
6. **Verify:** sign in as `agent@example.com` and see harvests tagged "Sample".
7. **Common problems:** 401 usually means the publishable key was used instead of the secret key. A mismatch message means the reference and URL belong to different projects.

## M9. Rent and prepare the VPS

1. **Why:** it hosts the staging and production sites.
2. **Where:** any VPS provider, then PowerShell on your laptop.
3. **Steps:**
   1. On the laptop, create a key if you have none: `ssh-keygen -t ed25519`. Show the **public** half with `Get-Content ~/.ssh/id_ed25519.pub`. Never share the file without `.pub`.
   2. Rent a server: **Ubuntu 24.04 LTS**, at least 2 vCPU, 4 GB memory, 40 GB disk, in **Mumbai** if offered, otherwise see DEPLOYMENT_VPS section 2. Paste the public key where the provider asks for an SSH key.
   3. Connect with `ssh root@<server address>` and create the working user. Choose a strong password when asked, it is needed for `sudo`:

      ```bash
      apt update && apt -y upgrade
      adduser deploy
      usermod -aG sudo deploy
      install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
      install -m 600 -o deploy -g deploy ~/.ssh/authorized_keys /home/deploy/.ssh/authorized_keys
      ```

   4. **Keep that window open.** In a second one, check that `ssh deploy@<server address>` works. Only then continue there:

      ```bash
      printf 'PasswordAuthentication no\nPermitRootLogin no\n' | sudo tee /etc/ssh/sshd_config.d/00-harvestlink.conf
      sudo sshd -t && sudo systemctl restart ssh
      sudo ufw allow OpenSSH && sudo ufw allow 80/tcp && sudo ufw allow 443
      sudo ufw enable
      sudo fallocate -l 4G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
      echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
      ```

   5. Install Docker from its own repository by following docs.docker.com/engine/install/ubuntu, "Install using the apt repository". Then:

      ```bash
      sudo usermod -aG docker deploy
      sudo install -d -o deploy -g deploy /opt/harvestlink /opt/harvestlink/incoming /opt/harvestlink/releases
      exit
      ```

   6. On the laptop, run `notepad $HOME\.ssh\config` and add the following. If Notepad saves it as `config.txt`, rename it to `config`:

      ```text
      Host harvestlink
        HostName <server address>
        User deploy
      ```

   7. From the project folder, copy the deployment files:

      ```powershell
      scp -r deploy/compose.yaml deploy/deploy.sh deploy/caddy harvestlink:/opt/harvestlink/
      scp deploy/.env.example harvestlink:/opt/harvestlink/.env
      ssh harvestlink "chmod +x /opt/harvestlink/deploy.sh && chmod 600 /opt/harvestlink/.env"
      ```

4. **Obtain:** server address.
5. **Used in:** M10, M12.
6. **Verify:** `ssh harvestlink "docker run --rm hello-world"` prints a greeting, and `ssh root@<server address>` is refused.
7. **Common problems:** locked out: use the provider's web console. `docker: permission denied`: disconnect and connect again. The provider has its own firewall: open 22, 80 and 443 there too.

## M10. Connect the domain and release staging

1. **Why:** browsers need HTTPS, and HTTPS certificates need a domain name.
2. **Where:** a domain registrar, the VPS, and the Supabase development project.
3. **Steps:**
   1. Buy a domain, or use one you own.
   2. In its DNS settings create two **A** records pointing to the server address: one for the domain itself (`@`) and one for `staging`. Do not create AAAA records unless the server has IPv6.
   3. On the server run `nano /opt/harvestlink/.env`. Fill in both domains and the two `STAGING_SUPABASE_` values, which are the same as in your `.env.local`. **Never put a secret key here.**
   4. `ssh harvestlink "cd /opt/harvestlink && docker compose up -d --no-deps caddy"`.
   5. In Supabase, **Authentication > URL Configuration** of the development project, add `https://staging.<domain>/**` to the redirect URLs.
   6. On the laptop: `npm run release -- staging`.
4. **Obtain:** domain name, staging address.
5. **Used in:** testing on real phones, M11, M12.
6. **Verify:** `https://staging.<domain>/api/health` returns `ok` with a valid padlock, and sign-in works from a phone.
7. **Common problems:** no certificate: DNS changes can take hours, so buy the domain early. The production address shows an error until M12, which is expected.

## M11. Create the production database

1. **Why:** development changes must not break the demonstration.
2. **Where:** Supabase dashboard and terminal.
3. **Steps:** repeat M3 as `harvestlink-prod`, same region. Repeat M5 with the production URL as Site URL and exact redirect URLs. Link the CLI to it, run the dry run, push. If this is the demonstration database, run the seed with production values **temporarily** in `.env.local`. Then restore the development values and link back to development.
4. **Obtain:** production URL and publishable key.
5. **Used in:** M12.
6. **Verify:** 23 tables, no Security Advisor errors.
7. **Common problems:** pushing to the wrong project: always read the reference before confirming.

## M12. Release to production

1. **Why:** this is what judges open.
2. **Where:** the VPS, then the laptop.
3. **Steps:** in `/opt/harvestlink/.env` on the server fill in `PRODUCTION_SUPABASE_URL` and `PRODUCTION_SUPABASE_PUBLISHABLE_KEY` from the production project. On the laptop run `npm run release -- production`.
4. **Obtain:** final public URL.
5. **Used in:** presentation.
6. **Verify:** complete the smoke test in DEPLOYMENT_VPS section 8 from a phone on mobile data.
7. **Common problems:** wrong data shown: the values were corrected after the build. Make a new commit and release again.

## M13. Email sender

1. **Why:** needed for password recovery and email confirmation with real users.
2. **Where:** an SMTP provider such as Resend or Brevo, using the domain from M10, then Supabase authentication SMTP settings.
3. **Steps:** create an account, verify a domain you own, create SMTP credentials, enter host, port, user, password and sender in Supabase.
4. **Obtain:** SMTP credentials (secret).
5. **Used in:** Supabase only.
6. **Verify:** an outside address receives a reset email and can set a new password.
7. **Common problems:** until this is done, password recovery stays marked as unavailable. Afterwards set `isPasswordRecoveryAvailable` to `true` in `src/features/auth/recovery.ts`. After setup, Supabase limits sending to 30 per hour until you raise it.

## M14. Back up the project folder

1. **Why:** without an online repository, the laptop holds the only copy of your work.
2. **Where:** a USB drive or a cloud folder.
3. **Steps:** at the end of each phase run `git bundle create harvestlink.bundle --all` in the project folder and move the file to the backup place. Keep `.env.local` values in a password manager, not in the backup.
4. **Obtain:** one file with the complete history.
5. **Used in:** recovery, or giving a teammate a copy.
6. **Verify:** `git clone harvestlink.bundle test-copy` in another folder works.
7. **Common problems:** uncommitted work is not included, so commit first.

## M15. Read the Urdu and the figures

1. **Why:** a wrong word or an unbelievable price loses trust immediately.
2. **Where:** the running application in Urdu and Roman Urdu, and LOCALIZATION_AND_ACCESSIBILITY section 5.
3. **Steps:** Claude writes all Urdu. One of you reads every main screen aloud and notes anything people would not normally say. The cost, price and loss figures are the team's accepted assumptions; if you learn a better number, change it.
4. **Obtain:** corrections.
5. **Used in:** message files and seed data.
6. **Verify:** reviewer name and date recorded in PROJECT_STATUS.
7. **Common problems:** correcting only the screen: change the glossary too, so the next screen uses the same word.
