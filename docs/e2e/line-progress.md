# E2E feature-line progress

Update this ledger as each individual Gherkin line is completed. A line is complete only when its focused E2E run reaches that line's assertion and passes. A passing unit test or a run that stops during setup does not close an E2E line. After each line, retain the Playwright-generated `playwright-report/index.html` from the latest allowed E2E run and update the evidence below.

## Workforce records: establish organization structure

Source: [administrator.feature](../../e2e/features/workforce-records/administrator.feature#L7)

Current evidence: the refreshed Playwright HTML report still contains zero tests and records `config.webServer` exiting with code 1. After commit `554f84ae` fixed the invalid Vanilla Extract selector, the updated Next log showed successful compilation and `/login` requests with no recurrence of that selector error; however, Playwright captured no scenario results, and the reason for the later process exit is unresolved. A separate focused service attempt stopped at its first Given because `DATABASE_OWNER_URL` and `DATABASE_APP_URL` were missing. See [the run report](e2e-run-2026-11-13.md).

| Gherkin line | Step definition | Status | Evidence / next action |
|---|---|---|---|
| Given the authorized administrator confirms the organization details and position | `e2e/steps/service/workforce-records.steps.ts` | blocked | Fixture setup needs local PostgreSQL URLs; run again through the supported E2E environment. |
| When the administrator records the organization unit with the position | `e2e/steps/service/workforce-records.steps.ts` | not reached | Run after Given setup succeeds; assert the command result. |
| Then the organization unit is available for workforce assignment | `e2e/steps/service/workforce-records.steps.ts` | not reached | Run after creation; assert the unit appears in the organization structure query. |
| And the position is available for workforce assignment | `e2e/steps/service/workforce-records.steps.ts` | not reached | Assert the created position appears in the query result. |
| And the administrator names an owner for each record's future updates | `e2e/steps/service/workforce-records.steps.ts` | not reached | Assert both saved owner names through the query result. |

The module unit test `packages/modules/workforce/test/workforce.test.ts` passes and checks that the create operation returns both records with named update owners. It does not replace the blocked service scenario or verify the list query end to end.
