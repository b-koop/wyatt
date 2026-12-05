# Arrange approved access or equipment for a new employee

The scenario originally failed with `Needs implementation`. An authorized administrator records a fulfillment handoff against prepared employee onboarding. Each request carries an approval reference and identifies the responsible contact and pending status. The handoff records the request for fulfillment by the designated team.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Arrange approved access or equipment for a new employee' --repeat-each=2 --retries=0
pnpm --filter @wyatt/onboarding typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/onboarding test
```

Both focused runs passed. Two consecutive service runs each passed all 218 implemented scenarios with retries disabled. Both type checks and all 33 onboarding package tests passed. Generation counted 117 of 335 scenarios with placeholder steps, down from 118.

## Scoped Vette review

Approved for service-level onboarding fulfillment handoff tracking in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Submission requires the designated permission, an existing employee plan in the organization, and an approval reference supplied by the administrator. Acceptance denies submission before preparation, submission by the employee, and submission without an approval reference.
- A uniqueness constraint protects the original handoff. Acceptance tries replacing both contacts by resubmitting the original requests and verifies that the recorded contacts are preserved.
- Lookup requires the same administrative permission and organization scope. Acceptance checks permission and tenant isolation, and verifies the pending handoff and contact independently for access and equipment.
