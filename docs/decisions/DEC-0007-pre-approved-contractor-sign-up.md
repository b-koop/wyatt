# DEC-0007: Start contractor sign-up with a pre-approved organization

Status: accepted MVP scope assumption; operational representation open
Authority: human
Decision owner: human
Recorded: 2026-10-24
Affected: [ONBOARDING-001 and ONBOARDING-002](../../e2e/features/onboarding/contractor.feature), [MVP vertical slice](../../e2e/features/README.md)
Supersedes: none
Superseded by: none

## Context and constraints

The first requested vertical slice is U.S. contractor sign-up. The open scope question was whether Wyatt should handle contractor-engagement approval or begin only after approval outside Wyatt. The user directed that the first slice assume an organization is “pre-approved to sign up contractors.”

## Authority and user evidence

User instruction: “lets say it is a pre approved to sign up contractors”. This is treated as the scope choice that the organization is already pre-approved for contractor sign-up when the MVP flow begins.

## Candidates considered

| ID | Candidate | Disposition | Evidence and assessments |
| --- | --- | --- | --- |
| DEC-0007-A | Include organization approval to use contractor sign-up in Wyatt's first slice. | Not chosen for MVP | Adds an organization review and approval workflow before an organization can onboard contractors. |
| DEC-0007-B | Start with an organization already pre-approved to sign up U.S. contractors; leave how it obtained approval outside the slice. | Chosen | Explicit user direction. |

## Agent assessments

No independent assessments requested; this is a user-selected scope boundary.

## Product recommendation

Treat organization pre-approval as an existing setup condition for the first vertical slice. Do not infer that every individual engagement has a separate approval, or that the pre-approval mechanism itself has been specified.

## Chosen option and rationale

Chosen: **DEC-0007-B**, by the human on 2026-10-24. The MVP begins with an organization already pre-approved to sign up U.S. contractors. Wyatt's organization approval workflow is outside this slice.

## Consequences and reversal

The MVP scenarios can assume a pre-approved organization in their setup. The project still needs a temporary way to seed or simulate this state to try the slice. Whether production approval is performed by Wyatt, an administrator, a partner, or another process remains out of scope and undecided. This choice does not approve individual contractor terms or make a worker-classification determination.

## Reopening conditions

Reopen if the MVP must let organizations request or receive contractor-sign-up approval inside Wyatt, or if legal/product requirements establish a per-engagement approval gate before contractor onboarding.

## Related research and follow-up

- [Contractor onboarding scenarios](../../e2e/features/onboarding/contractor.feature)
- [MVP slice map and setup requirements](../../e2e/features/README.md)
- Open next: define the contractor invitation/access path, and specify the minimum task list shown after the contractor enters onboarding.
