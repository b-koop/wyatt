# Ask to bring a companion to a grievance meeting

The scenario initially failed with `Needs implementation`. The designated assessor records a GB grievance meeting with its policy reference. The invited employee can request a companion, and the designated assessor can record and explain a decision before the meeting. The employee can read that decision through the service.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Ask to bring a companion to a grievance meeting' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 173 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 162 scenarios with placeholder steps out of 335 total, down from 163.

## Scoped Vette review

Approved for the service-level invitation, request, and response in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- A tenant-scoped foreign key and forced row isolation protect the meeting record. The employee requests on their own invitation. Only the designated contact with assessment permission can invite and respond. Acceptance verifies another account cannot submit the request and the assessor cannot read across organizations.
- Guarded updates record a single request and a single decision even under concurrent writes. The database enforces request and response ordering. The acceptance test rejects a decision at the meeting start and verifies that the employee can read an earlier response.
- The assessor supplies the GB jurisdiction, policy reference, and decision wording. Verification covers the service read as the delivery mechanism.
