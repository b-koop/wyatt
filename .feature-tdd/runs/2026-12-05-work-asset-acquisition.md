# Record work asset acquisition alongside custody

The scenario initially failed at a placeholder. It now records an acquired work asset through the finance service and reads its accounting classification and assigned custodian together.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Record work asset acquisition alongside custody' --repeat-each=2 --retries=0
```

The generated service suite contains 81 implemented scenarios and 254 with placeholder steps. All 18 generated finance-and-spend scenarios now have implemented steps.
Both targeted runs and both consecutive 81-case service runs passed with retries disabled. Finance and service type checks and all 31 finance package tests passed.

## Scoped Vette review

Approved for recording a work asset and its initial custody assignment at the service boundary. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Recording and reading use separate permissions. The scenario verifies both denials and checks that a missing custodian is rejected.
- Acquisition, classification, and custody are stored together. The database enforces organization-scoped access and a unique asset reference. The scenario attempts to submit the same reference with another custodian and verifies that the original assignment is still returned.
- The organization supplies its classification and custodian reference. Custody transfers and validation against a separate asset or custodian directory require separate coverage.
