# Review an approved supplier invoice before posting it

The scenario started with a `Needs implementation` failure and passed twice through the finance service after implementation.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review an approved supplier invoice before posting it' --repeat-each=2 --retries=0
```

The 335 generated service scenarios now include 77 implemented scenarios and 258 with placeholder steps.
All 77 implemented service cases passed on consecutive runs with retries disabled. Finance and service type checks passed, along with all 31 finance package tests.

## Scoped Vette review

Approved for recording an existing supplier invoice approval and attaching its accounting treatment at the service boundary. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Separate permissions govern the approval record, the accounting write, and the accounting read. The scenario checks that approval authority alone cannot record the accounting treatment.
- An organization-scoped foreign key requires an existing approved invoice. Row-level security scopes both records to the same organization.
- Insert-only access and unique keys prevent duplicate invoice approvals for a supplier reference and prevent an accounting record from being overwritten. The scenario verifies a repeat accounting submission and reads back the original approval reference alongside the persisted account code.
- The approval recorder supplies the reference to the organization's completed review. The accounting record stores the supplied classification. Accounting policy validation and ledger posting require separate coverage.
