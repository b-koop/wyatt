# Review contractor access at engagement end

The scenario originally failed with `Needs implementation`. The existing separation service exposes the local assignments released at the engagement cutoff and any outstanding credential removal. The administrator can see the reason for the delay and the person responsible for follow-up.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review contractor access at engagement end|End contractor access at the agreed end of engagement' --repeat-each=2 --retries=0
```

Both focused scenarios passed twice. Two consecutive service runs each passed all 237 implemented scenarios with retries disabled. Generation counted 98 of 335 scenarios with placeholder steps, down from 99.

## Scoped Vette review

Approved for reviewing removal at contractor engagement end in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The shared fixture provisions a real local entitlement and verifies its cutoff. The onboarding scenario checks the released assignment and outstanding credential removal in the service's inventory.
- The inventory remains scoped to the organization and access processor permission. Acceptance denies reads by the contractor and another organization.
- The scope covers identification of required removal and owner-tracked external credential follow-up.
