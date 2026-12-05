# Review a proposed contractor renewal

The scenario initially failed at a `Needs implementation` step. A linked contractor can read a published renewal proposal with the current and proposed end dates. The view keeps continuation unconfirmed.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review a proposed contractor renewal' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 156 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 179 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for sharing and reading contractor renewal proposals in the service. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Publication requires a dedicated permission, the contractor agreement send approval gate, and an existing linked contractor. A review containing only an administrative reminder is ineligible for publication.
- The contractor view requires a publication and the matching account link in the same organization. The test checks unpublished, unlinked, and cross-organization reads and confirms that the contractor sees the two dates without the internal reminder.
- Publication and reads leave the recorded term in place. The scenario checks that a later administrative review still reports the original date and unconfirmed continuation. External delivery, accepting a renewal, and applying changes are outside the verified scope.
