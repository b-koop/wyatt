# Resolve a routine workplace policy question

The scenario initially failed with `Needs implementation`. An authorized handler can record an answer or hand off a routine policy question to a configured business area. The employee can read the answer or next contact. Completion is derived from the stored outcome.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Resolve a routine workplace policy question' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workflow typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workflow test
```

Both focused runs passed. Two consecutive runs each passed all 178 implemented service scenarios with retries disabled. Both type checks and all 11 workflow tests passed. Generation found 157 scenarios with placeholder steps out of 335 total, down from 158.

## Scoped Vette review

Approved for service-level policy resolution and receipt in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The handler needs triage permission and cannot resolve their own request. The insert is limited to routine policy questions and a handoff must reference a configured business area within the same organization. The outcome table uses forced organization isolation.
- The database requires exactly one answer or handoff and accepts only one outcome per request. Acceptance verifies a rejected action leaves the request open, both valid actions complete the request, and a later action cannot overwrite the result.
- The employee receipt is restricted to the requester. The stored handoff is visible as the next contact in both the receipt and triage details. Verification covers service retrieval of that contact and the answer.
