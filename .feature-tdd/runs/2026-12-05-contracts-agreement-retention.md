# Review an agreement subject to a retention limit

The scenario initially failed at a `Needs implementation` step. A records administrator can configure a document's policy reference, review date, and recorded preservation requirement. Once the review date arrives, the service identifies the document for a disposition decision. Legal hold assessment and deletion authorization remain separate decisions.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review an agreement subject to a retention limit' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 151 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 184 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for configuring and reading an agreement retention review. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Separate permissions govern scheduling and review. Organization-scoped queries, a composite foreign key, and forced row-level security tie the policy record to its document. The scenario covers unauthorized scheduling and review and a cross-organization review.
- The review compares the configured date with the current UTC date. The test verifies that tomorrow is too early and that a review is due on the configured date.
- The response returns preservation metadata without document content and indicates that hold assessment and deletion authorization are still needed. The service test confirms the document remains readable with its own permission. Determining legal obligations and executing disposition are outside the verified scope.
