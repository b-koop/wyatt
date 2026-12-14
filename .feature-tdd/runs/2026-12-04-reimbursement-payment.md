# Review a rejected reimbursement payment

The scenario initially failed at a placeholder. It now takes an expense claim through the existing workflow approval and its decision event, then records and reads a rejected payment result through the finance service.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review a rejected reimbursement payment' --repeat-each=2 --retries=0
```

Both targeted runs passed. The generated service suite contains 76 implemented scenarios and 259 with placeholder steps. Finance and service type checks passed, along with all 31 finance package tests.
All 76 implemented service cases passed on consecutive runs with retries disabled, in 14.4 s and 18.3 s.

## Scoped Vette review

Approved for recording and reviewing one rejected reimbursement payment at the service boundary. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The insert checks the latest claim decision in the same statement. Approval is terminal in the existing claim workflow. The scenario confirms a pending claim cannot acquire a rejected payment result and that payment rejection preserves claim approval.
- Payment recording and reading require separate permissions. The scenario verifies that the claimant cannot read the finance exception with claimant permissions.
- Organization-scoped foreign keys and row-level security isolate the records. A unique key preserves the first rejection on repeat submission, and only the payment status, reason, and recording time accompany the claim identifier in the review response.
- A finance actor supplies the rejected result. Provider delivery, retries, and successful payment accounting require separate acceptance coverage.
