# Route a concern about another manager

The scenario initially failed with `Needs implementation`. A manager with routing permission can forward a concern for the employee to a designated contact outside the implicated manager's recorded reporting line. The employee can retrieve the follow-up contact from the concern receipt. Case triage belongs to the designated contact.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Route a concern about another manager' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 175 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 160 scenarios with placeholder steps out of 335 total, down from 161.

## Scoped Vette review

Approved for service routing, employee receipt, and designated-contact triage in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The route records the employee, implicated manager, receiving manager, and contact separately. The application rejects overlapping roles, and the database enforces the separation on stored routed rows. Existing organization isolation and foreign keys apply.
- The route compares the contact and implicated manager through recorded profile-account links in both directions. The acceptance scenario rejects a designated account in that reporting line. Organizations are responsible for maintaining those links and designations.
- The employee receipt provides the follow-up name and account reference. Triage requires both permission and the designated account. The acceptance scenario verifies the forwarding manager is denied access even when they hold triage permission. Delivery is verified through service reads using the routed concern ID.
