# Wyatt architecture

Status: **draft for review** · Last updated: 2026-10-22

Wyatt is a white-label HR/ERP service built as an **isolated (modular) monolith**: one deployable, made of domain modules that cannot reach into each other, with business logic that knows nothing about how it is rendered.

Decisions behind this document live in [`docs/adr/`](./adr). Change an ADR first, then this file.

| ADR | Decision |
|---|---|
| [0001](./adr/0001-modular-monolith-pnpm-workspaces.md) | Modular monolith in pnpm workspaces (Turborepo deferred) |
| [0002](./adr/0002-separate-business-logic-from-ui.md) | Business logic and UI are separate packages with enforced dependency rules |
| [0003](./adr/0003-postgres-drizzle-tenancy.md) | Postgres + Drizzle, one schema per module, tenant isolation with row-level security |
| [0004](./adr/0004-module-communication.md) | Modules talk through public contracts and domain events (transactional outbox) |
| [0005](./adr/0005-api-surface.md) | Server actions for the UI; contract-first OpenAPI for the integration API (draft) |
| [0006](./adr/0006-testing-strategy.md) | Gherkin specs run against the service in-process; UI features run in the browser |

---

## 1. Goals and non-goals

**Goals**
- The whole service runs headless: tests, workers, CLI and the HTTP API use the same business logic as the web UI.
- A module can be understood, tested and changed without reading another module's internals.
- UI is replaceable: no business rule, permission decision or legal check lives in a React component.
- Every tenant is isolated at the database level, not just by `WHERE` clauses.
- The rules above are enforced by tooling, not by convention.

**Non-goals (for now)**
- Microservices or separate deployables. Module boundaries are drawn so that one *could* be extracted later, but that is not a goal.
- Event sourcing. Modules store current state plus change evidence; events are for integration, not as the source of truth.
- A public, stable API. The API is planned (ADR 0005) and will be refined as integrations become concrete.

## 2. The big picture

```
┌──────────────────────────── apps/web (Next.js) ────────────────────────────┐
│  app/ routes · server components · server actions · /api/v1 route handlers  │
│  features/<area>/  view models + screens        server/  session → context  │
└───────────────┬───────────────────────────────────────────┬────────────────┘
                │ calls commands/queries                     │ renders with
                ▼                                            ▼
┌──────────── packages/service ────────────┐     ┌──────── packages/ui ────────┐
│ composition root: createWyatt(adapters)  │     │ theme (vanilla-extract),     │
│ wires modules, ports, outbox dispatcher  │     │ presentational components    │
└───────┬──────────────────────────┬───────┘     │ no data, no domain imports   │
        ▼                          ▼             └──────────────────────────────┘
┌── packages/modules/* ──┐   ┌── packages/platform/* ──┐
│ workforce, onboarding, │   │ kernel  (types, context,│
│ pay, procurement, …    │──▶│ results, events, time)  │
│ domain · application · │   │ db      (Drizzle, RLS,  │
│ infrastructure         │   │ outbox, migrations)     │
└────────────────────────┘   └─────────────────────────┘
```

Arrows are the only allowed import directions. Nothing points back up.

## 3. Repository layout (target)

