# Remind a worker about outstanding tasks

The scenario originally failed with `Needs implementation`. An authorized administrator sends an in-app reminder listing the worker's outstanding onboarding actions. The send receipt identifies the recipient and confirms availability in the worker's own reminders.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Remind a worker about outstanding tasks' --repeat-each=2 --retries=0
pnpm --filter @wyatt/onboarding typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/onboarding test
```

Both focused runs passed. Two consecutive service runs each passed all 223 implemented scenarios with retries disabled. Both type checks and all 33 onboarding package tests passed. Generation counted 112 of 335 scenarios with placeholder steps, down from 113.

## Scoped Vette review

Approved for authorized in-app delivery and recipient confirmation in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Sending requires the contact permission and a prepared employee plan in the same organization. Acceptance checks an unauthorized sender and a different organization.
- The insert snapshots only outstanding actions at the send time. Acceptance excludes a completed action and rejects a new reminder once the remaining action is complete.
- A caller-supplied reminder ID and organization key protect against duplicate delivery. The original sender can retry for the same recipient, and acceptance verifies the recipient sees a single reminder while another account sees none.
