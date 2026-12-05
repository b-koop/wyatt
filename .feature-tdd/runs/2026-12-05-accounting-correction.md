# Correct a posted accounting entry

The scenario initially failed at a placeholder. It now records an original posting and a subsequent correction through the finance service. Reading the history returns both values, the correction reason, the policy reference, and both approval references.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Correct a posted accounting entry' --repeat-each=2 --retries=0
```

The generated service suite contains 79 implemented scenarios and 256 with placeholder steps.
Both targeted runs and both consecutive 79-case service runs passed with retries disabled. Finance and service type checks and all 31 finance package tests passed.

## Scoped Vette review

Approved for recording and reviewing an amount correction to a previously posted entry. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Distinct service permissions govern original entry recording, correction recording, and history reads. The scenario checks that original-entry authority alone cannot record the correction.
- The original and correction are separate insert-only records. A tenant-scoped foreign key and row-level security keep them together in the same organization. The database rejects a second correction for the same entry and the service rejects an unchanged amount.
- The acceptance test checks the original amount and approval reference after the correction, and checks the corrected amount, reason, policy reference, and correction approval reference.
- Finance supplies the policy and approval references for a correction authorized under its own process. The scenario records those references for review. Ledger execution, independent verification of the approval, and multiple corrections require separate coverage.
