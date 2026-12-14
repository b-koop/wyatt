# Send the approved version to the named employee

The scenario initially failed at a `Needs implementation` step. An authorized administrator can prepare a reviewed agreement for signature after workflow approval of that version. The service matches the named employee profile, resolves the linked signer, and returns the immutable agreement ID with a pending signature status.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Send the approved version to the named employee' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 161 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 174 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for sending an approved employee agreement within the service and preparing its signature request. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The operation requires publication permission, explicit workflow approval for the agreement ID, and a reviewed version belonging to the named employee. The test exercises a pending approval, an unapproved version ID, and a mismatched recipient.
- Publication, progress initialization, and signature request creation use the same database statement. The signature request is keyed by agreement ID within the organization. Repeated send returns the same signer and agreement ID.
- Only the linked employee can see the published terms. The receipt describes an awaiting signature status and leaves legal effect for assessment. External delivery and signature capture are outside the verified scope.