```
wyatt/
├─ apps/
│  └─ web/                         Next.js 16 – rendering + transport only
│     ├─ src/app/                  routes (App Router), layouts, /api/v1
│     ├─ src/features/<area>/      screens, view-model mappers, server actions
│     ├─ src/server/               'server-only': session → ExecutionContext, getWyatt()
│     ├─ src/i18n/                 messages + tenant terminology overrides
│     └─ proxy.ts                  tenant resolution from host (Next 16 `proxy`)
├─ packages/
│  ├─ platform/
│  │  ├─ kernel/                   @wyatt/kernel – pure TS, only runtime dep is zod
│  │  └─ db/                       @wyatt/db – Drizzle client, withTenant(), outbox
│  ├─ modules/
│  │  ├─ workforce/                @wyatt/workforce
│  │  ├─ onboarding/               @wyatt/onboarding
│  │  └─ …                         one package per module (see §5)
│  ├─ service/                     @wyatt/service – composition root, the "monolith"
│  ├─ api-contract/                @wyatt/api-contract – OpenAPI 3.1 spec for /api/v1 (contract-first)
│  └─ ui/                          @wyatt/ui – theme + components (today's /theme)
├─ e2e/
│  ├─ features/                    Gherkin: top level = UI features, <domain>/ = specs
│  ├─ steps/service/                steps that drive @wyatt/service in-process
│  ├─ steps/ui/                     steps that drive the browser
│  └─ support/                     fixtures, test tenants, data builders
├─ docs/                           this file + ADRs
├─ tooling/                        shared tsconfig, eslint, dependency-cruiser config
├─ pnpm-workspace.yaml            workspace globs + approved dependency build scripts
└─ package.json                    workspace root
```

## 4. Inside a module

Every module has the same shape. Only `src/index.ts` (and `src/contracts.ts`) are exported through `package.json#exports`, so deep imports fail at resolution time.

```
packages/modules/workforce/
├─ package.json            exports: "." → index.ts, "./contracts" → contracts.ts
├─ src/
│  ├─ index.ts             module definition: commands, queries, event handlers, schema
│  ├─ contracts.ts         PUBLIC: command/query input+output types (zod), event types, ids
│  ├─ domain/              entities, value objects, policies, domain events – pure, no I/O
│  ├─ application/
│  │  ├─ commands/         one file per use case: validate → authorize → load → decide → save
│  │  ├─ queries/          read use cases returning DTOs
│  │  ├─ ports.ts          interfaces this module needs (repositories, other modules' queries)
│  │  └─ policies/<jurisdiction>/   country/region rule packs selected by context
│  └─ infrastructure/
│     ├─ schema.ts         Drizzle tables in the module's own pg schema
│     ├─ repositories.ts   implementations of ports.ts
│     └─ migrations/
└─ test/                   unit tests (vitest) on domain + application with in-memory ports
```

**Layer rules inside a module**

| Layer | May import | Must not import |
|---|---|---|
| `domain/` | `@wyatt/kernel` | anything with I/O, other modules, application, infrastructure |
| `application/` | `domain/`, `@wyatt/kernel`, other modules' `/contracts` (types only) | infrastructure, Drizzle, other modules' runtime code |
| `infrastructure/` | `application/ports`, `domain/`, `@wyatt/db`, `drizzle-orm` | other modules |
| `index.ts` | everything in the module | — |

A command handler always follows the same sequence, so reviews are predictable:

```ts
export const recordWorkerChange = command({
  input: RecordWorkerChangeInput,                     // zod, from contracts.ts
  permission: 'workforce.record.update',
  async handle(ctx, input, { workers, outbox }) {     // ports injected by the service
    const worker = await workers.get(ctx, input.workerId);
    const decision = worker.applyChange(input.change, ctx.now, ctx.actor); // domain decides
    if (!decision.ok) return decision;                 // Result, never throw for business rules
    await workers.save(ctx, decision.value);
    await outbox.publish(ctx, decision.events);        // same transaction
    return ok({ workerId: worker.id, effectiveFrom: input.change.effectiveFrom });
  },
});
```

## 5. Modules

Mapped from the spec folders in `e2e/features/`. A module owns its tables, its rules and its events. `hr-erp/` is reference material (tags, sources, capability map), not a module.

