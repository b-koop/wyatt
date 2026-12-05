# Prepare an agreement for a contractor engagement

The scenario originally failed with `Needs implementation`. It now uses the existing agreement drafting and publication operations to verify that a linked contractor can review the agreed parties, scope, and compensation while a response is pending.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Prepare an agreement for a contractor engagement' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 228 implemented scenarios with retries disabled. Generation counted 107 of 335 scenarios with placeholder steps, down from 108.

## Scoped Vette review

Approved for the contractor onboarding agreement acceptance path in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The scenario checks that only an authorized administrator can record the draft and confirms the saved terms match the agreed input.
- The linked contractor can read the terms after publication. Acceptance checks that the draft is hidden before publication and that the published terms remain unavailable to an unrelated account and another organization.
- The published agreement is awaiting the contractor's response. The view still shows the signature sequence and effective date as unknown.
