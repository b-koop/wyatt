# Wyatt

A white-label, multi-tenant HR/ERP service. Tenants can change Wyatt's look and its words. The business behaviour comes from the Gherkin specs in `e2e/features/`, one folder per area and one file per persona.

> **Status: restructuring.** pnpm workspaces are active; the Next.js app lives in `apps/web`, and the theme and presentational components live in `packages/ui`. Platform packages, domain modules, the service composition root, and boundary enforcement remain roadmap work. The architecture below is the target; progress is tracked in the [Roadmap](#roadmap). Detailed reasoning lives in [`docs/architecture.md`](docs/architecture.md) and the decision records in [`docs/adr/`](docs/adr). Review findings are in [`docs/reviews/`](docs/reviews).

---

## How the system is broken up

Wyatt is an **isolated (modular) monolith**: one deployable service built from many small packages that can't reach into each other. Two rules shape everything:

1. **Business logic never knows how it is shown.** Domain modules are plain TypeScript. They can't import React, Next.js or vanilla-extract, and they run without the web app: in tests, in the background worker, behind the API.
2. **Modules only meet through published contracts.** A module exposes commands, queries and events through a small contracts package. Its tables, rules and internals stay private.

### The layers

```
                ┌────────────────────────── apps ──────────────────────────┐
                │  apps/web  (Next.js)              apps/worker  (Node)    │
                │  screens · server actions ·       outbox dispatch ·      │
                │  /api/v1 route handlers           scheduled jobs         │
                └───────┬───────────────────────────────┬──────────────────┘
                        │ commands / queries             │
                        ▼                                ▼
                ┌──────────────── packages/service ─────────────────┐       ┌──── packages/ui ────┐
                │ composition root: createWyatt(adapters)           │       │ theme + components  │
                │ wires modules, opens tenant transactions,         │       │ (presentational,    │
                │ runs the approval gate and the outbox             │       │  no data, no logic) │
                └───────┬───────────────────────────────────────────┘       └─────────────────────┘
                        ▼                                                          ▲
                ┌──────────── packages/modules/* ────────────┐                     │ apps/web renders
                │ workforce · lifecycle · pay · …            │                     │ view models with it
                │ domain → application → infrastructure      │
                └───────┬────────────────────────────────────┘
                        ▼
                ┌──────────── packages/platform/* ───────────┐
                │ kernel · db · auth · i18n · theme-core      │
                └────────────────────────────────────────────┘
```

Imports only go **downwards**. Nothing in a lower layer imports anything above it.

| Layer | What lives there | May import | Must not import |
|---|---|---|---|
| `apps/web` | Routes, screens, view-model mappers, server actions, `/api/v1` handlers, i18n wiring | `service`, `ui`, module **contracts**, `kernel`, `auth` | module internals, `db`, Drizzle |
| `apps/worker` | Background process: outbox, scheduled jobs | `service`, `kernel` | React, Next, `ui` |
| `packages/service` | The monolith itself. `createWyatt()` wires every module to its adapters and exposes `wyatt.<module>.<command>(ctx, input)` | modules, platform | React, Next, `ui` |
| `packages/modules/*` | One business area each (catalogue below) | own code, `kernel`, other modules' **contracts** | other modules' internals, React, Next, `ui` |
| `packages/platform/*` | Shared building blocks with no business rules | each other (downwards only) | modules, React, Next |
| `packages/ui` | vanilla-extract theme and presentational components | `theme-core` | modules, `service`, data fetching |

### Inside every module

Every module has the same shape, so you can find your way around any of them:

```
packages/modules/<name>/                    @wyatt/<name>
├─ src/domain/          entities, value objects, policies, domain events – pure, no I/O
├─ src/application/     commands and queries: validate → authorize → load → decide → save
│  ├─ ports.ts          what this module needs from outside (repositories, other modules' reads)
│  └─ policies/<jurisdiction>/   country rules, added when a second jurisdiction appears
├─ src/infrastructure/  Drizzle tables in the module's own Postgres schema, repositories, migrations
└─ test/                unit tests with in-memory ports

packages/contracts/<name>/                  @wyatt/<name>-contracts
└─ src/index.ts         PUBLIC: command/query inputs and outputs (zod), event schemas, ids – no dependencies
```

Contracts are separate **leaf packages**. Modules can then subscribe to each other's events without creating package cycles.

### How modules talk to each other

| Need | How | Example |
|---|---|---|
| **Read** another module's data | A port in the reader's `ports.ts`, wired by the service to the other module's public query | onboarding reads a worker's start date |
| **Change** something in another module | Publish a **domain event** to the transactional outbox; the other module reacts | `workforce.WorkerEngaged` → lifecycle creates onboarding tasks |
| **Ask for an approval** | The **approval gate**: the one synchronous cross-module write. It opens a workflow request inside the same transaction; the decision comes back as `workflow.RequestDecided` | a reporting-line change returns `pending_approval` |
| **Report across modules** | `analytics` builds read models from events and each module's bulk export queries | headcount as of a date |

There are no cross-module database joins or foreign keys. Modules refer to each other by id only.

### Module catalogue

**Platform packages** (no business rules, used by everyone):

| Package | Owns |
|---|---|
| `@wyatt/kernel` | `ExecutionContext` (tenant, principal, clock), `Result` and error codes, ids, effective dating types, event envelope, the `JobRunner` port |
| `@wyatt/db` | Drizzle client, `withTenant()` (row-level security), outbox and inbox tables, database roles and policy helpers |
| `@wyatt/auth` | Provider-neutral `Principal`, `SessionAuth`, `ClientAuth` ports ([ADR 0010](docs/adr/0010-authentication-oauth.md)) |
| `@wyatt/auth-providers` | One file per identity provider: Google, Entra ID, Okta, generic OIDC/SAML, dev login |
| `@wyatt/auth-adapter-better-auth` | The **only** code that imports Better Auth: sign-in, per-tenant SSO, and the OAuth server for API clients |
| `@wyatt/i18n` | Message catalogues and tenant terminology overrides (no React, so notifications can use them) |
| `@wyatt/theme-core` | Tenant theme schema and contrast validation, shared by `ui` and `tenancy` |
| `@wyatt/ui` | vanilla-extract theme (today's `theme/`) and components |
| `@wyatt/api-contract` | OpenAPI 3.1 spec for `/api/v1` (contract-first, all experimental) |

**Platform modules** (have data, but serve every business area):

| Module | Owns |
|---|---|
| `tenancy` | Tenants, settings, jurisdictions in use, approval policies, theme and terminology config |
| `access` | Wyatt's own roles, grants and authority scopes (self, team, org unit), resolved into the request context |
| `workflow` | Requests, routing, assignees, decisions: the approval gate |
| `integrations` | Partners, data-sharing permissions, exchanges/transfers, webhooks (experimental; redesign pending) |
| `documents` | Files and evidence attachments, retention class per document |
| `notifications` | Outbound messages with tracked delivery |
| `audit` | Append-only security events: reads, exports, denials, data shares |

**Business modules:**

| Module | Owns | Spec folders |
|---|---|---|
| `workforce` | **Person** and **Engagement**, worker profile, org units, positions, effective-dated changes and corrections, classification, work authorization evidence, work arrangements (global mobility) | `workforce-records`, `global-workforce` |
| `recruiting` | Requisitions, candidates, selection, offers | `recruiting` |
| `lifecycle` | Joiner and leaver processes: onboarding and offboarding plans, tasks, orientation; reacts to engagement and separation events | `onboarding`, offboarding scenarios across folders |
| `agreements` | Agreement templates, agreements, signatures, amendments, renewals | `contracts` |
| `time` | Schedules, time records, absence and leave | `time-and-attendance` |
| `pay` | Compensation, pay runs, deductions applied, wage statements, tax documents | `pay-and-benefits` |
| `benefits` | Plans, eligibility, elections, dependents, retirement contributions; issues deduction instructions to `pay` | `benefits-and-retirement` |
| `talent` | Goals, reviews, skills, learning, succession | `performance-talent-learning` |
| `employee-relations` | Cases, decisions, communications | `employee-service-relations` |
| `spend` | Expenses, reimbursements, budgets | `finance-and-spend` |
| `payables` | Supplier and contractor invoices (one owner for both) | invoice scenarios in `finance-and-spend`, `pay-and-benefits`, `procurement-and-supply-chain` |
| `procurement` | Purchase requisitions, purchase orders, suppliers, receipts | `procurement-and-supply-chain` |
| `projects-assets` | Projects, assignments, assets and equipment | `projects-assets-operations` |
| `workplace-access` | Provisioning and removing access to external workplace systems; reacts to workforce events | `identity-workplace-technology` |
| `analytics` | Read models only, never writes to other modules | `people-analytics` |

**Deferred until needed:** `commerce` (`product-sales-customer-delivery`), `ledger` (accounting postings).

Some spec folders don't map one-to-one to a module. In those cases scenarios are assigned to modules individually: `identity-workplace-technology`, `pay-and-benefits`, `finance-and-spend`.

### Cross-cutting rules

These come from the `back-end-and-legal.md` notes in each spec folder. Each rule has exactly one home:

- **Tenancy.** Every call carries the tenant in its context. Every tenant table has `tenant_id`, with forced row-level security, so a missing filter can't leak data.
- **Authority.** Each command declares the permission it needs. Scope, data category and purpose are checked in the application layer, along with separation of duties (nobody approves their own request). The UI only *reflects* `capabilities`.
- **Effective dating.** Changes take an effective date and may be future-dated. Corrections are separate from changes. History is stored bitemporally (ADR 0009, planned).
- **Evidence.** Each change records its source, submitter, approver, decision date and effective date. Access to personal data is logged separately in `audit`.
- **Retention and privacy.** Each record type declares its purpose and retention period. Legal holds block deletion, and erasure is an event every module must handle.
- **Jurisdiction.** Unknown jurisdiction → an explicit `requires_review` outcome, never a guess.
- **Handoffs.** "Recorded" never means "done downstream". Handoffs to payroll, access and other areas carry their own status.
- **Outside authority → `403 outside_authority`**, with a pointer for requesting access and none of the record's data.

### Apps

| App | Role |
|---|---|
| `apps/web` | The Next.js app. It turns the session or token into an `ExecutionContext`, calls one command or query, and maps the `Result` to a view model (UI) or a response (`/api/v1`). It holds no business rules. |
| `apps/worker` | Runs the background jobs: outbox dispatch, scheduled changes taking effect, deadline sweeps, housekeeping. Jobs go through the `JobRunner` port, so the hosting choice (containers with pg-boss, or serverless) can be made later. See the [job inventory](docs/architecture.md#12-background-job-inventory). |

### Target repository layout

```
wyatt/
├─ apps/
│  ├─ web/                    Next.js 16 – rendering and transport only
│  └─ worker/                 background jobs
├─ packages/
│  ├─ platform/               kernel, db, auth, auth-providers, auth-adapters/*, i18n, theme-core
│  ├─ contracts/              <module>-contracts (leaf packages)
│  ├─ modules/                one package per module
│  ├─ service/                composition root
│  ├─ ui/                     theme and components
│  └─ api-contract/           OpenAPI spec
├─ e2e/
│  ├─ features/               Gherkin: top level = UI features, <domain>/ = specs
│  ├─ steps/service/          steps that drive the service in-process (most scenarios)
│  ├─ steps/ui/               steps that drive the browser
│  └─ support/                fixtures, test tenants, builders
├─ docs/                      architecture, ADRs, reviews
└─ tooling/                   shared tsconfig, eslint, dependency-cruiser rules
```

### How the boundaries are enforced

- **pnpm workspaces:** a package can only import what its own `package.json` declares.
- **`package.json#exports`:** only public entry points resolve, so deep imports fail.
- **dependency-cruiser:**
  - imports follow the layer rules;
  - modules, kernel, db and service never import React, Next or vanilla-extract;
  - only `auth-adapters/*` import auth libraries;
  - `'use client'` files can't reach the service.
- **`import 'server-only'`** guards `apps/web/src/server/*`.
- **Database:** Postgres row-level security, with a catalog test that every module table has a forced policy.

---

## Roadmap

| Phase | Goal | Done when |
|---|---|---|
| **0 – Restructure** | Move to the target layout with no behaviour change | pnpm workspaces; Next app in `apps/web`; theme in `packages/ui` (proved by a `.css.ts` build spike first); `kernel`, `db`, `service`, `auth` skeletons; dependency rules in CI; ADRs for the approval gate, background work and temporal records accepted |
| **1 – First slice: workforce** | One module end to end | Workforce module plus minimal `workflow` requests and approvals; `access` with authority scopes; Better Auth with the dev provider; service-level steps for the `workforce-records` specs; screens; `/api/v1` workers endpoints |
| **2 – Collaboration** | Modules working together | Outbox and worker app; `lifecycle` reacting to engagement and separation; failed handoffs surfaced; `notifications`; integrations redesign |
| **3+ – Remaining modules** | Breadth | In dependency order: agreements → time → pay → benefits → …, with `@important` scenarios as the tiebreaker |

## Decisions so far

| Decision | Where |
|---|---|
| Isolated monolith in pnpm workspaces; Turborepo later if needed | [ADR 0001](docs/adr/0001-modular-monolith-pnpm-workspaces.md) |
| Business logic and UI in separate packages, enforced | [ADR 0002](docs/adr/0002-separate-business-logic-from-ui.md) |
| Postgres + Drizzle, schema per module, row-level security | [ADR 0003](docs/adr/0003-postgres-drizzle-tenancy.md) |
| Contracts and outbox events between modules | [ADR 0004](docs/adr/0004-module-communication.md) |
| Contract-first API; **the whole API is experimental for now**; `403` outside authority | [ADR 0005](docs/adr/0005-api-surface.md) |
| Specs run at service level, UI features in the browser | [ADR 0006](docs/adr/0006-testing-strategy.md) |
| OAuth 2.0 / OIDC behind isolated ports and adapters; Better Auth | [ADR 0010](docs/adr/0010-authentication-oauth.md) |
| **Deferred:** hosting and job runner (containers + pg-boss vs serverless) | [architecture §11](docs/architecture.md#11-open-questions) |

Still to write (from the [review](docs/reviews/2026-10-22-architecture-api-review.md)): ADR 0007 approval gate, ADR 0008 background work and database roles, ADR 0009 temporal records.

---

## Working on the repo today

```bash
corepack enable                          # uses the pnpm version pinned in package.json
pnpm install
pnpm dev                                 # http://localhost:3000
```

**Styling.** vanilla-extract with the white-label theme in `packages/ui/theme/` (see [`packages/ui/README.md`](packages/ui/README.md)), imported through `@wyatt/ui/theme/*` exports. `apps/web/src/app/layout.tsx` imports the layer definitions first, then the base theme, and injects the active tenant's `<style>` (tenant chosen in `apps/web/src/lib/tenant.ts`). The Next.js config is in `apps/web/next.config.ts`.

**Tests and behavior specs.** Gherkin in `e2e/features/` is the behavior contract. The intended test layers are package-level unit tests for domain/application logic, service-level domain specs that exercise the composed service, and a small browser suite for user-facing flows. See [ADR 0006](docs/adr/0006-testing-strategy.md).

The current Playwright harness has two projects: `app` runs top-level feature files (`e2e/features/*.feature`) in Desktop Chrome, and `service` discovers domain feature files (`e2e/features/*/**/*.feature`) without launching a browser. Domain step definitions are not yet wired to the in-process service; unimplemented scenarios are skipped in regular runs, while checkpoint runs fail generation if the requested prefix contains an unimplemented step.

```bash
pnpm exec playwright install chromium                  # once per machine
pnpm test:e2e                                          # generate and run both projects
pnpm test:e2e:app                                      # top-level app features only
pnpm bddgen && pnpm exec playwright test --project=service # domain feature files only
pnpm test:e2e:ui                                       # Playwright UI mode
pnpm test:e2e:report                                   # open the last HTML report
```

- **App features:** top-level files in `e2e/features/`; their steps must be implemented.
- **Domain specs:** files in `e2e/features/<domain>/`; scenarios with unimplemented steps are skipped so the report shows remaining coverage.
- **Steps:** `e2e/steps/` definitions import `Given`/`When`/`Then` from `e2e/support/fixtures.ts` and match step text, not the Gherkin keyword.
- **Planned unit tests:** each package's `test/` folder, focused on domain/application behavior with in-memory ports; this is not yet a configured root test command.
- **Planned service specs:** domain scenarios should call the service in-process against Postgres, reserving browser tests for a few focused UI journeys.

**API contract.**

```bash
pnpm api:check                           # lint + bundle + check scenario links and conventions
pnpm api:docs                            # reference docs at packages/api-contract/dist/index.html
```

**For coding agents:** see [`AGENTS.md`](AGENTS.md) for the boundary rules in short form.
