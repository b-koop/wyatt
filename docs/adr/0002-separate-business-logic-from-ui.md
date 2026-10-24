# 0002 – Business logic and UI are separate, with enforced direction

Status: Proposed · 2026-10-22

## Context
Wyatt is white-label: organizations change look and words, and integrations need the same behaviour as the UI. If rules leak into components, they get duplicated in the API and drift.

## Decision
- Business logic lives in `packages/modules/*`, `packages/platform/*` and `packages/service`. These packages must not depend on React, Next.js or vanilla-extract.
- `apps/web` is rendering and transport only: resolve organization/session into an `ExecutionContext`, call service operations, and map `Result` to a view model or HTTP response.
- `packages/service` is the composition root and owns the organization transaction/unit of work (UoW); it binds transaction-scoped ports and routes approval/outbox effects through that same UoW.
- `packages/contracts/*` are independent, dependency-free leaf packages containing public types/schemas. Modules may depend on kernel and contract leaves, never on another module's implementation.
- `packages/ui` is presentational only: theme rendering and components; it must not import modules or fetch data.
- Authorization is decided in the application layer. The UI reflects returned `capabilities`, but does not decide.
- Allowed directions: web → service/UI/public platform APIs/contracts; worker → service/kernel and platform claim APIs; service → modules/platform/contracts; modules → kernel and contract leaves. Platform cannot import modules. UI may import theme-core only.
- `server-only` is confined to `apps/web/src/server/*`; the shared service remains headless.
- Enforce with dependency-cruiser and package exports.

## Consequences
- The service can be driven by tests and transports with identical behaviour.
- Every screen needs a small view-model mapper to prevent domain types reaching components.
- Domain error wording lives in web i18n, keyed by error code.
