# Reassess a work-location change before its effective date

The scenario initially failed with `Needs implementation`. People Operations can record a change to an approved proposal before its effective date. The original review shows that reassessment is needed, and a linked proposal contains the revised facts and pending review tasks.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Reassess a work-location change before its effective date' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 190 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 145 scenarios with placeholder steps out of 335 total, down from 146.

## Scoped Vette review

Approved for service-level pre-effective-date reassessment in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Recording an external approval reference requires a separate permission and complete entity and engagement facts. The predecessor link preserves the approval history. Reassessment uses the date on the UTC service clock.
- A single statement creates the linked proposal and every affected review task. A unique predecessor key prevents duplicate successors. Acceptance rejects a duplicate and a change on the effective date. Missing designations leave the original proposal approved.
- Acceptance verifies all five review topics in the origin, former destination, and proposed destination. A destination reviewer can read the updated facts and their assigned task through the service.
