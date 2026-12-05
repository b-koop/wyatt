# Review a proposed employee agreement correction

The scenario initially failed at a `Needs implementation` step. A correction proposal records the affected terms and the draft and replacement values supplied by the proposer. The reviewer sees both values alongside the unknown approval requirement, signature requirement, and effective timing.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review a proposed employee agreement correction' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 147 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 188 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for recording and reading employee agreement correction proposals. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Proposing and reading require dedicated permissions. The foreign key, row policy, and query filters keep each proposal in the agreement's organization. The scenario checks unauthorized reads and writes, an unknown agreement, and a cross-organization read.
- The service validates affected terms before persisting them. It rejects duplicate term names and entries with identical draft and proposed values. The scenario checks duplicate rejection and reads back two distinct changes.
- The proposal is recorded separately from the agreement's progress. The scenario checks that its revision and statuses remain intact, and that approval, signature, and effective timing stay unknown.
