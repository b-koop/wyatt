# Raise a concern outside the manager's chain

The scenario initially failed at a `Needs implementation` step. A linked employee can send a concern about their recorded manager to a designated People Operations contact. The employee receives a service receipt as soon as intake records the concern. Triage content is available to that designated contact with permission.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep "Raise a concern outside the manager's chain" --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 169 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 166 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for designated-contact intake and restricted service reads. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The employee profile and manager come from the linked account. An unavailable contact is rejected. The service rejects the recorded manager as the destination even if that account was designated as a contact. The organization is responsible for designating a contact outside the broader reporting chain.
- The receipt exposes only intake metadata to the reporter. Triage requires both the dedicated permission and the designated account in the same organization. The scenario denies manager, unauthorized, and cross-organization access.
- Reception is recorded at submission without a manager decision. External notifications, investigation, and escalation are outside the verified scope.
