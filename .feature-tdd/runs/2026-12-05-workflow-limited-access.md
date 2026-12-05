# See a privacy-safe explanation when access is limited

The scenario initially failed at a placeholder. A requester can now read the permitted request fields and see how to contact the configured intake owner for help when supplemental information is restricted.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'See a privacy-safe explanation when access is limited' --repeat-each=2 --retries=0
```

The generated service suite contains 106 implemented scenarios and 229 with placeholder steps. All three workflow requester scenarios now have implemented steps.
Both targeted runs and both 106-case service runs passed with retries disabled. The service type check and all 11 workflow package tests passed.

## Scoped Vette review

Approved for the requester-facing limited-access view. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Request ownership remains mandatory even with restricted-read permission. The scenario verifies that another user with both permissions receives no record.
- The supplemental information is stored separately and the requester query joins it only with restricted-read permission. The test verifies that the authorized requester receives the saved content and the limited requester receives none of it.
- The limited view exposes a fixed help message and the same intake owner already shown on the receipt. It excludes the restricted contents and their recording metadata.
