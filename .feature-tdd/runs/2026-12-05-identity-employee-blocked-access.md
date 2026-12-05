# Challenge access that blocks assigned work

The scenario originally failed with `Needs implementation`. A linked employee submits an access conflict through the existing business-request operation and requests approval under the organization's configured workflow. The employee sees the review owner, pending decision, and any request for more information.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Challenge access that blocks assigned work' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 214 implemented scenarios with retries disabled. Generation counted 121 of 335 scenarios with placeholder steps, down from 122.

## Scoped Vette review

Approved in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. The review covers the acceptance path through the existing request and approval operations.

- The configured business route assigns a review owner. Acceptance checks the saved access-conflict description, owner, and pending decision status.
- The employee's receipt exposes a request for more information. A different account cannot read the receipt.
- The employee's entitlement list stays empty during submission and review. Shared approval fixture methods retain the original business-request test flow.
