# Report lost equipment

The scenario originally failed with `Needs implementation`. The linked employee now executes the existing lost-device service operations through the feature steps. The employee sees the support owner and incident status, and an authorized assessor records exposed access and information categories.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Report lost (assigned )?equipment' --repeat-each=2 --retries=0
```

The focused run passed both employee and contractor scenarios twice with retries disabled. Two consecutive service runs each passed all 213 implemented scenarios with retries disabled. Generation counted 122 of 335 scenarios with placeholder steps, down from 123.

## Scoped Vette review

Approved in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. The scope covers employee reporting and both employee and contractor acceptance paths through the shared service.

- Each scenario uses an assigned device, a configured support owner, and the corresponding worker's own account. The reporter sees the incident status, and a different account cannot read it.
- The exposed access must come from the worker's provisioned entitlements. An unauthorized reporter and an assessor attempting to include an unassigned entitlement are denied.
- A privileged assessor reads the exposure categories and the reporter's status view contains only status and ownership metadata. A cross-organization assessor cannot read the incident.
