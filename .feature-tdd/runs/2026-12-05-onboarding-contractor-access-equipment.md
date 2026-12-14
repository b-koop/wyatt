# Confirm access or equipment needed for the engagement

The scenario originally failed with `Needs implementation`. The existing start-onboarding operation returns the organization's configured tasks to the contractor. The acceptance path verifies that the instructions identify the approved workspace access and the laptop still awaiting handoff, with a responsible contact for each.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Confirm access or equipment needed for the engagement' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 234 implemented scenarios with retries disabled. Generation counted 101 of 335 scenarios with placeholder steps, down from 102.

## Scoped Vette review

Approved for identification of configured arrangements in the contractor's start instructions in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The normal contractor start operation reads the workspace's configured tasks. The test asserts the exact returned names, purposes, owner names, and initial statuses.
- Scenario coverage is the identification path. The service displays configured arrangements and the outstanding equipment handoff.
