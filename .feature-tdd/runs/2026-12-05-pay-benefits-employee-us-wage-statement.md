# Receive a U.S. wage statement for tax year 2025

The scenario originally failed with `Needs implementation`. It now exercises the service-level delivery record for an employer-provided 2025 Form W-2 document. The service records the disclosure reference, employee consent, external availability notice reference, and access period. It exposes an opaque document reference to the intended employee during the access period. The employer's document channel is responsible for the actual PDF, disclosures, format demonstration, and notice delivery. [2025 General Instructions for Forms W-2 and W-3](https://www.irs.gov/pub/irs-prior/iw2w3--2025.pdf) · [IRS Publication 15-A for 2025](https://www.irs.gov/pub/irs-prior/p15a--2025.pdf)

```sh
DATABASE_URL="$DATABASE_OWNER_URL" pnpm --filter @wyatt/finance migrate
pnpm --filter @wyatt/finance typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/finance test
pnpm exec bddgen test
pnpm exec playwright test --project=service 'pay-and-benefits/employee.feature.spec.js' --grep 'Receive a U.S. wage statement for tax year 2025' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 261 implemented scenarios with retries disabled. Both type checks and all 31 finance package tests passed. Generation counted 74 of 335 scenarios with placeholder steps, down from 75.

## Scoped Vette review

Approved for the consent and access controls on the 2025 delivery record in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The recipient grants consent for the recorded disclosure and confirms format access. Acceptance rejects furnishing before consent and after withdrawal, then verifies that fresh consent permits furnishing.
- Furnishing requires an authorized employer user, a document reference, and a notice reference. The database update checks active consent atomically.
- Only the intended employee in the active organization can see the reference. Acceptance verifies access through October 15, 2026, and hides the reference after the configured end date.
