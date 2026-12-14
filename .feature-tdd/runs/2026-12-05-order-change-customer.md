# Request an order change

The customer scenario first failed at an unimplemented step. Its new steps use the existing commerce service to request a delivery-date change on a confirmed order awaiting fulfillment. The customer receives the submission receipt with a pending-review status. Reading the order still returns the original delivery date and accepted terms. The order owner's review shows the proposed date in the pending request alongside the original order.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Request an order change|Request a change to an accepted order' --repeat-each=2 --retries=0
node scripts/run-service-e2e.mjs
```

Both focused scenarios passed twice with retries disabled. Two consecutive service regression runs each passed all 287 runnable scenarios. The suite still contains 48 placeholder-backed scenarios and 13 drafts with missing steps.

## Scoped Vette review

Approved in self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. The scope was the customer scenario and the existing service operations it exercises.

- The scenario checks the actual result returned to the customer and reads the confirmed order after submission. The pending date is distinct from the original commitment in the owner's review.
- The new scenario shares its order setup with the sales scenario. Generating and running both verifies their step registrations and exercises the same workspace and principal boundaries.
- Applying an approved change is covered by a separate fulfillment scenario that remains pending.

## Hosted verification

Two hosted runs of PR #5 head `8377732c82a5655405561a971e88b2505e1b555e` passed build and unit checks, all 19 browser scenarios, and all 287 runnable service scenarios.

- [Pull request run and artifacts](https://github.com/nivoset/wyatt/actions/runs/47532346365)
- [Push run and artifacts](https://github.com/nivoset/wyatt/actions/runs/47532340849)
