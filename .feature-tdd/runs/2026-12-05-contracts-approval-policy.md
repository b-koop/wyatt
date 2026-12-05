# Check whether an approval policy applies

The scenario initially failed at a `Needs implementation` step. An authorized administrator can check whether the organization has configured an approval policy for sending a contractor agreement. The response reports whether review is required by that configuration and identifies its source.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Check whether an approval policy applies' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workflow typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workflow test
```

Both focused runs passed. Two consecutive runs each passed all 146 implemented service scenarios with retries disabled. Workflow and service type checks and all 11 workflow tests passed. The workflow package now uses a package-local TypeScript configuration like the neighboring modules. Generation found 189 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for checking the organization's configured contractor agreement approval policy. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- A dedicated permission gates the read. The lookup uses a fixed contractor agreement action and the caller's organization. The test checks that an employee agreement policy and a contractor policy configured in another organization do not apply.
- The operation checks policy presence through the same repository lookup as the workflow approval gate. The scenario verifies the explicit absent-policy response and that checking leaves the draft without an approval request.
- The result reports organizational configuration only. Draft persistence, sending, and legal requirements are outside the verified scope.
