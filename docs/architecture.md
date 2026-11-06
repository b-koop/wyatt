# Wyatt architecture

Status: **restructuring** · Last updated: 2026-10-23

Wyatt is a white-label HR/ERP service built as an **isolated (modular) monolith**: one deployable, made of domain modules that cannot reach into each other, with business logic that knows nothing about how it is rendered.

Decisions behind this document live in [`docs/adr/`](./adr). Change an ADR first, then this file.

| ADR | Decision |
|---|---|
| [0001](./adr/0001-modular-monolith-pnpm-workspaces.md) | Modular monolith in pnpm workspaces (Turborepo deferred) |
| [0002](./adr/0002-separate-business-logic-from-ui.md) | Layered packages, dependency-free contracts, service-owned UoW |
| [0003](./adr/0003-postgres-drizzle-organization.md) | PostgreSQL, Drizzle, role separation and forced RLS |
| [0004](./adr/0004-module-communication.md) | Contracts, outbox events and deferred worker hosting |
| [0005](./adr/0005-api-surface.md) | Server actions for UI; contract-first OpenAPI integration API (draft) |
| [0006](./adr/0006-testing-strategy.md) | Playwright BDD `service` and `ui` projects |
| [0007](./adr/0007-approval-gate.md) | Subject-owned approval state; workflow-owned requests and decisions |
| [0008](./adr/0008-database-roles-background-work.md) | Roles, organization isolation, claims and delivery retry/dead-letter |
| [0009](./adr/0009-bitemporal-records.md) | Append-only changes and bitemporal projections |
| [0010](./adr/0010-authentication-oauth.md) | Neutral auth ports, isolated provider definitions and adapter |
| [0011](./adr/0011-auth-persistence-boundary.md) | Dedicated, least-privilege global authentication persistence |
| [0012](./adr/0012-rls-scoped-organization-bootstrap.md) | RLS-scoped, generated organization bootstrap and initial administrator |

---

## 1. Goals and non-goals

**Goals**
- The whole service runs headless: tests, workers, CLI and the HTTP API use the same business logic as the web UI.
- A module can be understood, tested and changed without reading another module's internals.
- UI is replaceable: no business rule, permission decision or legal check lives in a React component.
- Every organization is isolated at the database level, not just by `WHERE` clauses.
- The rules above are enforced by tooling, not by convention.

**Non-goals (for now)**
- Microservices or separate deployables. Module boundaries are drawn so that one *could* be extracted later, but that is not a goal.
- Event sourcing. Modules store current state plus change evidence; events are for integration, not as the source of truth.
- A public, stable API. The API is planned (ADR 0005) and will be refined as integrations become concrete.

## 2. The big picture

```
apps/web ─┐       ┌─ apps/worker
          └─ packages/service ─┬─ packages/modules/*
                               ├─ packages/platform/*
                               └─ packages/contracts/* (leaf dependencies)
apps/web ─────────────────────── packages/ui
```

Apps are transport/hosting adapters. `@wyatt/service` composes the registered
modules and adapters and owns each organization transaction/UoW. `@wyatt/ui` is
presentational and used by the web app only. Contracts are separate,
dependency-free leaf packages.

## 3. Repository layout (target)

```
wyatt/
├─ apps/web/                    Next.js routes, screens and transport
├─ apps/worker/                 Node worker; host/job-runner choice deferred
├─ packages/platform/           kernel, db, auth, auth-providers, auth-adapters/*, i18n, theme-core
├─ packages/contracts/          dependency-free public contract leaves
├─ packages/modules/            implemented domain modules only
├─ packages/service/            createWyatt() composition root and UoW owner
├─ packages/ui/                 vanilla-extract theme rendering and components
├─ packages/api-contract/       experimental OpenAPI 3.1 contract
├─ e2e/                         service and browser Gherkin scenarios
├─ docs/                        architecture and ADRs
└─ tooling/                     shared config and boundary enforcement
```

Allowed imports are directional: web → service/UI/contracts/public platform;
worker → service/kernel/claim API; service → modules/platform/contracts;
modules → own implementation/kernel/contracts; platform cannot import modules.
UI imports theme-core, not business packages.

## 4. Package layout and module boundaries

Every implemented module follows this shape; do not create empty placeholder modules. `package.json#exports` exposes its public root and, where needed, a dependency-free `./contracts` entry.

```
packages/modules/workforce/
├─ package.json            exports: "." → module root
├─ src/
│  ├─ index.ts             module definition
│  ├─ domain/              entities, value objects, policies, events – pure
│  ├─ application/
│  │  ├─ commands/         validate → authorize → load → decide → save
│  │  ├─ queries/
│  │  ├─ ports.ts          repositories and required external reads
│  │  └─ policies/<jurisdiction>/
│  └─ infrastructure/     schema, repositories, migrations
└─ test/                   unit tests with in-memory ports
```

| Layer | May import | Must not import |
|---|---|---|
| `domain/` | `@wyatt/kernel` | I/O, other modules, application, infrastructure |
| `application/` | domain, kernel, contract leaves | infrastructure, Drizzle, other module runtime |
| `infrastructure/` | own ports/domain, `@wyatt/db`, Drizzle | other modules |
| `index.ts` | own module internals | unrelated module internals |

