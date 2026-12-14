# Transfer an approved record under an active permission

The scenario initially failed at a placeholder. The workflow service now sends an allowlisted copy of the approved request to the authorized recipient's durable inbox and exposes a metadata-only transfer result to both participants.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Transfer an approved record under an active permission' --repeat-each=2 --retries=0
```

The generated service suite contains 108 implemented scenarios and 227 with placeholder steps.
The first implemented run caught a reserved SQL alias. After correcting the alias, both targeted runs and both 108-case service runs passed with retries disabled. The service type check and all 11 workflow package tests passed.

## Scoped Vette review

Approved for transfer into the application's tenant-scoped recipient inbox. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Transfer creation checks the existing approval decision, the recipient identity, and the receiving party's authorization window in the same insert. The scenario rejects a pending request, an unauthorized recipient, and authorization exactly at expiry.
- A unique source-recipient key prevents repeat delivery. The scenario verifies that a repeat fails and that only the permitted recipient can read the inbox copy.
- Status reads require participant access and a separate permission. The exact response assertion allows only the identifier, send time, and acknowledgement status. The recipient payload contains only the request reference, business area, and description.
- The successful send is durable within the application and awaits acknowledgement. External transport, acknowledgement processing, and recovery require separate coverage.
