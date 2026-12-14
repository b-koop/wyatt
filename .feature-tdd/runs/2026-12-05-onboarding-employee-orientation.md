# Assign role-relevant orientation

The scenario originally failed with `Needs implementation`. An administrator selects two orientation activities for a linked employee's recorded workforce role, then uses the existing learning assignment flow. The employee can read the activity references, purposes, assigning administrator, and completion dates.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Assign role-relevant orientation' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 219 implemented scenarios with retries disabled. Generation counted 116 of 335 scenarios with placeholder steps, down from 117.

## Scoped Vette review

Approved for the service-level orientation assignment and employee retrieval scenario in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The fixture verifies that the linked employee can read the workforce role used to select the activities. Creation requires the learning assignment permission, and acceptance denies employee self-assignment.
- The employee reads only their assignments. Acceptance verifies both activities and their distinct purposes and due dates, identifies the assigning administrator, and checks visibility from another account and another organization.