| Module | Owns | Spec folders |
|---|---|---|
| **identity-access** | users, roles, authority scopes, access grants and requests | identity-workplace-technology (access) |
| **workforce** | workers, engagements, positions, org units, locations, effective-dated changes, work authorization | workforce-records, global-workforce |
| **recruiting** | requisitions, candidates, selection decisions, offers | recruiting |
| **onboarding** | onboarding plans, tasks, orientation, handoffs | onboarding |
| **agreements** | agreement templates, agreements, signatures, amendments | contracts |
| **time** | schedules, time records, absence and leave, exceptions | time-and-attendance |
| **pay** | compensation, pay runs, deductions, wage statements, tax documents | pay-and-benefits |
| **benefits** | plans, eligibility, elections, dependents, retirement contributions | benefits-and-retirement |
| **talent** | goals, reviews, skills, learning assignments, succession | performance-talent-learning |
| **employee-relations** | cases, decisions, communications | employee-service-relations |
| **spend** | expenses, reimbursements, contractor invoices, budgets | finance-and-spend |
| **procurement** | requisitions, purchase orders, suppliers, receipts | procurement-and-supply-chain |
| **commerce** | products, customers, sales, billing, support, delivery | product-sales-customer-delivery |
| **projects-assets** | projects, assignments, assets and equipment | projects-assets-operations, identity-workplace-technology (equipment) |
| **workflow** | approval chains, generic requests, integration endpoints, webhooks | workflow-and-integrations |
| **analytics** | read models built from events; no writes to other modules | people-analytics |

Platform capabilities used by every module (in `@wyatt/kernel` / `@wyatt/db`, not a business module): tenancy, execution context, audit evidence, effective dating, retention and legal hold, documents/files, notifications.

`commerce` is the largest and least HR-shaped module; if it grows it should split into `sales`, `billing` and `support` before anything else.

## 6. Cross-cutting rules (from the specs)

The `back-end-and-legal.md` files keep returning to the same concerns. Each has one home:

| Concern | Rule | Home |
|---|---|---|
| **Tenancy** | Every call carries `ctx.tenantId`. Every tenant table has `tenant_id` and an RLS policy; `withTenant(ctx, tx => …)` sets `app.tenant_id` for the transaction. | kernel `ExecutionContext`, db `withTenant` |
| **Authority** | "Administrators act only within their assigned authority." Commands declare a permission; scope (self, team, org unit, assigned) is checked in the application layer. The UI only *reflects* `capabilities` returned by queries. | identity-access (grants), kernel `authorize()` |
| **Effective dating** | Changes carry `effectiveFrom` (and optional `effectiveTo`); records keep `valid_from/valid_to` plus `recorded_at`. Future-dated changes are first-class, not a cron hack. | kernel `EffectiveDated<T>` |
| **Change evidence** | Source, submitter, approver, decision date, effective date – recorded per change, not as a generic log of every value. | kernel `Evidence`, per-module change tables |
| **Retention and privacy** | Each record type declares purpose and retention policy; legal holds block deletion. Prior values are kept only where policy requires. | kernel `RetentionPolicy`, db jobs |
| **Jurisdiction** | Country-specific rules live in `application/policies/<jurisdiction>/`. Unknown jurisdiction returns an explicit `requires_review` outcome instead of guessing. | each module |
| **Downstream handoffs** | "A record update alone does not prove downstream processes completed." Handoffs are events with their own tracked status, surfaced when they fail. | outbox + workflow |
| **Classification** | Occupation, engagement type and legal employment status are separate fields; a contract label never decides status. | workforce domain |
| **Terminology** | Tenant word overrides (e.g. "Team members") are i18n, never domain logic. | apps/web i18n |

## 7. How the UI talks to the logic

```
Server component / server action / route handler (apps/web)
  → server/context.ts    session + tenant → ExecutionContext   ('server-only')
  → getWyatt()           singleton @wyatt/service instance
  → wyatt.workforce.recordWorkerChange(ctx, input)
  → Result<Output, DomainError>
  → features/workforce/view-models.ts   Output → props for @wyatt/ui components
```

