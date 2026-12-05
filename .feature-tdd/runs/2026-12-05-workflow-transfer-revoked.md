# Stop a transfer after permission is revoked

The scenario initially failed at a `Needs implementation` step. An access reviewer can revoke the recipient's grant. Business approval recorded after that revocation cannot enable delivery. The responsible participants can read a metadata-only transfer block with the reviewer identity and revocation time.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Stop a transfer after permission is revoked' --repeat-each=2 --retries=0
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workflow test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 112 scenarios. All four runs used retries disabled. The service type check and all 11 workflow tests passed. Generation found 112 implemented service scenarios and 223 scenarios with placeholder steps.

## Scoped Vette review

Approved for revoking a grant before delivery into the application's inbox. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Revocation requires a dedicated permission. The block read checks organization and participant identity, and the exact response contains the reason, revocation time, and acting reviewer identity. The scenario also verifies the denial for an unrelated user holding the read permission.
- Revocations are insert-only and scoped to the grant. Send checks that there is no recorded revocation. Both commands take the same grant-specific transaction lock before reading the current grant state. This ordering was reviewed in code, and the acceptance runs verify the committed-revocation path.
- A repeated authorization cannot replace a revoked grant. The scenario verifies that approval and retry leave the block in force. The scope is a pending transfer, with existing successful deliveries retaining their own result.
