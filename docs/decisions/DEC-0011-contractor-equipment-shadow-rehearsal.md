# DEC-0011: Proposed contractor equipment shadow rehearsal

Status: proposed
Authority: human
Decision owner: Brie
Recorded: 2026-12-09
Affected: [onboarding map and EQ-C1–EQ-C5](../../e2e/features/onboarding/README.md); id-onboarding-014 through id-onboarding-019
Supersedes: none
Superseded by: none

## Context and authority

The Product Workshop reviewed the demo coverage at work SHA `74a7c4020c12850e42a4e0bf96b3dfb44f32e709` and critiques from the original demo builder and original potential-user reviewer. Contractor redemption and candidate acceptance were browser-verified; role workspaces are shells. Equipment availability/approval service evidence does not establish completed handoff.

Brie's relayed request authorizes drafting, validating, committing and pushing specification changes on a new topic branch. It does not accept the behavior, permit product implementation, create role grants or choose production authority, escalation cadence or automatic closure.

## Alternatives and original reviewers

| Alternative | Product assessment | Original operator | Original builder |
| --- | --- | --- | --- |
| A: Explain existing handoffs with honest receipts | Smallest scope; tests clarity but not operational recovery | Useful within B; alone does not expose dropped fulfillment | Prefers A first for truthful continuity and durable receipts |
| B: One contractor equipment handoff | Final recommendation: narrow shadow rehearsal with A's receipt, rather than contractor readiness | Chooses B as a shadow pilot; requires unaided next action, backup takeover and evidenced fulfillment, including an adverse mismatch | Acceptable only tightly cut; production authorization, durable assignments and recovery remain material dependencies |
| C: Cross-domain exception queue | Defer until actor journeys and source states are dependable | Rejects first: manually refreshed information can look authoritative | Broadest authorization and freshness risk |

The operator's challenge used granted access that still could not be used. The proposal preserves that challenge with one laptop: fulfiller reports delivery while contractor reports nonreceipt or a different serial. It adds no external provisioning scope. The builder's A-first dissent and authorization objection remain unresolved.

## Proposed behavior and boundaries

The six draft definitions in [contractor.feature](../../e2e/features/onboarding/contractor.feature) cover next action/help, reported handoff, independent matching acknowledgement after fresh sign-in, backup recovery, persistent disputed evidence, and single-outcome checklist reconciliation. The outlines contain blocked, overdue and refused recovery, plus nonreceipt and serial mismatch: nine concrete examples in total.

All are proposed, unimplemented and need human validation. Named actors and the test laptop are synthetic example data, not production roles or grants. Existing accepted scenarios are unchanged. The existing workplace-technology receipt scenario remains canonical for its existing basic custody outcome; these examples add connected onboarding and recovery expectations.

For the proposed shadow arrangement, the checklist retains completion authority and references Wyatt's one current recovery owner without maintaining another owner. It mirrors only one outcome and evidence reference. Matching reports do not imply automatic closure, acceptance of corrected evidence or retirement of the checklist entry.

## Decision still required

No production policy has been chosen. Brie owns approval of this rehearsal scope, actual actor permissions and takeover rules, prior-owner access, acceptable evidence, target/date semantics, escalation timing, dispute resolution and completion authority. See EQ-C1–EQ-C5. Three successful rehearsals are proposed evidence for a later decision to retire one checklist entry, not authorization to retire it.

If the connected authorized journey cannot fit acceptable scope, Product's fallback is A first. Reopen the recommendation after implementation feasibility evidence or materially different operator feedback.

## Review and verification state

The two original reviewers critiqued the product options; they have not reviewed these exact Gherkin files. A separate technical consistency check addressed repository placement and selection semantics only. It does not replace either original reviewer or human acceptance. Syntax, exclusion and diff validation are reported separately from product execution.
