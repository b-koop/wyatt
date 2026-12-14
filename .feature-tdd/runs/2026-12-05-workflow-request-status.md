# Track a request awaiting a decision

The scenario started with a placeholder failure. It now tracks a business request through a configured approval policy, a request for more information, the requester's response, and the final approval decision.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Track a request awaiting a decision' --repeat-each=2 --retries=0
```

The generated service suite contains 104 implemented scenarios and 231 with placeholder steps.
Both targeted runs and both 104-case service runs passed with retries disabled. The service type check and all 11 workflow package tests passed.

## Scoped Vette review

Approved for requester status tracking and recording the question and response through the workflow service. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Business request approval can start only for the requester who owns the subject. Only an actionable assigned approver can ask for information, and only the requester can answer. The scenario checks unassigned reviewer and non-owner denials.
- The existing approval lock serializes opening questions, recording responses, and recording decisions. A partial unique index permits one unanswered question at a time. An unanswered question blocks the decision.
- The requester reads the awaiting-decision or completed status, outcome, and any open question without receiving internal approval reasons or assignments. The scenario verifies pending, open-question, answered, and completed states.
- The workflow stores the response. Reviewer presentation of that response and additional information disclosure rules require separate coverage.
