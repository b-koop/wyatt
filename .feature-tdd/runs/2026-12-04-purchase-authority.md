# Reject a purchase outside the approver's authority

The service scenario in `e2e/features/procurement-and-supply-chain/approver.feature` initially failed with `Needs implementation`. Its focused rerun passed twice against PostgreSQL with retries disabled.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Reject a purchase outside the approver' --repeat-each=2 --retries=0
```

The 335 generated service cases now include 265 cases referencing implementation placeholders, down from 266. Procurement and service type checks and all 11 procurement package tests passed.
All 70 implemented scenarios passed twice with retries disabled, in 20.0 s and 18.3 s.

## Scoped Vette review

Approved for the delegated-authority scenario. A separate configuration permission establishes a per-approver limit in an organization and currency. At the exact limit, approval succeeds and this rejection does not. Above the limit, approval fails and an authorized rejection records the reason for the requester. The requester-read assertion also verifies that another worker cannot read it.

Approvals scoped by a configured limit use a matching currency and amount. Existing approvals with no configured limits retain the base approval-permission rule. Row-level security and guarded transitions constrain both decisions and prevent approval from rewriting a rejected request.
