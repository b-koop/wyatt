# Feature TDD planning root

Canonical local ledger for the entire `e2e/features/` backlog. Schema version 1 is retained. This root is inventory/specification planning only: no application changes or executable queue are authorized until the specifications-first gate closes. `.tmp/plan.md` remains historical acceptance and execution evidence; this root indexes, does not overwrite, that history.

## Scope and source of truth

All 58 current source feature files are represented. Active source inventory: 358 scenario/example entries (335 selected in service, 5 in UI; 2 additional auth-integration selectors for source scenarios; 16 active login scenarios are not selected by the current projects). Four `@superseded` source scenarios are retained separately and excluded from runnable selection. Two Scenario Outlines expand to five example rows. Generated-test counts reflect current `pnpm exec bddgen test`; they are selector coverage, not runtime proof. Source Gherkin is authoritative for current title/steps/tags; `.tmp/plan.md` is historical for prior acceptance and execution claims; ADRs/contracts and linked primary sources establish policy only after applicability is verified. Research tags and comparisons do not establish acceptance.

Stable identity: retain existing `@id-*`; otherwise use exact normalized source path + title + example row key while in inventory. Allocate a stable ID only after accepted behavior enters the runnable queue. No IDs/lifecycle tags are guessed here.

## Artifacts (schema v1)

- `input-manifest.yaml`: source paths/SHA256, parser counts, selector projects, tag inventory, unresolved inputs.
- `scenario-groups.yaml`: exactly one primary domain group per active scenario/example.
- `execution-order.yaml`: full inventory in requested domain priority; dependency edges are intentionally empty pending evidence; not an executable queue.
- `execution-ledger.yaml`: one row per active scenario/example and retained superseded rows, history, source state, evidence slots and blockers.
- `traceability.yaml`: scenario-to-source/tag/group/owner/test/implementation links; unresolved reverse requirement links are explicit.
- `feature-review.md`: method, findings, caveats, gate disposition and research source quality.

## E2E execution boundary

Acceptance E2E must exercise local Wyatt code and storage with deterministic local-only adapters. Do not call live OAuth/auth providers; payroll, banking, payment, government, insurer, plan, recordkeeper, vendor or other external APIs; or third-party messaging. Use local authentication and local mail/test transports where required; external research sources are not test dependencies. During implementation, verify the boundary for the actual configured test path before running it.


## Resume

1. After any feature change, refresh source hashes, scenario titles/lines, ledger step text, and identity keys. Recompute parser/tag counts; rerun step-binding coverage or mark changed bindings and aggregate coverage explicitly unverified.
2. Reconcile adjacent feature notes, authentication/organization notes, DEC/ADR sources, actual module ownership, step definitions and generated throwing placeholders.
3. Refine every domain in priority order; record a conservative selected scenario for remaining work, apply legal applicability limits, and preserve accepted unchanged outcomes only where `.tmp/plan.md` records them.
4. Add stable IDs only for accepted queued scenarios, then validate bidirectional set equality, dependencies and selectors.
5. Do not start implementation until every active specification is concrete, decision-disposed, owned and executable.

The current specification gate is OPEN. No test/build/lint/runtime validation is claimed here.
