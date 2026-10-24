<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Wyatt architecture rules

Read `docs/architecture.md` before adding code; decisions are in `docs/adr/`. In short:

- **Isolated monolith.** One deployable, domain modules in `packages/modules/*`. Import another module only through its package entry (`@wyatt/<module>` or `@wyatt/<module>/contracts`), never a deep path.
- **Logic is not UI.** Modules, `@wyatt/kernel`, `@wyatt/db` and `@wyatt/service` must not import React, Next or vanilla-extract. `apps/web` only builds an `ExecutionContext`, calls a command/query, and maps the `Result` to a view model or response. `@wyatt/ui` is presentational and never imports modules or fetches.
- **Writes across modules go through domain events** (outbox), not direct calls.
- **Every DB access is organization-scoped** via `withOrganization(ctx, …)`; never query outside it, except the requester-approved, narrowly scoped first-workspace bootstrap operation defined in DEC-0010. That exception permits only the minimum pre-organization workspace creation required to establish its first `organizationId`; it is not a fabricated organization context, general platform/tenant access, or permission to bypass RLS. The concrete least-privilege database mechanism must be separately designed and security-reviewed before code. All later tenant access MUST use `withOrganization(ctx, …)`.
- **Business rules return `Result`**; don't throw for expected failures. Error wording lives in web i18n.
- **Gherkin specs** in `e2e/features/<domain>/` are implemented with service-level steps in `e2e/steps/service/`; browser steps only for UI features.