- **Reads** happen in server components through query functions; the result is mapped to a view model before reaching any component. Components never see entities or Drizzle rows.
- **Writes** go through server actions (UI) or `/api/v1` route handlers (integrations). Both call the same command. Neither contains rules: parse request → call command → map `Result` to a response.
- **The public API is contract-first.** `packages/api-contract` holds the OpenAPI spec; `/api/v1` handlers implement it and translate to module contracts. Run `pnpm api:check` after changing it.
- `DomainError` codes are mapped to messages by `apps/web/src/i18n`, so wording and tenant terminology stay in the UI.
- This matches the Next.js "Data Access Layer" guidance (`server-only`, authorization in the data layer, minimal DTOs), with `@wyatt/service` playing the DAL role.
- `@wyatt/ui` is purely presentational: theme, layout primitives, form controls, tables. It must not import any module, and it never fetches.

## 8. Enforcement

| Rule | Mechanism |
|---|---|
| No deep imports into a module | `package.json#exports` exposes only `.` and `./contracts` |
| Undeclared dependencies | pnpm's isolated `node_modules`: a package can only import what its own `package.json` declares |
| Layer and package direction (§2, §4) | `dependency-cruiser` rules in `tooling/`, run in CI and `pnpm check` |
| No React / Next / vanilla-extract in modules, kernel, db, service | dependency-cruiser + each package's `package.json` lists no such deps |
| `@wyatt/ui` has no domain imports | dependency-cruiser |
| Server-only code stays on the server | `import 'server-only'` in `apps/web/src/server/*` and `@wyatt/service` entry |
| Tenant isolation | RLS policies + a test that runs every repository with a second tenant and expects zero rows |
| Module tables stay private | one pg schema per module; DB role per module is optional later |

## 9. Testing

- **Unit (vitest)** per package: domain and application with in-memory ports. Fast, no DB.
- **Service specs (playwright-bdd, no browser)**: the Gherkin domain specs in `e2e/features/<domain>/` run against `createWyatt()` with a real Postgres (Testcontainers or a local DB). This is where most scenarios get implemented.
- **UI features (playwright-bdd, browser)**: `e2e/features/*.feature` drive the web app. Few, focused on flows and rendering.
- A scenario's steps can bind at either level; tags decide (`@ui` runs in the browser, otherwise in-process). See ADR 0006.

## 10. Roadmap

**Phase 0 – restructure (no behaviour change)**
1. Convert to pnpm workspaces; move the Next app to `apps/web`, `/theme` + `Button` to `packages/ui`.
2. Add `tooling/` (shared tsconfig, eslint, dependency-cruiser) and `pnpm check`.
3. Create `@wyatt/kernel`, `@wyatt/db`, `@wyatt/service` with empty module registry; Postgres via docker compose.

**Phase 1 – first vertical slice: workforce records**
1. `@wyatt/workforce`: create a worker profile, record an effective-dated change, view own profile.
2. `identity-access` minimum: tenant, user, role, scope check.
3. Service-level steps for `workforce-records/*.feature` `@important` scenarios.
4. Screens + server actions in `apps/web/src/features/workforce`; one `@ui` feature.
5. `/api/v1/workers` endpoints from `packages/api-contract`, with generated types and response validation in tests.

**Phase 2 – collaboration between modules**
1. Outbox + dispatcher; `workflow` approvals.
2. `onboarding` reacting to `workforce.WorkerEngaged`.
3. Failed-handoff surfacing.

**Phase 3+** – remaining modules ordered by `@important` coverage in the specs.

## 11. Open questions

- **Auth provider** for users and API clients (Auth.js, WorkOS, Clerk, own OIDC)? Affects identity-access shape.
- **Job runner** for the outbox and future-dated changes: in-process worker, `pg-boss`, or a queue service?
- **Hosting** (Vercel vs container) – affects whether a long-running worker can live beside the app.
- **i18n library** for messages and terminology overrides.
- **Tenant theme storage**: tenant settings live in identity-access (or a small `tenancy` module); compiling the theme stays in `@wyatt/ui`, because `compileTenant` depends on the vanilla-extract token contract.
- **API client auth, rate limits and the rest of v1** (ADR 0005 is a draft; the spec covers workforce, requests, exchanges and webhooks so far).
