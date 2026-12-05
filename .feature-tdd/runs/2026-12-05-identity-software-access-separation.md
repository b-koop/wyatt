# Review software access at separation

The scenario initially failed with `Needs implementation`. An authorized reviewer can record the local software assignments released when a worker's recorded separation takes effect. The review preserves who recorded the snapshot and when.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review software access at separation' --repeat-each=2 --retries=0
pnpm --filter @wyatt/access typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/access test
```

Both focused runs passed. Two consecutive service runs with retries disabled each passed all 203 implemented scenarios in 38.6 and 39.7 seconds. Both type checks and the access integration test passed. Generation found 132 scenarios with placeholder steps out of 335 total, down from 133.

## Scoped Vette review

Approved for the local entitlement registry and release inventory in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The inventory derives from provisioned assignments at the separation cutoff and excludes previously revoked assignments. The acceptance test verifies that unapproved requests are excluded and the worker loses access.
- The write requires an effective separation and the software review permission. Acceptance checks premature and unauthorized requests and cross-organization reads.
- The unique organization and worker key preserves the original review when the operation is repeated. Acceptance confirms the original timestamp.
