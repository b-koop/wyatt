# 0005 – API surface (draft)

Status: Draft, to be refined · 2026-10-22

**The whole API is experimental for now** (decided 2026-10-22): every operation carries `x-experimental: true`, the spec version is `0.1.0-experimental`, and nothing is promised to integrators. Groups are promoted to stable one at a time, starting with workforce once Phase 1 ships them.

## Decision so far
- **UI** uses server components for reads and **server actions** for writes. These are internal and may change with the UI.
- **Integrations** (supplier portals, payroll providers, identity sync – see `workflow-and-integrations`) use a **versioned HTTP API** at `/api/v1/*`, implemented as Next route handlers.
- Both call the **same** commands and queries in `@wyatt/service`. Route handlers contain no rules: authenticate client → build `ExecutionContext` → parse with the contract's zod schema → call → map `Result` to status + JSON.
- **Contract-first OpenAPI.** The public API is defined by hand in `packages/api-contract` (OpenAPI 3.1, linted with Redocly
  `recommended-strict`). It is the source of truth for integrators, versioned separately from the code.
- Module `contracts.ts` (zod) stay internal. Route handlers translate between the public contract and module contracts,
  so refactoring a module can't silently change the API. Request and response types for the handlers are generated from
  the spec (`openapi-typescript`), and API tests validate real responses against it.
- Conventions (see the spec's `info.description`): organization from credentials, `Idempotency-Key` on every `POST`, `If-Match`
  for state changes, `application/problem+json` errors with a stable `code`, cursor pagination, `asOf` for effective-dated
  reads, `202` + `state` when a change is waiting for approval or review, `403 outside_authority` (with a `howToRequest` pointer and no record data) for records outside the caller's authority, `404` only when the record doesn't exist.
- Each operation lists the Gherkin scenarios it serves (`x-wyatt-scenarios`); `pnpm api:check` fails on a broken link.
- Webhooks out are driven by domain events through the `workflow` module.

## To decide
- ~~Client authentication~~ – decided in ADR 0010: OAuth 2.0 client credentials issued by Wyatt, short-lived JWTs.
- Rate limits and quotas per client.
- Which resources follow workforce, workflow and exchanges into v1.
- Whether the API ever moves to its own process; the application layer already allows it.
