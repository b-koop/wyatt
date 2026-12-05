# Sign an employment agreement

The onboarding scenario originally failed with `Needs implementation`. It now exercises the existing agreements service with a linked employee who reviews the approved version, signs it, and reads the persisted signature status.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Sign an employment agreement' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 240 implemented scenarios with retries disabled. Generation counted 95 of 335 scenarios with placeholder steps, down from 96.

## Scoped Vette review

Approved for the linked employee signature flow in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The employee reads the approved agreement terms before signing. The acceptance test checks that a signature receipt is absent before the employee acts.
- Signing and receipt retrieval are separate service calls. The retrieved receipt includes the agreement, signer, signature name, signing date, and signed status.
- The acceptance test verifies that an unlinked account cannot retrieve the receipt. The existing agreement scenario covers further signing access and retry cases.
