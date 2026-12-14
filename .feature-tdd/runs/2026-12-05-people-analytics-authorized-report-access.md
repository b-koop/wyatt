# Give report access only for an authorized work purpose

The scenario first failed with `Needs implementation`. A reviewer can resolve a request for employee assignment report detail. To grant it, the request must concern an existing profile in the active organization, the requester must hold the assignment-detail permission at submission, and the purpose must be assignment review. A grant permits a separate read of the job title and work location. The read checks the current permission and binds the grant to the requester and profile.

```sh
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
pnpm api:check
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Give report access only for an authorized work purpose' --repeat-each=2 --retries=0
```

Both type checks, all 42 workforce package tests, and both focused runs passed. The API contract check passed. Two consecutive service regression runs each passed all 273 implemented scenarios with retries disabled. BDD generation counted 62 of 335 scenarios with placeholder steps, down from 63.

## Scoped Vette review

Approved in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. Scope covered assignment-detail disclosure, request and review permissions, decision persistence, and acceptance coverage.

- Request submission returns the same result regardless of whether the profile exists. The assigned review boundary is the active organization and the dedicated reviewer permission. The requester cannot authorize their own request.
- Database row policy and organization joins constrain reads. Pending and denied requests, mismatched principals, and callers without the detail permission receive no report fields.
- A conditional update records the reviewer, time, and outcome together. A repeated review leaves the original audit fields intact. The test retrieves both granted and denied decisions in later service calls.
