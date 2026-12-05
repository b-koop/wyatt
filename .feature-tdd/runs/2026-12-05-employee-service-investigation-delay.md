# Explain a delay in a complex investigation

The scenario initially failed with `Needs implementation`. An assigned handler can publish the expected update date and subsequently publish a revised date with a reason. The employee sees the latest update and the investigation remains visibly unresolved even after the revised date passes.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Explain a delay in a complex investigation' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 183 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 152 scenarios with placeholder steps out of 335 total, down from 153.

## Scoped Vette review

Approved for publishing and reading investigation schedule and delay updates in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Publishing requires the active handler and triage permission. The write locks the case and compares the previous promised date before appending a revision. Acceptance rejects an unrelated account and a stale revision.
- Each revision pairs its new date with an explanation for a postponement. Database constraints enforce paired fields and forward dates. Forced organization isolation and the existing reporter check protect employee receipt data.
- The employee reads the current update through the service receipt. Acceptance verifies the revised date and reason and confirms the case stays unresolved after the date elapses. Outcome and closure operations are separate workflow scenarios.
