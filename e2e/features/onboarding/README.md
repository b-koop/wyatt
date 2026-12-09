# Contractor onboarding: proposed equipment handoff slice

Next-round Product draft for after-sign-in contractor and Ops actions: [contractor equipment handoff: next behavior round](next-round.md). It adds five UI examples across four scenario IDs, all still draft pending Brie's decision.

## Scope and status

Extend [Confirm access or equipment needed for the engagement](contractor.feature) with one synthetic contractor and one noncritical test laptop. This is a proposed shadow rehearsal, not contractor readiness, production acceptance, implemented behavior or evidence of physical delivery. Existing accepted scenarios are preserved.

Base inspected: `origin/work` at `74a7c4020c12850e42a4e0bf96b3dfb44f32e709`. Decision record: [DEC-0011](../../../docs/decisions/DEC-0011-contractor-equipment-shadow-rehearsal.md). The root [feature map and tag registry](../README.md) remain canonical.

| ID | Proposed outcome | Origin | Specification / implementation / execution |
| --- | --- | --- | --- |
| id-onboarding-014 | Find the next action, actor and help contact; disclose an unknown target date | Original operator's onboarding complaint; Product receipt proposal | Draft, needs human validation; unimplemented; not behavior-tested |
| id-onboarding-015 | Separate a fulfiller's report from contractor acknowledgement | Original builder's evidence critique | Draft, needs human validation; unimplemented; not behavior-tested |
| id-onboarding-016 | Rediscover the same assignment and matching independent evidence after fresh sign-in | Original builder's return-journey critique | Draft, needs human validation; unimplemented; not behavior-tested |
| id-onboarding-017 | Recover blocked, overdue or refused handoff through an already-authorized backup | Original operator's takeover requirement | Draft outline, needs human validation; unimplemented; not behavior-tested |
| id-onboarding-018 | Preserve nonreceipt or serial mismatch as unresolved under one Ops owner | Original operator's adverse rehearsal; adapted from access to the single laptop | Draft outline, needs human validation; unimplemented; not behavior-tested |
| id-onboarding-019 | Reconcile one checklist outcome without duplicating the current owner | Original operator's refusal to maintain ownership twice | Draft, needs human validation; unimplemented; not behavior-tested |

The examples describe proposed browser-observable acceptance outcomes but stay in the existing cohesive contractor domain feature. Under current repository architecture, domain automation belongs to the service project; browser step mapping and the connected actor journeys still require design. No browser implementation is implied.

## Evidence and ownership boundaries

A reported handoff and a contractor acknowledgement are independent records. Matching records support recorded custody; they do not independently prove delivery. A dispute must retain both accounts and identify accountable Ops recovery, without generating a second contractor to-do for work Ops owns. Matching records do not select completion authority or automatic closure.

For the proposed rehearsal only, the old checklist remains authoritative for completion; Wyatt holds one current accountable Ops owner. The checklist references that assignment for ownership and mirrors only the selected outcome and evidence reference after reconciliation. This is not an approved production authority split. A checklist requiring a second maintained owner is a blocker to resolve, not a reason to duplicate ownership.

## Open concerns

Brie is the decision owner for every concern below. Product recommends; neither reviewer accepts business policy on Brie's behalf.

| Concern | Affected IDs | Evidence / blocking scope | Status and re-entry condition |
| --- | --- | --- | --- |
| EQ-C1: Production actor mapping and permissions | 014-019 | Builder: role buttons are shells; service tests inject permissions. Blocks an actual authorized journey. | Open: define grants and prove real sign-in boundaries; rehearsal preconditions do not grant authority. |
| EQ-C2: Backup takeover and prior-owner access | 017-018 | Builder: reassignment and contractor recovery are not established by employee tests. | Open: agree authorization, stale-owner access and evidence review rules before implementation. |
| EQ-C3: Date and escalation semantics | 014, 017 | Builder: operational targets differ from promised dates. | Open: agree date-only versus timestamp/time zone, target changes and escalation cadence. No timing default is selected. |
| EQ-C4: Completion, dispute resolution and checklist authority | 015-019 | Both reviewers: approval is not fulfillment; operator retains checklist until rehearsals pass. | Open: approve the rehearsal authority split, acceptable evidence and who may accept closure. No automatic closure or entry retirement is authorized. |
| EQ-C5: Durable return and discoverability | 014, 016, 018 | Builder: fresh-session return and discoverable onboarding path were not verified. | Open: demonstrate return without reusing an invitation; include disagreement after return. |

## Draft selection and validation

`@draft` is lifecycle metadata, not an execution filter. At the inspected revision, normal service generation uses `missingSteps: "skip-scenario"`; `scripts/run-service-e2e.mjs` excludes skipped drafts from runnable selectors. Steps matching `needs-implementation.steps.ts` are classified separately as pending, so placeholder matching must also be checked. Checkpoint generation deliberately uses `fail-on-gen` and is not a command for these unimplemented proposals.

Do not add fake passing steps to make these examples run. Parse validity, step mapping, human acceptance and passing product behavior are distinct. When real definitions are introduced, review lifecycle and test selection again.

## Validation of this proposal revision

The earlier draft revision was validated on 2026-12-09 against the base SHA above. The following records that revision's checks; they do not cover the final route and retry edits in this working copy.

- `@cucumber/gherkin@39.1.0` parsed all 60 existing feature files and the changed contractor feature. All prior contractor feature content was preserved byte-for-byte outside the insertion.
- Global scenario-ID checking reserved `id-onboarding-014` through `019`; top-level contractor-reminder IDs 012 and 013 were left intact.
- A TypeScript-AST inventory of all 116 service definition files found 1,200 literal/regular-expression registrations with no unhandled registrations. The same Cucumber expression matcher used by playwright-bdd found every one of the 90 expanded new steps unmapped, with no failing-placeholder matches.
- `bddgen test --config validation.config.ts` with `playwright-bdd@9.2.1` generated the nine extracted new examples as `test.fixme`. The isolated configuration copied the normal service tag and missing-step settings; it loaded no implementation steps because the independent full-expression check established that none match. No dummy step definitions were added.
- The repository selector's classification section, with only its placeholder-source path adjusted for the snapshot, classified generated data as **0 runnable, 0 pending placeholders, 9 skipped drafts, 0 unexpected skips**.
- `playwright test --config validation.config.ts --project=service --list` listed nine examples. An isolated run with `--retries=0 --workers=1 --reporter=list` reported **9 skipped**; no product behavior steps ran.
- The specification diff was inspected and whitespace checked. A read-only technical review found no blocking contract issue; renumbering IDs and adding this validation record did not change the reviewed behavior.

For the current working revision, `git diff fcb2f8c --check` passes and a static check confirms the 17 onboarding IDs are unique, with 020–023 still tagged `@ui @draft @needs-human-validation`. The parser could not be rerun because this checkout has no installed `@cucumber/gherkin` or `@cucumber/messages` packages. This was not full repository generation with live fixtures, full CI, a browser rehearsal, a database test, a build or a passing product-behavior test. None of those is claimed. The actual connected journeys and production permission mapping remain unimplemented/unverified.
