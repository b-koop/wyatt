# Approve a complete purchase request

The service scenario in `e2e/features/procurement-and-supply-chain/approver.feature` initially failed with `Needs implementation`. The focused scenario then passed twice against PostgreSQL with retries disabled. Its regression coverage checks that the approval actor and timestamp persist and that uncosted, unauthorized, self-approved, and repeated attempts cannot approve or rewrite a request.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Approve a complete purchase request' --repeat-each=2 --retries=0
```

Regenerating the service suite counted 335 cases. The number referencing a placeholder dropped from 268 to 267, leaving 68 implemented cases. Procurement and service type checks and all 11 procurement package tests passed.
All 68 implemented scenarios passed twice with retries disabled, in 17.8 s and 17.5 s.

## Scoped Vette review

Approved for the complete-request scenario. The service requires an already-authorized user principal with purchasing approval permission. The guarded update sets the state and audit fields atomically, excludes the requester, and leaves prior unauthorized commitments in review. The migration preserves existing pending requests with no cost estimate, while an estimate is required for approval. The database applies organization row-level security and checks the persisted approval state. This scenario records approval for order preparation. The threshold and delegation rules that grant the approval permission remain organization policy inputs.
