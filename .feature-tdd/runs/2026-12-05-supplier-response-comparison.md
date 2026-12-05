# Compare supplier responses against a stated requirement

The scenario initially failed at a placeholder. It now records the request for quotation, stated requirement, criteria, each supplier's response and evidence, and the buyer's reasoned recommendation. A fresh read returns the full evaluation.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Compare supplier responses against a stated requirement' --repeat-each=2 --retries=0
```

The generated service suite contains 88 implemented scenarios and 247 with placeholder steps.
Both targeted runs and both 88-case service runs passed with retries disabled. Procurement and service type checks and all 11 procurement package tests passed.

## Scoped Vette review

Approved for recording and reading a buyer's evaluation of supplied responses against supplied published criteria. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Every response requires one evidence-backed finding per distinct criterion. The service requires at least two distinct suppliers and response references. The scenario rejects an incomplete assessment and a recommendation for a supplier outside the evaluation.
- Recording and reading require distinct permissions. The scenario checks that a reader cannot submit an evaluation. The saved record is isolated by organization and row-level security.
- The database rejects a second submission using the same evaluation reference. The scenario attempts to change the recommendation through a repeat submission and verifies that the original evaluation remains readable.
- The buyer supplies the published criteria, evidence references, findings, and recommendation. Quotation publishing, evidence collection, and supplier award decisions require separate coverage.
