# Return a request that lacks decision-critical information

The scenario initially failed at a placeholder. It now exercises the existing workflow operation for an assigned approver to ask for missing information and verifies the requester's pending view.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Return a request that lacks decision-critical information' --repeat-each=2 --retries=0
```

The generated service suite contains 105 implemented scenarios and 230 with placeholder steps.
Both targeted runs and both 105-case service runs passed with retries disabled.

## Scoped Vette review

Approved for returning a request for information while the decision is pending. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- A blank question is rejected. The scenario verifies that asking again with an unanswered question fails and that the requester still sees the original question.
- The existing approval lock and open-question guard reject a decision while the question is outstanding. The requester sees the submitted request, active question, and awaiting-decision status.
- This change adds acceptance coverage for the persisted workflow and its requester-facing result.
