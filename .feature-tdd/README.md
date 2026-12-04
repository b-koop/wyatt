# Feature TDD planning root

This is the canonical repository root for planning and tracing accepted Gherkin scenarios used by the selected real-auth browser lane.

## Scope

In scope: AUTH-012, AUTH-013, AUTH-014, AUTH-017, and AUTH-022 in `e2e/features/login.feature`, selected by `@auth-integration` and run in Playwright project `auth-integration` against the real Wyatt web/auth/database path with local development OAuth and Mailpit.

Non-goals: changing product authentication behavior; validating live GitHub/Discord or external email providers; treating `/api/auth/*`-mocked UI tests as auth integration evidence; broad completion of every deferred auth scenario.

## Artifact map

- `input-manifest.yaml`: source paths and hashes, scenario identities, tags, selectors, unresolved inputs.
- `scenario-groups.yaml`: one responsibility group per scenario.
- `execution-order.yaml`: dependency graph and selectors.
- `execution-ledger.yaml`: scenario status, attempts, blockers, and transition history.
- `traceability.yaml`: bidirectional links from decisions/ADRs through scenarios and tests to implementation.
- `feature-review.md`: obligations, evidence, findings, owner, and re-entry condition.

- `runs/`: runtime evidence and reproduction commands.

## Resume rules

Read the manifest and ledger first. Recheck input hashes before resuming; changed sources invalidate downstream selection/review evidence. Do not mark a scenario complete without a passing run on the real-auth project. Keep failures and blocked statuses; never reinterpret test generation or listing as runtime success.

## Source-of-truth boundaries

Gherkin behavior lives in `e2e/features/login.feature`. Project and command selection live in `playwright.config.ts` and `package.json`. Local auth/provider boundaries are described by ADR 0010 and implemented in `e2e/support/auth-scenario.ts` and the auth UI steps. This root records coverage planning; it does not supersede those files or change product requirements.
