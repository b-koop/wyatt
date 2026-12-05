# Notify an employee of a benefit election deadline

The scenario initially failed at a `Needs implementation` step. An authorized administrator can issue a service notice for a linked employee's published enrollment. The employee can read the plan options, deadline, and evidence requirements alongside the employer's separate contact path and instructions.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Notify an employee of a benefit election deadline' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 138 scenarios. All four runs used retries disabled. Both type checks and all 42 workforce tests passed, including PostgreSQL tests. Generation found 138 implemented service scenarios and 197 scenarios with placeholder steps.

## Scoped Vette review

Approved for in-service issuance and reading of benefit election deadline notices. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Issuance requires a dedicated permission and a published offer in the same organization with a current deadline. A repeat issue cannot overwrite the employer instructions. The test verifies the permission and repeat paths.
- The read requires the linked employee principal. The scenario verifies that a notice is unavailable before issuance and unavailable to an unrelated account afterward.
- Plan rules come from the stored offer, including the option's evidence requirement. The employer contact path and instructions are projected separately. Verification covers service notice availability. External delivery is a separate operation.
