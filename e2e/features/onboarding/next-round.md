# Contractor equipment handoff: next behavior round

**Status:** Unaccepted Product draft; no new behavior is implemented or promoted.
**Decision owner:** Brie.
**Pinned source:** `nivoset/wyatt` at `fcb2f8cb0c05412a52e315e5e7411574d1941329` (merged `dev`).
**Scope:** One synthetic contractor, one noncritical test laptop, one handoff. This is a shadow rehearsal, not contractor readiness or proof of physical delivery.

## Priorities across the sampled next round

QA distinguishes test selection from behavior evidence. The audit at the pinned SHA generated 357 service rows across 347 headings: 314 selected, 25 classified as placeholders, and 18 skipped for missing steps. Some categories overlap in meaning: seven of the 25 “placeholder” headings have functional callbacks located in the `needs-implementation.steps.ts` sentinel file. They were excluded by selection and were not run; their code is not passing runtime evidence. Five draft-tagged rows were selected by the normal runner. `@draft` is lifecycle metadata, not an execution filter.

| Priority | Evidence category | Current signal | Next action |
| --- | --- | --- | --- |
| P0 | **Selection-only investigation** | Seven excluded headings have functional callback bodies: incomplete project acceptance; project capacity assignment, conflict, reforecast and external capacity referral; recruiting requisition request and shortlist recommendation. They were not exercised through the normal runner. | Correct how functional bindings are separated from throw-stub callbacks; select and run those existing assertions. Do not rewrite their behavior or call them verified before execution. |
| P1 | **Partial assertion or product detail** | Hiring-manager requisition callback asserts only `awaiting_review`, while its Gherkin promises `awaiting_review`, `approved`, and `declined`. The organization form accepts workspace name/jurisdiction while five organization-type drafts describe more. Candidate application persistence is a minimal record, not an application contract. | Narrow each promise or define missing states/data with the decision owner; keep legal, privacy, and jurisdiction claims open until reviewed. |
| P0 | **Genuinely missing browser behavior** | Existing contractor service steps read persisted evidence but do not authenticate a fresh browser session or display contractor/Ops action lists. The contractor route is generic. The customer support request service has no customer form route; candidate application UI is also absent. | Define the one-laptop action policy below, then prove it in browser UI. Keep the separately scoped customer and recruiting gaps out of this patch. |

The broader sample included organization setup, workforce, contracts, finance/pay, time, talent, recruiting, procurement, customer delivery/support, projects/assets, and workflow/integrations. This table captures the high-value findings without turning the handoff patch into an inventory or adding unrelated workflows.

## Handoff behavior and exact examples

Existing IDs **014–019 remain the canonical service/domain proposals** for assignment details, separate handoff and acknowledgement evidence, recovery, discrepancy retention, and checklist reconciliation. This patch does not change those contracts. IDs 020–023 below are deliberately narrower: browser-visible task/action observations and before/after transition counterexamples. All are tagged `@ui @draft @needs-human-validation`.

**Spec literal convention:** quote specific people/company names, fixture IDs, serials/references, and exact display labels/statuses in Gherkin steps with ASCII double quotes. Keep role nouns and explanatory prose unquoted. Preserve `<parameter>` placeholders; quote them only when they fill a string argument, as in `"<contractor>"`.

| Priority | ID / concrete example | Riley's browser view | Ops browser view |
| --- | --- | --- | --- |
| P0 | `id-onboarding-020`: return to pending assignment | After fresh sign-in at `/onboarding/contractor`, Riley finds one action for `LT-001` to confirm the matching serial or report an issue. The unrelated `Review engagement instructions` task stays `not_started`. | No receipt or readiness claim is shown. |
| P0 | `id-onboarding-021`, example 1: nonreceipt | After Riley reports nonreceipt and both actors sign in afresh, the handoff remains visibly unresolved. This example seeds an approved support route; the no-route case remains a separate open product decision. No parallel equipment investigation task appears. | Morgan sees exactly one equipment investigation action for `LT-001`. Riley's unrelated task remains unchanged. |
| P0 | `id-onboarding-021`, example 2: serial mismatch | Riley reports `WYATT-TEST-002` instead of `WYATT-TEST-001` and sees the unresolved state after return. | Morgan sees exactly one investigation action for this handoff; the unrelated task remains unchanged. |
| P1 | `id-onboarding-022`: before discrepancy | Riley sees one acknowledgement/report action for `LT-001`. | Morgan is still the accountable assignment owner but sees zero investigation actions for `LT-001` until a discrepancy is reported. |
| P0 | `id-onboarding-023`: retry after lost confirmation | Riley sees one unresolved equipment state and no duplicate equipment task; the unrelated task remains `not_started`. | Retrying the same report still leaves exactly one investigation action for `LT-001`. |

