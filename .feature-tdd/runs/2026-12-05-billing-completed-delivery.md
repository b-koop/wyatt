# Hand off a completed delivery for billing review

The focused service test first failed because the finance operation was unregistered. The delivery team can now record a completion and send its order terms and evidence reference for billing review. Billing receives a pending delivery-completion record. The handoff creates no invoice or payment.

```sh
pnpm --filter @wyatt/finance typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/finance test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Hand off a completed delivery for billing review' --repeat-each=2 --retries=0
node scripts/run-service-e2e.mjs
```

Both package type checks, all 31 finance package tests, and both focused runs passed. Two consecutive service regression runs each passed all 280 runnable scenarios with retries disabled. BDD generation counted 55 placeholder-backed scenarios and 13 drafts with missing steps out of 348 generated service scenarios.

## Scoped Vette review

Approved in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. The review covered the service operations, permissions, migration, record visibility, and retry behavior.

- The service uses separate capabilities for recording, submitting, and reviewing. The acceptance test denies a billing user's writes, a delivery user's billing read, and a cross-organization read.
- The completion and the handoff use append-only records, forced organization RLS, and a composite foreign key. Only submitted completions are available for billing review.
- The unique handoff key preserves the original submitter and time on retry. A conflicting completion submission cannot overwrite the terms or evidence.
- This service scenario receives an order reference, terms, and completion evidence from an authorized delivery user. Order fulfillment and billing screens have separate coverage.
