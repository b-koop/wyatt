# Review notice ending a contractor engagement

The scenario initially failed at a `Needs implementation` step. A linked contractor can review notice text published against a termination proposal. The view shows the recorded and proposed end dates and identifies notice, payment, and dispute rights as requiring assessment.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review notice ending a contractor engagement' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 157 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 178 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for in-service publication and contractor review of a proposed ending notice. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Publication requires dedicated permission and a linked contractor. The read checks the publication, organization, and recipient account link. The service test covers unpublished, unlinked, and cross-organization requests.
- Notice text is stored separately from the internal proposal reason. The exact response confirms that only contractor-facing text and the relevant dates are exposed. A repeated publication cannot replace the original notice text.
- The internal proposal still reads as proposed after publication. This review covers service visibility. Legal determination, dispatch outside the service, and execution of notice, payment, or dispute procedures are outside the verified scope.
