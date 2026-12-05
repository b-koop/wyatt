# Deny an unauthorized request to view case evidence

The scenario initially failed with `Needs implementation`. The service can retrieve a stored evidence message by case and evidence ID for a permitted, actively assigned handler. A caller outside that scope receives the same empty failure response whether or not the evidence exists.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Deny an unauthorized request to view case evidence' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 187 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 148 scenarios with placeholder steps out of 335 total, down from 149.

## Scoped Vette review

Approved for single-item access to stored service evidence in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The operation requires a user with triage permission and reuses the active-handler scope from existing case reads. The SQL joins the evidence to its case within the same organization and checks both identifiers and their visibility dates.
- The acceptance scenario proves the stored evidence exists by reading it as the handler. It checks identical responses for existing and missing evidence with a staff account, an unassigned user with triage permission, and the assigned account acting in another organization.
- Verification uses the existing text evidence representation through service operations.
