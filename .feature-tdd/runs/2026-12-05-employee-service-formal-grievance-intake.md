# Submit a grievance with the information available

The scenario initially failed with `Needs implementation`. A linked employee can submit a formal grievance to an existing designated contact with a description and optional text evidence. The designated assessor can read both submissions. A submission without evidence remains awaiting assessment.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Submit a grievance with the information available' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 170 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 165 scenarios with placeholder steps out of 335 total, down from 166 before this change.

## Scoped Vette review

Approved for grievance intake and designated assessor access in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Submission finds a unique linked employee account and designation in the caller's organization. The service and database reject routing to the reporter. The insert stores the description and available evidence together.
- Assessment requires the dedicated permission and the exact designated account. The migration enforces organization row isolation. Acceptance checks deny access to a nondesignated manager, a contact without permission, and the designated account acting in another organization.
- Acceptance checks read both submissions from the database and confirm each awaits assessment. Evidence is limited to text at intake. Later evidence and assessment decisions are outside this scenario.
