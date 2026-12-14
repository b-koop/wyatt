# Report a changed engagement start date

The scenario originally failed with `Needs implementation`. An administrator records an agreed start date and which follow-up actions it requires. The contractor reports that date and receives separate statuses for updated instructions and an agreement amendment.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Report a changed engagement start date' --repeat-each=2 --retries=0
pnpm --filter @wyatt/onboarding typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/onboarding test
```

Both focused runs passed. Two consecutive service runs each passed all 233 implemented scenarios with retries disabled. Both type checks and all 33 onboarding package tests passed. Generation counted 102 of 335 scenarios with placeholder steps, down from 103.

## Scoped Vette review

Approved for agreement recording, contractor reporting, and follow-up visibility in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The agreement requires its own administrative permission and references an existing contractor onboarding record. Reporting matches the agreed date, organization, and contractor account. Acceptance rejects an unagreed date, unrelated account, and another organization.
- The configured instructions and amendment requirements are independent. The fixture shows outstanding instructions and an amendment marked not required.
- The report preserves the first report timestamp and returns the same statuses on retry. The scope covers reporting and visibility of follow-up requirements.
