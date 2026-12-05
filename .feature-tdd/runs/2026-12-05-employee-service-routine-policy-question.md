# Ask a routine workplace policy question

The scenario initially failed at a `Needs implementation` step. An employee can submit a workplace policy question using a configured business request route and see where to expect a response in the request receipt. Staff with the dedicated permission can retrieve the question for triage by request ID.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Ask a routine workplace policy question' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workflow typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workflow test
```

Both focused runs passed. Two consecutive runs each passed all 168 implemented service scenarios with retries disabled. Both type checks and all 11 workflow tests passed. Generation found 167 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for routine policy question intake and triage retrieval. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Submitting uses the existing organization route and rejects an unavailable contact. The submitter can read the receipt and configured response contact. Another account cannot read that receipt through the owner operation.
- Triage requires a dedicated permission and is limited to the routine workplace policy category in the caller's organization. The query returns the question and routing metadata. It omits supporting information and requester identifiers. The scenario checks unauthorized, cross-organization, and other-category reads.
- The verified path covers receipt, contact visibility, and retrieval for triage. Sending a response is outside the verified scope.
