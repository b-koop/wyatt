# Return a request with insufficient evidence

The service scenario in `e2e/features/procurement-and-supply-chain/approver.feature` initially failed with `Needs implementation`. Its focused rerun passed twice against PostgreSQL with retries disabled.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Return a request with insufficient evidence' --repeat-each=2 --retries=0
```

The 335 generated service cases now contain 266 cases with implementation placeholders, down from 267. The 69 remaining cases exercise implemented behavior. Procurement and service type checks and all 11 procurement package tests passed.
All 69 implemented service scenarios passed twice with retries disabled, in 17.8 s and 18.4 s.

## Scoped Vette review

Approved for recording a clarification. An authorized reviewer returns a pending request with the stated missing specification. A separate requester-owned read verifies the persisted reason, and another worker cannot read it even with own-request read permission. The guarded transition also prevents approval of a returned record. PostgreSQL checks the returned state and audit fields and preserves the previous approval rules for existing rows. The missing specification is identified by the reviewer. The service records and shares that clarification through the scoped requester view.