The service binds transaction-scoped ports and owns the organization transaction/UoW; handlers participate rather than opening cross-module transactions.

## 5. Module catalogue

The authoritative ownership/spec mapping is the README [module catalogue](../README.md#module-catalogue). It distinguishes platform packages, platform modules, and business modules; catalogued future modules are not placeholder packages. `workforce` owns Person and Engagement; `lifecycle` owns joiner/leaver plans; `payables` owns supplier/contractor invoices; `spend` owns expenses/reimbursements. Workflow owns approval requests/routing/decisions, while subject modules own their state machines. Analytics builds read models and never writes to another module.

## 6. Cross-cutting rules

| Concern | Rule | Home |
|---|---|---|
| Organization | `ctx.organizationId`; forced RLS fails closed without transaction-local `app.organization_id`; organization key/FK includes `organization_id` first. A requester-approved first-workspace bootstrap may establish the first ID without an `ExecutionContext`, limited to creating that workspace; its database mechanism requires separate design and security review; all later tenant access uses `withOrganization`. | kernel, db, service UoW |
| Roles | `wyatt_owner` migrates only; `wyatt_app` organization DML/no table ownership; `wyatt_worker` platform claims only; `wyatt_auth` auth-schema DML only and no business/platform access. Bootstrap does not approve a role/grant or change ADR 0003/0008. | db (ADR 0008, ADR 0011) |
| Authority | Commands declare capabilities; application checks scope and separation of duties | owning module/application (access module remains planned) |
| Effective time | Valid `date` range plus system `tstzrange`; approved changes only | subject module (ADR 0009) |
| Evidence | Append-only source, submitter, approver, decision and effective-time evidence | module records |
| Retention | Recruiting legal holds are claim-scoped and explicit for typed records; only a claimed retention job may purge, direct and cascading deletes are blocked by database guards, release is explicit, and no expiry is inferred | owning module/worker |
| Jurisdiction | Unknown jurisdiction yields explicit `requires_review` | module policies |
| Handoffs | Downstream completion has tracked status | outbox/workflow |
| Terminology | Organization overrides are framework-free, not domain logic | `@wyatt/i18n` |

The first-workspace bootstrap exception is limited to the pre-organization operation required to establish the initial organization identity; it does not permit a fabricated `ExecutionContext`, broad platform or cross-tenant access, or disabling/bypassing RLS. After creation, all tenant data access remains in `withOrganization(ctx, …)` under the established role and forced-RLS rules. The requester has approved this architecture-policy direction and the authenticated actor contract recorded in [DEC-0010](decisions/DEC-0010-safe-persisted-workspace-bootstrap.md). No database privilege/enforcement mechanism is selected or approved: design it separately, preserve ADRs 0003/0008 role grants, and obtain security review before implementing any code. The bootstrap remains blocked until that concrete least-privilege mechanism is approved.


## 7. How the UI talks to logic

```
apps/web server component/action/route
  → apps/web/src/server/* (server-only): session + organization → ExecutionContext
  → @wyatt/service operation(ctx, input), service-owned organization UoW
  → Result<Output, Error>
  → view-model mapper → @wyatt/ui
```

Reads map query DTOs before components receive them. Writes use the same service operations through server actions or API routes. `server-only` is never added to shared service code.

## 8. Enforcement and tests

- Package exports and dependency-cruiser enforce public APIs and dependency direction.
- `server-only` guards only `apps/web/src/server/*`; UI imports theme-core, not business packages.
- RLS catalog/isolation tests use `wyatt_app` and fail if executed as superuser or table owner.
- Unit tests use in-memory ports. Playwright BDD has `service` (in-process, no browser/web server) and `ui` (browser plus web server); both fail generation on missing steps. Focused selectors scope the run but never skip missing behavior.
- Authentication persistence keeps global user/session/account data in `auth`; only `@wyatt/auth-adapter-better-auth` uses `wyatt_auth`, while business data remains `withOrganization`-scoped (ADR 0011).

## 9. Roadmap

**Phase 0 – restructure:** platform/service foundations, independent contracts, package boundaries, e2e project separation and accepted decisions; no placeholder modules.

**Phase 1 – workforce records:** workforce module, minimal workflow requests/decisions for approvals, authority checks and service/UI/API slice.

**Phase 2 – collaboration:** expand worker/outbox dispatch, lifecycle reactions and failure surfacing. Later modules follow spec coverage and dependencies.

## 10. Open questions

- Hosting/job-runner product remains deferred. Use the `JobRunner` port; do not select pg-boss, serverless or another host in this phase.
- Further API auth/rate-limit details remain subject to ADR 0005 and integration needs.

## 11. Background work contract

The worker claims only platform work rows with `FOR UPDATE SKIP LOCKED`, inbox deduplication and persisted status. Organization effects re-enter service `withOrganization` as `wyatt_app`. Retry failed deliveries at most 10 times with exponential delays from 1 second capped at 15 minutes; the tenth failure is dead-lettered. Hosting remains undecided.
