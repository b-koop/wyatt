# Review U.S. wage records for tax reporting in tax year 2025

The scenario originally failed with `Needs implementation`. It now covers the three general wage-report rejection checks published in the IRS tax-year 2025 instructions. The review identifies the standard filing date and preserves employer oversight when a payroll service is used. It operates on a supplied wage snapshot using employee references. [2025 General Instructions for Forms W-2 and W-3](https://www.irs.gov/pub/irs-prior/iw2w3--2025.pdf) · [IRS guidance on outsourcing payroll duties](https://www.irs.gov/businesses/small-businesses-self-employed/outsourcing-payroll-duties)

```sh
pnpm --filter @wyatt/finance typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/finance test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review U.S. wage records for tax reporting in tax year 2025' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 254 implemented scenarios with retries disabled. Both type checks and all 31 finance package tests passed. Generation counted 81 of 335 scenarios with placeholder steps, down from 82.

## Scoped Vette review

Approved for the 2025 wage-record review in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The operation requires an authorized payroll wage-record reviewer and explicitly selects the supported tax year. Acceptance rejects an unauthorized caller and a different tax year.
- Checks use integer minor units and cover Medicare wages below Social Security wages plus tips, Social Security tax without wages or tips, and Medicare tax without wages or tips.
- Acceptance verifies the IRS edition, standard filing date, and employer oversight in both payroll service cases. Results identify issues by employee reference and report code.
