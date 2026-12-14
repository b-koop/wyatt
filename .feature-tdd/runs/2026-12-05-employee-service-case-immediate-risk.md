# Escalate a concern that indicates immediate risk

The scenario initially failed with `Needs implementation`. An assigned case handler can send the urgent risk and location to the existing designated responder inbox. The alert retains an internal case link and the actor who sent it. The responder inbox shows only the alert details.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Escalate a concern that indicates immediate risk' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 182 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 153 scenarios with placeholder steps out of 335 total, down from 154.

## Scoped Vette review

Approved for service-level escalation and restricted case access in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Escalation requires both triage permission and active assignment. It locks the case while checking assignment and recording the alert. The composite foreign key and existing row isolation scope the case link to its organization.
- The designated responder sees the alert in the same service clock instant. Acceptance verifies the exact alert fields and denies the responder access to the case itself, even with triage permission.
- Verification covers delivery to the service inbox. The handler selects the minimum information needed for the response.
