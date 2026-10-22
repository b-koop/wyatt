# Wyatt API contract

The OpenAPI 3.1 description of the Wyatt integration API (`/api/v1`). It is written **contract-first**: this spec is the
source of truth for integrators, and the route handlers in `apps/web` must conform to it (ADR 0005).

```
openapi/
├─ openapi.yaml               root: info, conventions, security, tags, path index, webhooks
├─ paths/                     one file per path (`/` → `@`), webhooks/ for outbound events
└─ components/
   ├─ schemas/                common, workforce, requests, exchanges, webhooks
   ├─ parameters/common.yaml  ids, paging, asOf, Idempotency-Key, If-Match
   └─ responses/common.yaml   problem+json error responses and shared headers
```

## Commands (from the repo root)

```bash
pnpm api:lint     # Redocly, recommended-strict
pnpm api:check    # lint + bundle to dist/openapi.json + convention checks
pnpm api:docs     # static reference docs at packages/api-contract/dist/index.html
```

Locally the API is served at `http://localhost:3000/api/v1` (Next.js route handlers).

## Conventions

The full list lives in `info.description` of `openapi.yaml`. The ones that matter most when adding an endpoint:

- **Every `POST` takes `Idempotency-Key`**; state-changing calls on existing resources also take `If-Match`.
- **Errors are `application/problem+json`** with a stable `code`.
- **`202` means recorded, not done.** Return a `state` the client can follow (`pending_approval`, `requires_review`, …).
- **Out-of-authority records are `404`**, and withheld fields are listed in `access.restrictedFields`.
- **Workforce records are effective-dated**: reads take `asOf`, changes take `effectiveFrom`, and wrong values are fixed
  with corrections rather than edits.
- **Link operations to the Gherkin they serve** with `x-wyatt-scenarios: ["<domain>/<file>.feature: <Scenario title>"]`.
  `api:check` fails if a link doesn't match a real scenario.

## Relationship to module contracts

Module `contracts.ts` (zod) are internal and may change freely. This spec is external and versioned. The `/api/v1` route
handlers translate between the two, so a module refactor never silently changes the public API.
