# Contractor equipment handoff: next behavior round

**Status:** Product draft; all behavior below remains unaccepted, unimplemented, and in need of human validation.
**Decision owner:** Brie.
**Source revision:** `nivoset/wyatt` at `fcb2f8cb0c05412a52e315e5e7411574d1941329` (merged `dev`).
**Scope:** One synthetic contractor, one noncritical test laptop, one reported handoff. This is a shadow rehearsal proposal, not contractor readiness or evidence of physical delivery.

## Priority

1. **P0 — Prove the contractor's return action in the browser.** A service-level inventory read does not show that Riley can find the same task after a real sign-out/sign-in, or that the page offers an actionable next step.
2. **P0 — Make a mismatch a real two-actor unresolved journey.** Preserve the fulfiller and contractor accounts, keep custody unconfirmed, show Morgan's one equipment investigation action for this assignment, and avoid a parallel contractor equipment task for Ops-owned investigation.
3. **P1 — Separate “accountable owner” from “next action owner.”** While a handoff awaits Riley's acknowledgement, Riley has the next action and Morgan remains accountable for the assignment; do not create a competing Ops recovery task for this equipment assignment yet.

## Concrete examples in the feature patch

The feature patch adds three scenario definitions and four concrete cases. All retain `@draft @needs-human-validation`; none changes the authority or execution status of IDs 014–019.

| Priority | ID / example | Contractor view | Ops view | Why this is a useful next slice |
| --- | --- | --- | --- | --- |
| P0 | `id-onboarding-020` — awaiting acknowledgement | After a real fresh sign-in, Riley finds the same `LT-001` without redeeming an invitation and can confirm serial `WYATT-TEST-001` or report nonreceipt/mismatch. | No receipt is inferred from assignment or Jordan's report. | Exposes the browser return and the missing contractor action surface. |
| P0 | `id-onboarding-021`, example 1 — not received | Riley sees the original report and their separate nonreceipt report; Morgan is identified as owner and a configured support route is shown, or Wyatt clearly says no route is configured. | Morgan sees one investigation action for this equipment handoff on `LT-001`. | Keeps the contradiction visible and unresolved without duplicate equipment work for Riley. |
| P0 | `id-onboarding-021`, example 2 — serial mismatch | Riley reports that the received unit is `WYATT-TEST-002`; both accounts retain actor and time. | Morgan sees the same unresolved assignment and one investigation action for this equipment handoff. | Exercises a meaningful evidence mismatch rather than a generic blocked state. |
| P1 | `id-onboarding-022` — acknowledgement pending | Riley sees one action to confirm or report a discrepancy for `LT-001`. | Morgan sees “awaiting Riley's acknowledgement,” remains the sole accountable Ops owner, and has no recovery task for this assignment before a discrepancy exists. | Distinguishes assignment ownership from who must act next. |

All named people, serials, references, authentication records, and timestamps in these examples must be synthetic. Product language must describe a *reported* handoff; neither matching records nor an acknowledgement by itself is evidence that the physical device was delivered.

## Evidence at the pinned revision

- Existing proposed scenarios 014–019 already specify the no-date state, independent fulfiller and contractor records, fresh-session rediscovery, backup recovery, mismatch retention, and checklist reconciliation. [Contractor feature](contractor.feature) and [DEC-0011](../../../docs/decisions/DEC-0011-contractor-equipment-shadow-rehearsal.md) keep these as proposals and leave production permissions, escalation/date rules, and completion authority open.
- `e2e/steps/service/contractor-equipment-handoff.steps.ts` verifies persisted handoff actor/time/reference, acknowledgement, disputed status, and the unchanged `supportOwnerPrincipalId` using synthetic service contexts. Its “sign in afresh” steps copy an existing principal; they do not run a browser authentication journey. The step for “no second contractor to-do” explicitly notes that no contractor to-do read model exists and only checks the assignment owner.
- `apps/web/src/app/onboarding/contractor/page.tsx` currently handles invitation/contact-email/access states and renders a generic “Contractor onboarding” message after membership lookup. It does not render the laptop assignment, an acknowledgement action, an Ops action list, or a return destination for either actor.
- `packages/modules/access` contains the workplace-device assignment/handoff state; its public queries support own contractor inventory and authorized Ops inventory. The feature's current service test exercises those data reads, not a task-list projection or browser boundary.
- The accepted boundaries remain: a Wyatt workspace is distinct from the contracting-business identity (DEC-0006), this MVP starts with a pre-approved organization (DEC-0007), and a contractor invitation requires a verified matching contact email (DEC-0009). These drafts do not change invitation authorization, contractor classification, or a legal entity's authority.

I sampled the feature map and existing feature descriptions across organization setup, workforce, contracts, finance/pay, time, talent, recruiting, procurement, customer delivery/support, projects/assets, and workflow/integrations. Other areas do contain unfinished or placeholder-level behavior, but this patch adds no unrelated workflow: the one-laptop tranche has unusually direct, inspectable service evidence plus a clear browser/task-list gap.

## Verification proposal and system seam

