# Deposit U.S. retirement salary deferrals

The scenario initially failed at a `Needs implementation` step. An authorized payroll operator can record a withholding against the employee's authorized deferral, then register a matching deposit receipt. A contribution can be reconciled to the employee profile, withholding reference, deposit reference, and payroll period.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Deposit U.S. retirement salary deferrals' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 134 scenarios. All four runs used retries disabled. Both type checks and all 42 workforce tests passed, including PostgreSQL tests. Generation found 134 implemented service scenarios and 201 scenarios with placeholder steps.

## Scoped Vette review

Approved for recording and tracing retirement deposit receipts in the workforce service. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Withholding, receipt registration, and contribution reads use separate permissions and organization-scoped records. The withholding references the authorized deferral and the receipt references the original withholding.
- The test rejects a deposit amount mismatch, a receipt dated before the recorded segregation-ready time, and duplicate withholding or receipt entries. It verifies the transition from pending to deposited when a matching receipt is recorded at the supplied readiness time.
- The employer supplies the segregation-ready time and external deposit reference. This workflow records that evidence. Funds transfer, external receipt verification, and determining compliance with deposit timing rules are outside this service check.
