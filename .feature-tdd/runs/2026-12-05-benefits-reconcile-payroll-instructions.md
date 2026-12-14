# Reconcile benefit deduction instructions with payroll

The scenario initially failed at a `Needs implementation` step. An authorized administrator can now compare an authorized deduction instruction with payroll observations for a pay period. The result identifies missing deductions, amount or currency mismatches, and late authorization or posting. It uses the reported processing status to indicate whether correction is needed before or after processing.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Reconcile benefit deduction instructions with payroll' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 141 scenarios. Retries were disabled. Both type checks and all 42 workforce tests passed, including PostgreSQL tests. Generation found 141 implemented service scenarios and 194 with placeholder steps.

## Scoped Vette review

Approved for reconciliation against supplied payroll observations. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The operation requires a dedicated permission and loads the authorized instruction within the caller's organization. The scenario exercises an account without reconciliation permission.
- The operation validates the pay period and observations before classifying discrepancies. The scenario covers a mismatch before processing and missing and late deductions after processing.
- Both direct and provider processing keep the employer recorded as responsible. This review covers discrepancy reporting. Applying a correction or determining the applicable deposit and tax duties is outside the review scope.
