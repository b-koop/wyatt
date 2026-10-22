# 0002 – Business logic and UI are separate, with enforced direction

Status: Proposed · 2026-10-22

## Context
Wyatt is white-label: tenants change look and words, and integrations need the same behaviour as the UI. If rules leak into components, they get duplicated in the API and drift.

## Decision
- Business logic lives in `packages/modules/*`, `packages/platform/*` and `packages/service`. These packages **must not** depend on React, Next.js or vanilla-extract.
- `apps/web` is **rendering and transport only**: resolve tenant and session into an `ExecutionContext`, call a command or query, map the `Result` to a view model or HTTP response.
- `packages/ui` is **presentational only**: theme and components. It must not import modules or fetch data.
- Authorization is decided in the application layer. The UI hides or shows actions using `capabilities` returned by queries, but never decides on its own.
- Allowed import directions: `web → service → modules → platform`, `web → ui`, `web → modules/contracts` (types). Nothing else.
- Enforced by `dependency-cruiser` (CI and `pnpm check`) and `import 'server-only'` on server entry points.

## Consequences
- The service can be driven by tests, workers, CLI and the API with identical behaviour.
- Every screen needs a small view-model mapper. That is intentional: it is the seam that stops domain types reaching components.
- Domain error wording lives in web i18n, keyed by error code.
