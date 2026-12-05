# Request access for an approved engagement

The original service scenario failed with `Needs implementation`. A contractor can submit a pending request for an entitlement within their approved engagement scope. The response shows the purpose from that scope and its end date.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Request access for an approved engagement' --repeat-each=2 --retries=0
pnpm --filter @wyatt/access typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/access test
```

Both focused runs passed with retries disabled. Two consecutive service runs each passed all 204 implemented scenarios with retries disabled. The access and service type checks and the access integration test passed. Generation counted 131 of 335 scenarios referencing placeholder steps, down from 132.

## Scoped Vette review

Approved in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. The scope covers defining authorized engagement access and submitting the pending request.

- The dedicated approval permission protects scope registration. The request matches the authenticated contractor, organization, entitlement, approval time, and exclusive end time. Acceptance exercises another account, another organization, an out-of-scope entitlement, and the precise end time.
- The insert uses the matched scope in the same statement. Tenant row-level security and a composite foreign key protect scope ownership. The unique request key keeps repeat submissions idempotent.
- The response displays the approved work purpose and pending decision status. The acceptance test confirms that submission leaves the contractor's active entitlements empty.
