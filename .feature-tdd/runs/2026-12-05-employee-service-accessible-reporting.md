# Request an accessible way to report

The scenario initially failed with `Needs implementation`. A linked employee can find a designated reporting contact and send a plain-text message through the service with the contact ID and message alone. The designated contact can discover the report in their triage list.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Request an accessible way to report' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 174 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 161 scenarios with placeholder steps out of 335 total, down from 162.

## Scoped Vette review

Approved for service-level channel discovery, submission, and triage in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Discovery and submission use the same employee-link and contact-designation predicates. The reporting route requires an organization to designate a contact and the acceptance test verifies the unavailable state before designation.
- The report stores the message and designated recipient in one insert. The application checks both the recipient and triage permission. The table uses forced organization isolation and the test covers both permission and organization boundaries.
- Verification covers service operations. The tested alternative accepts plain text and takes no standard-form fields.
