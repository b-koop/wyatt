# Identify an expired offer

The scenario initially failed at a `Needs implementation` step. An agreement draft can now carry a stated response deadline. The linked employee's published view reports whether the deadline has passed alongside the recorded response status.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Identify an expired offer' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 165 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 170 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for displaying the stated offer deadline and recorded response independently. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The optional deadline belongs to the immutable draft version. The linked-employee read uses the existing publication and account checks. Agreement records without a deadline preserve their existing response shape.
- The service treats the stated UTC calendar date as inclusive. The scenario checks the last millisecond of that date and the start of the following day, and verifies that an unlinked caller cannot read the offer.
- Looking at a past deadline leaves the recorded response and progress revision intact. The service reports elapsed time only. Legal effect and any restrictions on post-deadline responses are outside the verified scope.