These UI assertions do not replace existing service checks for actor/time provenance, disputed status, custody confirmation, or the unchanged owner. They must not imply that Jordan's report, a matching serial, or an acknowledgement independently proves physical delivery. Use only synthetic people, assignments, serials, references, auth fixtures, and timestamps.

## Verification locations and seams

- **Contractor browser:** current route `/onboarding/contractor`, implemented at `apps/web/src/app/onboarding/contractor/page.tsx`. Today it displays a generic invitation/onboarding message after membership lookup; it does not display tasks or handoff state.
- **Ops browser:** no equipment work view exists. For a future browser check, use the proposed route `/ops/equipment`; this is a new route name, not a claim about current product behavior.
- **UI BDD:** place browser automation in a root-level feature such as `e2e/features/contractor-handoff-ui.feature`, selected by the current UI glob, and link each observation to its canonical domain ID 020–023. Keep the nested domain scenarios as the behavior record. Do not duplicate IDs or copy service assertions into the UI feature.
- **Service evidence:** `e2e/steps/service/contractor-equipment-handoff.steps.ts` currently uses synthetic contexts to read back Access state. Its “fresh sign-in” steps clone principals; they do not sign out, authenticate, or navigate. Its no-second-to-do step rechecks owner/custody because no contractor task read model exists. Treat that as stored-state evidence only.

For implementation verification, seed a synthetic org, Riley, Jordan, already-authorized Morgan, assignment `LT-001`, handoff `HANDOFF-001`, and a separate `Review engagement instructions` task with status `not_started`. Use separate browser contexts/cookies and the normal test-auth flow for each sign-in. Assert visible equipment-action counts before discrepancy (Riley 1, Morgan 0), after discrepancy (Riley 0 investigation actions plus status/contact, Morgan 1), and after retry (Morgan remains 1). Assert the unrelated task remains present and unchanged in every relevant view. Separately, in the service boundary, retry the saved report with the same synthetic request identifier and verify idempotent replay returns the original result with one unresolved state and one open Ops action; the UI should only assert the user-visible result, not expose that identifier. Then independently read back the persisted Access state. The current service fixtures do not define production role grants; do not use real identities, devices, credentials, outbound email, or live systems.

The data seam is an own-assignment/equipment-action query for Riley and an authorized assigned-equipment-action query for Ops. Compose through exported module contracts or an Onboarding projection fed by domain events; do not add cross-module database reads. Resolve who owns that projection before implementation. The existing `supportOwnerPrincipalId` does not establish a contact channel. A message that no route is configured is not by itself a complete support journey: before implementation, define an approved fallback that Riley can actually use (for example, an organization-level support destination or a named in-product escalation path) without exposing personal contact details. The no-route behavior and fallback authority remain undecided.

## Human policy options and recommendation

**Decision for Brie:** once Riley reports nonreceipt or a serial mismatch, which actor receives an actionable equipment task, and what does Riley see while Ops investigates?

| Option | Proposed state after discrepancy | Tradeoff |
| --- | --- | --- |
| **A — One Ops investigation action (recommended)** | Morgan remains accountable and gets exactly one investigation action for this assignment. Riley sees unresolved status and the configured support route or a route-unavailable message, with no parallel equipment investigation task. | Clear single ownership; Riley has no separate equipment follow-up task, so status/contact must remain easy to rediscover. |
| **B — Parallel follow-up** | Morgan gets one investigation action and Riley keeps a separate follow-up equipment task. | Keeps Riley visibly involved, but creates two task paths that must explain distinct owners and avoid duplicate updates. |
| **C — Contractor-led follow-up** | Riley keeps the only actionable task while Ops remains accountable and can view the report. | Avoids parallel tasks but leaves the investigation action unclear and may delay recovery. |

**Recommendation:** Option A for the one-laptop rehearsal, subject to Brie's decision. Before discrepancy, Riley owns the acknowledgement/report action and Morgan has zero investigation actions. After discrepancy, Morgan owns exactly one investigation action and Riley sees status/contact only. Keep the assignment owner unchanged. Count only this assignment's equipment actions, not every Wyatt task or checklist item.

**Retry detail still needs confirmation:** the proposed service contract reuses the original synthetic request identifier after the first save succeeds but its browser response is lost. The recommendation is idempotent replay: the same identifier returns the original result and keeps one unresolved equipment state and one open Ops task. The UI case only checks the user-visible result and does not expose that identifier. A separate report with a new identifier may be retained as distinct evidence while the task remains singular. Brie should decide whether distinct repeated reports are retained, collapsed, or recorded as an audit event before persistence semantics are defined; this draft does not accept that policy.

