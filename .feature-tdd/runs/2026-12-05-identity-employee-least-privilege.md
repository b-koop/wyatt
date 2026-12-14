# Request least-privilege access for a new role

The scenario originally failed with `Needs implementation`. An authorized start can include an assigned role with entitlement-level purposes. The employee can request matching access, see the configured purpose and approval status, and receive access through the existing approval and start-date rules.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Request least-privilege access for a new role' --repeat-each=2 --retries=0
pnpm --filter @wyatt/access typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/access test
```

Both focused runs passed. Two consecutive service runs with retries disabled each passed all 210 implemented scenarios. Both type checks and the access integration test passed. Generation counted 125 of 335 scenarios with placeholder steps, down from 126.

## Scoped Vette review

Approved in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. The scope covers assigned onboarding roles, their request rules, and the existing approval and provisioning flow.

- Existing start authorization permission protects the immutable role assignment. Role name, item uniqueness, and each stated work purpose are validated. Tenant row-level security protects the approved start and its role.
- Employee requests derive the subject from the signed-in principal. An assigned role constrains both employee and delegated requests. Acceptance checks both out-of-role paths and a cross-organization request.
- Pending requests expose the purpose and status without granting the entitlement. Acceptance verifies that only an independently approved item appears after provisioning. Older start records without a role continue to support delegated requests.