Use a browser-capable rehearsal with a seeded organization, verified contractor membership for Riley, a signed-in Jordan fulfiller, and an already-authorized Morgan Ops account. Seed only asset `LT-001`, serial `WYATT-TEST-001`, handoff `HANDOFF-001`, and controlled event times. For mismatch examples, add one Riley report (`not_received` or actual serial `WYATT-TEST-002`) after Jordan's report. Use the existing local test authentication boundary and fresh browser contexts/cookies for each re-entry; do not reuse a session object and call it a sign-in. Check the browser-visible assignment, next action, actors, status, and whether an approved support route is configured. Count only this assignment's equipment actions, not every Wyatt task or checklist item. Read back persisted Access state to confirm neither report was overwritten and the accountable owner is still Morgan.

Keep proof layers separate:

- **Service checks:** verify durable state, actor/timestamp provenance, authorization on each command/query, idempotent read/action behavior, unchanged custody until acknowledgement, disputed status after nonreceipt/mismatch, and unchanged single Ops owner. The current service evidence is a baseline for these assertions, not proof of browser return or task ownership.
- **Browser checks:** prove Riley can sign out and sign in using the normal test auth path, return to the same organization and assignment without invitation redemption, and see the correct next action; repeat for Morgan. Verify task count and actionable labels in the UI, not inferred service state.
- **Boundary checks:** use synthetic principals and authorized fixture grants only. Verify that the contractor sees only their own assignment and that an Ops list is shown only to the fixture actor already authorized to see it. The fixtures do not define production role grants. Do not use real people, devices, credentials, outbound mail, or live systems.

The necessary seam is a contractor-facing **own equipment actions** query backed by the Access assignment's handoff/dispute state, plus an authorized Ops **assigned equipment actions** query. A web page can render those query results, but no cross-module database read should be introduced. If Onboarding owns the action projection, use its public module boundary and domain events for updates; alternatively keep the read in Access and compose only through its exported contract. Decide the owner of that projection before implementation. Decide how an approved support route is stored and presented; the existing support-owner principal ID alone does not establish a usable contact method, and these examples do not assume a personal phone number or email address. The existing employee onboarding fulfillment schema is not evidence that contractor action/task state is already modeled.

## Comparison with Deel and Rippling

Public vendor materials reviewed on 2026-12-09 support task visibility and logistics tracking as useful patterns, but do not settle Wyatt's receipt or dispute policy:

- **Deel** documents an equipment-request checklist item with a due date, manager/IT approval, shipment tracking, and a path to contact an administrator or onboarding contact when the task is missing. Deel IT also documents order and asset-tracker statuses. ([Request Equipment](https://help.letsdeel.com/hc/en-gb/articles/41786264739089-How-to-Request-Equipment-and-Manage-Your-Allowance), updated October 29, 2026; [Create Orders](https://help.letsdeel.com/hc/en-gb/articles/28349103179409-How-to-Create-Orders-in-Deel-IT), updated July 16, 2026; [Asset Tracker](https://help.letsdeel.com/hc/en-gb/articles/28399271954065-Adding-and-Tracking-Assets-With-Deel-IT-Asset-Tracker), updated July 8, 2026.)
- **Rippling** documents contractor onboarding checklists with task assignees/due dates and hardware order, assignment, configuration, shipping, and delay notification workflows. ([Device-delay workflow](https://www.rippling.com/blog/alert-managers-new-hire-laptop-delays), January 30, 2026; [Device Management](https://www.rippling.com/products/it/device-management); [Contractor checklist case study](https://www.rippling.com/blog/how-i-solved-it-amanda-perry-task-list).)
- In the reviewed public pages, neither vendor source establishes this draft's separate contractor serial acknowledgement, nonreceipt/serial-mismatch evidence, or single Ops investigation action. That is a limit of the reviewed material, not evidence either product lacks those capabilities. Their order/shipping status does not choose Wyatt's evidence threshold for confirmed receipt or make an unagreed target date a promised date.

## Test selection impact

The patch keeps the scenarios in the nested contractor domain feature and tags them only with existing lifecycle, actor, and category tags. Under the current Playwright config, nested feature files go to the `service` project (`e2e/features/*/**/*.feature`), where missing-step drafts are skipped by normal generation and counted as drafts by `scripts/run-service-e2e.mjs`. They are **not** included in the browser `ui` feature glob (`e2e/features/*.feature`). Therefore parser success or skipped service generation does not verify any proposed behavior. To automate the browser journey later, the team must either add an explicit UI selection path for these scenarios or place browser scenarios in a root-level UI feature and retain a stable cross-reference to the onboarding domain behavior. Do not add fake service steps to turn the drafts green.

## Human decision requested

**Highest-value decision:** When Riley reports nonreceipt or a serial mismatch, should the contractor-facing next action become “Ops is investigating” while exactly one equipment investigation action for this assignment is assigned to Morgan, with no parallel contractor equipment task?

**Product recommendation:** Yes, for this one-laptop rehearsal. Keep Morgan as the accountable assignment owner throughout; before a discrepancy, Riley owns the next action to confirm/report; after a discrepancy, Morgan owns investigation and Riley sees status plus the configured support route, or a clear notice when none is configured. Count only this laptop's equipment actions, not all Wyatt tasks or checklist items. This gives each actor one clear next action and avoids duplicate ownership. The tradeoff is that Riley has no separate equipment follow-up task while Ops investigates, so the design must make status and the approved contact path easy to rediscover. The contact channel and its data source remain open. This is a recommendation for Brie to accept, change, or reject—not an accepted rule.

The draft content is limited to Gherkin and this brief. No implementation, role grant, lifecycle promotion, ticket assignment, merge, or production work is included.
