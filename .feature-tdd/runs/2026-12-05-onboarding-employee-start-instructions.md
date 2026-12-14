# Receive start instructions or assigned equipment

The employee onboarding scenario originally failed with `Needs implementation`. The employer records role-specific orientation instructions and an approved equipment fulfillment request. The linked employee retrieves the start date, orientation plan, equipment pickup instructions, and contact for missing items. The test covers the instructions for the planned handoff.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Receive start instructions or assigned equipment' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 246 implemented scenarios with retries disabled. Generation counted 89 of 335 scenarios with placeholder steps, down from 90.

## Scoped Vette review

Approved in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Existing permissions govern employer preparation and equipment fulfillment. The test verifies a persisted equipment request with the expected fulfillment contact and outstanding handoff.
- The employee's independent read checks that the onboarding service returns the employer's exact orientation, equipment pickup, and missing-item instructions.
- The test denies an unassigned account access to the employee's instructions.