**Smallest first implementation slice after policy, support fallback, and actor mapping are agreed:** one synthetic assignment through the `awaiting acknowledgement → disputed` transition; the contractor view on the existing route; one authorized Ops view at the proposed `/ops/equipment`; one unrelated onboarding task; and retry/readback assertions. Defer checklist synchronization, backup takeover, dates/escalation, bulk exceptions, external fulfillment, and production role mapping.

## Deel and Rippling comparison

Public materials reviewed 2026-12-09 document task visibility and device logistics, but do not settle Wyatt's evidence or dispute policy:

- **Deel** documents an equipment-request checklist item with due date, manager/IT approval, shipment tracking, and a path to contact an administrator/onboarding contact when the task is missing; Deel IT documents order and asset statuses. ([Request Equipment](https://help.letsdeel.com/hc/en-gb/articles/41786264739089-How-to-Request-Equipment-and-Manage-Your-Allowance), updated 2026-10-29; [Create Orders](https://help.letsdeel.com/hc/en-gb/articles/28349103179409-How-to-Create-Orders-in-Deel-IT), updated 2026-07-16; [Asset Tracker](https://help.letsdeel.com/hc/en-gb/articles/28399271954065-Adding-and-Tracking-Assets-With-Deel-IT-Asset-Tracker), updated 2026-07-08.)
- **Rippling** documents contractor checklists with assignees/due dates and device order, assignment, configuration, shipping, and delivery-delay notification workflows. ([Device-delay workflow](https://www.rippling.com/blog/alert-managers-new-hire-laptop-delays), 2026-01-30; [Device Management](https://www.rippling.com/products/it/device-management); [Contractor checklist case study](https://www.rippling.com/blog/how-i-solved-it-amanda-perry-task-list).)
- The reviewed public pages do not establish a contractor serial acknowledgement, nonreceipt/serial-mismatch record, or one Ops investigation action. That is a limit of the reviewed material, not evidence either vendor lacks the capability. Their order/shipping statuses do not set Wyatt's receipt threshold or decide its target-date semantics.

## QA review scope and response

Luna's read-only audit, [`wyatt-atdd-scenario-audit.md`](https://chatgpt.com/library?file_id=libfile_fde3_f-397f59120cf8819194b529eef5b344e2_a5e459c3d0688191a79662434e43bc43&account_id=personal), was against the pinned `fcb2f8c` base and the prior Product draft, not this revised text. It covered generated service selection, all excluded rows, scenario overlap, and relevant module/UI surfaces. Her evidence says 357 rows / 347 headings; 314 selected, 25 placeholder-classified, 18 missing-step skipped; seven headings are functional callbacks excluded by selector location; five draft-tagged rows are selected. She also found the requisition approval/decline promise exceeds its single `awaiting_review` assertion.

In response, this version:

- adds the three-way next-round priority table separating selector-only work, partial assertions/product detail, and absent behavior;
- keeps IDs 014–019 canonical and reframes 020–023 as UI-only observations and action-count transition counterexamples;
- adds pre-discrepancy zero Ops tasks, post-discrepancy one Ops task, unchanged unrelated task, fresh-browser return, support-route fallback, and same-report retry behavior;
- names the expected serial for acknowledgement, labels `/ops/equipment` as a proposed route, and records the planned root-level UI feature location; and
- records exact policy alternatives, the recommended first slice, and open contact/idempotency choices.

The earlier independent Product and repository reviews found no other blockers; their contact-route and task-count scope findings are addressed above. Deel/Rippling checks are comparison evidence only, not a source of accepted Wyatt behavior. These revisions have not been re-reviewed by Luna.

## Test selection and validation

At the pinned SHA, `playwright.config.ts` assigns nested feature files to the service project and only root-level features to the UI project. The four new UI scenarios expand to five examples; they remain nested and the current UI glob does not select them. The UI steps are not bound in the service or UI step files inspected. Service generation uses `missingSteps: "skip-scenario"`, so the undefined UI steps, not the lifecycle tag, are what skip those rows. **`@draft` is not an execution filter; five other draft rows were selected in Luna's baseline audit.** Future browser tests belong in the planned root-level feature `e2e/features/contractor-handoff-ui.feature`; it does not exist in this PR.

Validation on this revision used the repository's locked `pnpm@12.15.0` setup. The Gherkin parser accepted all 60 feature files / 389 scenario headings and found 105 unique `@id-*` tags; IDs 020–023 are present and lifecycle tags remain mutually exclusive. `pnpm exec bddgen test --config playwright.config.ts` generated 61 spec files for both the pre-quote and updated text. It selected the same five rows for IDs 020–023 in each version; all five are generated as skipped scenarios and have zero matched step definitions in either version. The quoted values therefore did not change step binding or selection. `git diff ee55ae9 --check` passed. This was generation and parser validation only: no test suite, browser flow, build, or product behavior was run.

Nothing in this brief accepts policy, promotes lifecycle tags, assigns tickets, or authorizes production work.
