# Determine U.S. contractor information reporting for tax year 2025

The scenario originally failed with `Needs implementation`. The review supports direct U.S. business-service payments to an individual based on a documented worker determination and reports the Form 1099-NEC outcome for 2025. Other payment types require review. [IRS worker classification guidance](https://www.irs.gov/businesses/small-businesses-self-employed/independent-contractor-self-employed-or-employee) · [2025 Instructions for Forms 1099-MISC and 1099-NEC](https://www.irs.gov/pub/irs-prior/i1099mec--2025.pdf)

```sh
pnpm --filter @wyatt/finance typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/finance test
pnpm exec bddgen test
pnpm exec playwright test --project=service 'pay-and-benefits/contractor.feature.spec.js' --grep 'Determine U.S. contractor information reporting for tax year 2025' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 259 implemented scenarios with retries disabled. Both type checks and all 31 finance package tests passed. Generation counted 76 of 335 scenarios with placeholder steps, down from 77.

## Scoped Vette review

Approved for the reporting review based on submitted relationship and payment facts in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- An authorized reviewer provides a worker determination with references covering behavioral control, financial control, and the working relationship. Acceptance verifies that a contract label and account type alone leave classification unresolved.
- The covered 2025 case applies the $600 threshold and backup withholding exception. Acceptance checks the exact threshold, one cent below it, and backup withholding below the threshold.
- An employee determination routes to wage reporting review. Payment facts outside the supported case route to additional review. The operation returns the tax year and applicable IRS instructions.
