# Report possible retaliation after raising a concern

The scenario initially failed with `Needs implementation`. The employee can submit a separate report of possible retaliation linked to the original manager concern. The designated contact can immediately find it in that case's assessment list while the original concern remains pending.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Report possible retaliation after raising a concern' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 172 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 163 scenarios with placeholder steps out of 335 total, down from 164.

## Scoped Vette review

Approved for reporting and case-level assessment visibility in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The insert derives the parent from the reporter's existing concern. A tenant-scoped foreign key and forced row isolation apply to the new record. The service test confirms a different account cannot append to the concern.
- Assessment requires the triage permission and the designated contact for that case. Acceptance checks deny access to the manager, a designated contact without triage permission, and the designated account acting in another organization.
- The report appears as awaiting assessment on its own record while the original retains its intake status. This scenario covers case-level availability through the service. Assessment decisions, deadlines, and external alerts are later workflow concerns.
