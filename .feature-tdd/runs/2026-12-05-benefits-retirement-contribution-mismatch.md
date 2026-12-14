# Resolve a missing or mismatched retirement contribution

The scenario initially failed at a `Needs implementation` step. Payroll can record an observed discrepancy against a withholding and assign it for investigation. The assigned investigator can confirm the correction after a matching receipt for that withholding is recorded. The employee can see the resulting status.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Resolve a missing or mismatched retirement contribution' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 135 scenarios. All four runs used retries disabled. Both type checks and all 42 workforce tests passed, including PostgreSQL tests. Generation found 135 implemented service scenarios and 200 scenarios with placeholder steps.

## Scoped Vette review

Approved for discrepancy assignment and confirmation against a subsequent matching receipt in the workforce service. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Payroll supplies the statement reference and observed amount. The acceptance scenario rejects an equal amount as a discrepancy and verifies that the actual mismatch is assigned to the chosen investigator.
- The assignment and confirmation are separate tenant-scoped records. The scenario rejects confirmation before the receipt exists and after the receipt if attempted by someone other than the assigned investigator. Repeating confirmation leaves the first result intact.
- The employee sees only the correction status for their own withholding. The test checks pending status after receipt recording, then confirmed status after investigator action. The status makes no assertion about tax treatment or an external transfer.
