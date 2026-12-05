# Review a proposed employee amendment

The scenario initially failed at a `Needs implementation` step. The employee can compare a shared amendment proposal with the recorded terms of their signed version. The proposal remains proposed and its effective timing and legal effect remain unresolved.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review a proposed employee amendment' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 166 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 169 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for preparing, sharing, and reviewing proposed employee amendments within the service. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Preparation requires its own permission and a version with a recorded signature. Sharing requires a separate permission and uses the employee agreement send approval gate with the amendment ID. The scenario verifies that approval of the original version leaves the amendment pending approval.
- The comparison uses the immutable existing terms and the separately stored proposal. Employee reads require a publication and a current account link matching the original signer within the organization.
- The test verifies that the published amendment does not alter the existing agreement terms or signature receipt. It covers unsigned, unpublished, unauthorized, unlinked, and cross-organization cases. Accepting or applying the amendment is outside the verified scope.
