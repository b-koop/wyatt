# Resolve a duplicate or late transfer without silently duplicating work

The feature scenario initially failed at a `Needs implementation` step. The workflow now supports a separate business arrival deadline on the recipient's authorization. Delivery into the application's recipient inbox is the arrival event. An authorized recipient can explicitly reject a late arrival, and both participants can read that decision. Repeat delivery and repeat resolution leave the first recorded outcome intact.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Resolve a duplicate or late transfer' --repeat-each=2 --retries=0
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workflow test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 110 scenarios. All four runs used retries disabled. The service type check and all 11 workflow package tests passed. Generation found 110 implemented service scenarios and 225 scenarios with placeholder steps.

## Scoped Vette review

Approved for duplicate and late arrival reconciliation in the application's recipient inbox. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Tenant and recipient predicates bind the disposition to the original transfer and its authorization. The service rejects a sender attempting to record the recipient's decision, and both participant reads expose the decision without copying the record payload into the result.
- The database permits a single disposition per transfer. The acceptance scenario verifies that repeat sends and decisions preserve the original acknowledgement or rejection.
- A timely arrival remains acknowledgeable after the business deadline. The scenario rejects attempts to mark that arrival late or acknowledge an actually late delivery, and checks that the recorded rejection clears the outstanding item.
- The migration preserves existing receipts as acknowledged and leaves business deadlines optional for prior authorizations. Partner arrival timestamps and transport remain outside this review.
