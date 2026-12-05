# Assess a lost workplace device

The scenario initially failed with `Needs implementation`. The worker can report a device assigned to them. An authorized administrator can assess the incident and identify the local entitlements relevant to response. The worker can read the incident's status.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Assess a lost workplace device' --repeat-each=2 --retries=0
pnpm --filter @wyatt/access typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/access test
```

Both focused runs passed. Two consecutive runs each passed all 201 implemented service scenarios with retries disabled. Both type checks and the access integration test passed. Generation found 134 scenarios with placeholder steps out of 335 total, down from 135.

## Scoped Vette review

Approved for lost-device reporting, assessment, and status in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The report derives the device reference and worker from the assigned inventory record. The acceptance test rejects a report by a different account. Tenant isolation applies to both inventory and the incident.
- Assessment requires a dedicated permission. The selected entitlements must be active local entitlements of the reporting worker. Acceptance rejects an unassigned entitlement and verifies the administrator can select a relevant subset.
- The worker-facing status projects the incident ID, device reference, and status. The administrator chooses the relevant access using the local entitlement registry. Verification covers assessment and status through the service.
