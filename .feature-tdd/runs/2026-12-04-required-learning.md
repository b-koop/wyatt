# Track required learning

- Feature scenario: `e2e/features/performance-talent-learning/administrator.feature`, “Track required learning”.
- Red: the focused service scenario failed at its first Given with `Needs implementation`.
- Green: the unchanged Gherkin ran twice against PostgreSQL with retries disabled. Both runs passed.
- Regression check: all 66 service scenarios without recognized placeholders passed twice with retries disabled, in 16.8 s and 13.4 s.
- Regenerated service cases: 335 total. Cases using a placeholder fell from 270 to 269, and cases without a recognized placeholder rose from 65 to 66.
- Checks: talent and service type checks passed. All 40 talent package tests passed.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Track required learning' --repeat-each=2 --retries=0
```

The test creates a workspace and assigns one course to three worker principals through the service. It exercises real completion and access-barrier commands, checks each assignment by ID, and verifies that own-assignment read permission does not grant administrator review access.

## Scoped Vette review

Approved for this feature scenario. The read operation requires a user principal with `talent.learning.assignment.review`, runs within the organization transaction, and returns only assignment IDs, worker IDs, and statuses. A barrier matches the exact assignment and worker. Completion takes precedence over an unresolved barrier, and a previous completion cannot satisfy a later assignment when its completion date precedes the assignment's UTC date. The test covers both cases.

The review treats the group as workers assigned the same learning reference. The existing completion model records a date and learning reference, so it has no time within the completion day or explicit link to a particular repeat assignment. Completion recorded on the same UTC calendar day qualifies. The service-wide test and Vette gates remain open.
