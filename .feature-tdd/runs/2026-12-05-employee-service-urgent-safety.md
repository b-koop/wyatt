# Escalate an urgent safety concern

The scenario initially failed with `Needs implementation`. A manager with escalation permission can send an immediate risk and location to the organization's designated urgent-response inbox. The designated responder sees the alert in the same service clock instant.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Escalate an urgent safety concern' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 176 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 159 scenarios with placeholder steps out of 335 total, down from 160.

## Scoped Vette review

Approved for sending a minimum-detail alert to an organizational inbox in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Designation, escalation, and response require separate permissions. Reading also requires the currently designated account. Forced row isolation keeps alerts and channels within the organization. Acceptance verifies the unavailable state and unauthorized and cross-organization access.
- Persistence explicitly selects a location and risk summary. Acceptance supplies an extra confidential field and checks the exact stored alert returned to the responder. The manager supplies the text and selects the details pertinent to response.
- Delivery evidence covers immediate availability in the service inbox. External notifications and responder acknowledgment are outside the verification scope.
