# Route a disputed source record for correction

The scenario first failed with `Needs implementation`. A linked employee submits an occupation correction through the existing profile workflow. The review identifies the employee-profile owner by the correction permission and returns the pending request references. The occupation report flags unresolved source disputes without including the worker's identity, request reference, or proposed correction. Once the owner resolves the request, a fresh report shows the corrected measure and clears the flag.

```sh
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Route a disputed source record for correction' --repeat-each=2 --retries=0
```

Both type checks, all 42 workforce package tests, and both focused runs passed. Two consecutive service regression runs each passed all 274 implemented scenarios with retries disabled. BDD generation counted 61 of 335 scenarios with placeholder steps, down from 62.

## Scoped Vette review

Approved in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. Scope covered source correction authorization, dispute references, and occupation report disclosure.

- The worker uses the existing linked-profile correction path. Review requires the source-record correction permission in the active organization. The acceptance test checks an unauthorized reviewer and an authorized reviewer in a different organization.
- Occupation counts and the review flag come from the same SQL statement and organization. Unrelated profile corrections do not flag the occupation report. The test checks the open flag, correction outcome, and refreshed report.
- The route identifies the correction owner by role permission. Personnel assignment continues through the existing correction workflow.
