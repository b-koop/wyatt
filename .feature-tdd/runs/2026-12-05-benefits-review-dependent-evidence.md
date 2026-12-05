# Review dependent evidence

The scenario initially failed at a `Needs implementation` step. The acceptance coverage exercises the existing workforce review operations. An authorized reviewer sees the declaration and governing evidence requirement, can issue a specific request for more information, and can verify the status shown to the employee.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review dependent evidence' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 139 scenarios. All four runs used retries disabled. Both type checks and all 42 workforce tests passed, including PostgreSQL tests. Generation found 139 implemented service scenarios and 196 scenarios with placeholder steps.

## Scoped Vette review

Approved for service review of dependent declarations. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The test reads the stored declaration and plan requirement using an authorized reviewer. It denies access to the same evidence ID without permission and from a different organization even with the permission.
- A blank follow-up request is rejected. The test verifies the employee sees the exact request for more information and that a repeat review cannot replace the first. The employee projection carries review status and reason while coverage remains unconfirmed.
- The scenario reuses the existing reviewer operations. The changes cover feature steps and shared test setup.
