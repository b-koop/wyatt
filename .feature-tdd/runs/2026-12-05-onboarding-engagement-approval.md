# Route an engagement agreement for required approval

The scenario originally failed with `Needs implementation`. The administrator submits a contractor agreement draft through the existing approval service. The assigned approver can return it with an explanation or approve a revised draft. The existing agreement service enforces the configured approval gate before publication.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Route an engagement agreement for required approval' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 221 implemented scenarios with retries disabled. Generation counted 114 of 335 scenarios with placeholder steps, down from 115.

## Scoped Vette review

Approved for the existing policy, assignment, and publication workflow in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- A configured organization policy requires approval for publication. Acceptance denies submission without permission and denies a decision by an unassigned user.
- Publication stays blocked before submission, while a decision is pending, and after rejection. The requester can read the reason, and the linked contractor cannot view the rejected draft.
- The revised draft requires its own approval. Acceptance records the assigned approver's decision and confirms the contractor only receives the revised terms after publication.
