# Review an agreement before renewal

The scenario initially failed at a `Needs implementation` step. The service records an end date for an employee agreement or a contractor engagement. A renewal review records a proposed end date and reminder date separately. The result exposes the original end date and indicates that continuation is unconfirmed.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review an agreement before renewal' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 148 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 187 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for recording stated end dates and creating administrative renewal reviews. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Separate permissions protect term recording and renewal review. Organization filters, forced row-level security, and foreign keys tie each review to its recorded term. The service test rejects unauthorized and cross-organization review attempts.
- Date validation rejects nonexistent calendar dates. The review inserts a separate row and the app role has insert and select grants on both tables.
- The test records a proposal against an employee agreement and checks reminder-only reviews for both worker types. The original end date is preserved in each result. Reminder delivery and renewal execution are outside the verified scope.
