# End contractor access at the agreed end of engagement

The scenario originally failed with `Needs implementation`. The existing separation operation schedules the agreed cutoff. The access owner processes the effective end event and sees the released local assignments along with the status, owner, and reason for delayed credential removal.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'End contractor access at the agreed end of engagement' --repeat-each=2 --retries=0
pnpm --filter @wyatt/access typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/access test
```

Both focused runs passed. Two consecutive service runs with retries disabled each passed all 208 implemented scenarios. Both package type checks and the access integration test passed. Generation counted 127 of 335 scenarios with placeholder steps, down from 128.

## Scoped Vette review

Approved for local entitlement cutoff and credential removal tracking in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The accepted flow uses the recorded separation cutoff. The test confirms that local access is active before the cutoff, ends at the cutoff, and the access owner cannot process the event early.
- The inventory uses the same provisioned and unrevoked assignment selection as the software separation review. It uses the saved snapshot when one exists and enforces the same permission and organization boundary as the worker access removal record. Acceptance checks permission and tenant isolation.
- Delayed credential removal retains a responsible principal and reason. The scenario records a later external confirmation and verifies the updated status. External removal is represented by an owner-recorded confirmation.
