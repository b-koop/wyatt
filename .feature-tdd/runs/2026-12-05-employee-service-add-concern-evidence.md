# Add evidence after raising a concern

The scenario initially failed with `Needs implementation`. The employee can send a follow-up message to the designated contact on an open manager concern. The service appends the message as case evidence and returns a receipt with the original concern ID, the evidence ID, and receipt time.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Add evidence after raising a concern' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 171 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 164 scenarios with placeholder steps out of 335 total, down from 165.

## Scoped Vette review

Approved for adding and reading follow-up messages on existing manager concerns in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The append resolves the case and its reporter in one database statement. Forced organization isolation and a composite foreign key tie evidence to its parent case. The service test rejects a different reporter and a different organization before checking the stored message.
- Triage retains the existing role and designated-contact checks. The test reads the evidence through the designated contact and confirms the manager cannot read it. The employee receipt identifies the stored evidence and the original case.
- Repeated submissions create distinct evidence records. The service accepts text messages up to 4,000 characters.
