# Remove access when a worker leaves

The scenario initially failed with `Needs implementation`. A recorded separation blocks local access at the effective time. The administrator records account removal status and either tracks delayed credential removal with a reason and responsible owner or records a supplied confirmation reference.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Remove access when a worker leaves' --repeat-each=2 --retries=0
pnpm --filter @wyatt/access typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/access test
```

Both focused runs passed. Two consecutive runs each passed all 198 implemented service scenarios with retries disabled. Both type checks and the access integration test passed. Generation found 137 scenarios with placeholder steps out of 335 total, down from 138.

## Scoped Vette review

Approved for local access cutoffs and credential removal tracking in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Separation, processing, and status reads are permission-scoped and tenant-scoped. The local entitlement and contractor membership paths check effective separation. Acceptance verifies access immediately before and at the cutoff, and denies reprovisioning after the cutoff.
- The separation record distinguishes local account status from credential status. Acceptance checks the delayed reason and original owner, blocks another administrator from confirming that owner's work, and verifies the recorded confirmation.
- Verification covers local access and administrator-supplied credential confirmation. External account and credential operations are outside the service acceptance scope.
