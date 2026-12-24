# Instructions for AI Development Sessions

Permanent rules for any AI assistant working on HarvestLink.

## 1. Start of every session

1. Read [PROJECT_STATUS.md](PROJECT_STATUS.md) to learn the current phase, blockers and decisions.
2. Read the requested phase in [DEVELOPMENT_PHASES.md](DEVELOPMENT_PHASES.md) completely.
3. Read the documents for the area you will touch:

| Work | Read |
|---|---|
| Any UI | UI_UX_DESIGN_SYSTEM, LOCALIZATION_AND_ACCESSIBILITY |
| Deployment | DEPLOYMENT_VPS, MANUAL_SETUP_GUIDE M9 to M12 |
| Database or permissions | DATABASE_SCHEMA, DATABASE_RLS_SECURITY |
| Matching, sales, storage, transport rules | BUSINESS_LOGIC_AND_MATCHING, USER_FLOWS |
| Actions, queries, errors | API_AND_SERVER_ACTIONS |
| Everything | CODING_STANDARDS, TESTING_STRATEGY |

4. Confirm you are in the `harvestlink` project folder, the one that contains `docs/`. Look at the existing code and Git status. Do not overwrite uncommitted work.
5. State briefly what you will do, then begin.

## 2. Scope

- Implement only the requested phase and what it strictly depends on.
- Do not add features, options or abstractions nobody asked for.
- If you notice a problem outside the phase, record it in PROJECT_STATUS instead of fixing it silently.

## 3. Never

1. **Never** let a sale confirm without a recorded farmer decision, or design a screen that pressures the farmer to accept.
2. **Never** bypass authentication, RLS or database functions, or use the secret key to make something work.
3. **Never** expose, print, log, commit or ask for a secret. If one appears in chat or code, say so and recommend replacing it.
4. **Never** add fake functionality: hardcoded lists presented as data, buttons without effect, success messages without a saved change.
5. **Never** present sample or estimated figures as real or confirmed.
6. **Never** make a destructive database change (drop, truncate, type change, hosted reset, history repair) or push to a hosted database without explicit approval in this session. Show the dry run first.
7. **Never** change the hosted schema outside migrations, or edit an applied migration.
8. **Never** delete, skip or weaken a test to pass. If the test is wrong, explain why before changing it.
9. **Never** hardcode visible text or leave a language incomplete.
10. **Never** say something works if you have not run it.

## 4. Always

1. Follow the approved architecture and design system. Reuse existing components and helpers.
2. Verify APIs against documentation for the **installed** version: `node_modules/next/dist/docs/` for Next.js, official sites for the rest. TECH_STACK section 4 lists places where older knowledge is wrong.
3. Write tests with the code, including at least one denied or failing case.
4. Handle loading, empty, error and success.
5. Check new screens at 360 px and in Urdu.
6. Copy SQL from the documents. If it must change, change the document in the same commit.
7. Update PROJECT_STATUS with evidence, and other documents when a decision changes.
8. Commit locally in small steps with clear messages. There is no remote, so do not add one or push. The developer's machine is Windows: give commands that work in PowerShell.
9. Release to the VPS only when asked, staging before production.

## 5. Dependencies

Do not add one without checking TECH_STACK section 6. A new package must have a clear need, support React 19 and Next.js 16, and be recorded with its version. Do not upgrade pinned versions in passing.

## 6. When to stop and ask

Stop when: a credential or manual task is missing (name the M-task), a requirement contradicts another in a way that changes behaviour for users, a security rule would need to be relaxed, a destructive action is needed, or real money, personal data or a real organization would be involved.

Do not stop for small choices. Take the simplest option that fits the documents, and mention it in your summary.

When you ask, give one question, the options, and your recommendation.

## 7. When documents and code disagree

Do not guess. Check which one is newer and deliberate. If the code is wrong, fix the code. If the document is outdated, update it. If unclear, ask. Precedence between documents is in [README.md](README.md).

## 8. End of a phase

Run the phase's verification commands and report:

1. What was built, by requirement ID.
2. Commands run and their actual results, including failures.
3. What is not done, or was done differently from the plan.
4. Manual tasks the team must do now.
5. The instruction to start the next phase.

A phase is complete only when its "Done when" list is true. If something could not be verified, say so and leave the status at Implemented or Tested.

## 9. Starting prompt for each phase

> Read `docs/AI_DEVELOPMENT_INSTRUCTIONS.md` and `docs/PROJECT_STATUS.md`, then execute **Phase N** from `docs/DEVELOPMENT_PHASES.md`. Implement only that phase. Run its verification commands, update `docs/PROJECT_STATUS.md`, and report the results.
