# Wyatt

A white-label, multi-organization HR/ERP service. Organizations can change Wyatt's look and its words. The business behaviour comes from the Gherkin specs in `e2e/features/`, one folder per area and one file per persona.

> **Status: Phase 0 restructuring.** pnpm workspaces are active; the Next.js app lives in `apps/web`, and the theme and presentational components live in `packages/ui`. Platform foundations and service composition are being established; business modules are added only when implemented, not as placeholders. The architecture below is the target; progress is tracked in the [Roadmap](#roadmap). Detailed reasoning lives in [`docs/architecture.md`](docs/architecture.md) and the decision records in [`docs/adr/`](docs/adr). Review findings are in [`docs/reviews/`](docs/reviews).

---

## How the system is broken up

Wyatt is an **isolated (modular) monolith**: one deployable service built from many small packages that can't reach into each other. Two rules shape everything:

1. **Business logic never knows how it is shown.** Domain modules are plain TypeScript. They can't import React, Next.js or vanilla-extract, and they run without the web app: in tests, in the background worker, behind the API.
2. **Modules only meet through published contracts.** A module exposes commands, queries and events through public package entries such as `@wyatt/<module>/contracts`. Its tables, rules and internals stay private.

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
                │ wires modules, opens organization transactions,         │       │ (presentational,    │
                │ runs the approval gate and the outbox             │       │  no data, no logic) │
                └───────┬───────────────────────────────────────────┘       └─────────────────────┘
                        ▼                                                          ▲
                ┌──────────── packages/modules/* ────────────┐                     │ apps/web renders
                │ implemented modules only; domain →         │                     │ view models
                │ application → infrastructure               │
                └───────┬────────────────────────────────────┘
                        ▼
                ┌──────────── packages/platform/* ───────────┐
                │ kernel · db · auth · i18n · theme-core      │
                └────────────────────────────────────────────┘
```

Imports follow the dependency rules below: the service composes modules and platform adapters; the service wrapper owns each transaction/unit of work (UoW). Public contracts are dependency-free module package entries.

| Layer | What lives there | May import | Must not import |
|---|---|---|---|
| `apps/web` | Routes, screens, view-model mappers, server actions, `/api/v1` handlers, i18n wiring | `service`, `ui`, module **contracts**, public platform APIs | module internals, `db`, Drizzle |
| `apps/worker` | Background process: claims platform jobs/outbox/deliveries and dispatches registered handlers | `service`, `kernel`, worker claim API | React, Next, `ui` |
| `packages/service` | `createWyatt()` composition root; validates adapters, binds transaction-scoped ports, owns organization transaction/UoW, approval gate and outbox | modules, platform, contracts | React, Next, `ui` |
| `packages/modules/*` | Implemented business areas only | own code, `kernel`, dependency-free contract leaves | other modules' internals, React, Next, `ui` |
| `packages/contracts/*` | Public module commands, queries, events and identifiers | no runtime/package dependencies | all implementation packages |
| `packages/platform/*` | Shared building blocks with no business rules | downward/platform dependencies | modules, React, Next |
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
| **Ask for an approval** | Subject owns its state machine; workflow owns requests/routing/decisions. `ApprovalGate` is the sole synchronous cross-module write; same organization UoW, decision returns as `workflow.RequestDecided`. Use `requests.submit` / `requests.decide`; requester/submitter self-approval is forbidden. Phase 1 adds the minimal request/decision capability. | subject change awaits workflow decision |
| **Report across modules** | `analytics` builds read models from events and each module's bulk export queries | headcount as of a date |

There are no cross-module database joins or foreign keys. Modules refer to each other by id only.

### Module catalogue

**Platform packages** (no business rules, used by everyone):

| Package | Owns |
|---|---|
| `@wyatt/kernel` | Organization ID/principal/clock `ExecutionContext`, typed `Result` and errors, ids, effective-date types, versioned event envelope, `JobRunner` port |
| `@wyatt/db` | Drizzle client, service-owned `withOrganization()` transaction binding, platform outbox/inbox/job/delivery tables, migration/role/policy tooling |
| `@wyatt/auth` | Provider-neutral `Principal`, `SessionAuth`, `ClientAuth`, provider definition and principal-to-context ports ([ADR 0010](docs/adr/0010-authentication-oauth.md)) |
| `@wyatt/auth-providers` | Provider definitions/registry, including development identity for local and test use |
| `@wyatt/auth-adapter-better-auth` | Dedicated Phase 1 adapter; the only code allowed to import Better Auth |
| `@wyatt/i18n` | Framework-free messages and organization terminology (no React) |
| `@wyatt/theme-core` | Pure organization theme schema, validation and contrast findings |
| `@wyatt/ui` | vanilla-extract token mapping, CSS generation, inline variables, pre-paint script and components |
| `@wyatt/api-contract` | OpenAPI 3.1 spec for `/api/v1` (contract-first, all experimental) |

**Platform modules** (have data, but serve every business area):

| Module | Owns |
|---|---|
| `organization` | Workspace identity, generated host, primary operating jurisdiction, creator/initial-administrator relationship; settings, approval policies, theme and terminology config remain future slices |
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
| `onboarding` | U.S. contractor onboarding preparation and contracting-business identity; separate from workspace identity and worker-classification decisions | `onboarding/contractor.feature` |
| `lifecycle` | General worker joiner/leaver plans, tasks, orientation and reactions to workforce events | `onboarding/employee.feature`, `onboarding/admin.feature`, offboarding scenarios across folders |
| `agreements` | Agreement templates, agreements, signatures, amendments, renewals | `contracts` |
| `time` | Schedules, time records, absence and leave | `time-and-attendance` |
| `pay` | Compensation, pay runs, deductions applied, wage statements, tax documents | `pay-and-benefits` |
| `benefits` | Plans, eligibility, elections, dependents, retirement contributions; issues deduction instructions to `pay` | `benefits-and-retirement` |
| `talent` | Goals, reviews, skills, learning, succession | `performance-talent-learning` |
| `employee-relations` | Cases, decisions, communications | `employee-service-relations` |
| `spend` | Expenses, reimbursements, budgets | `finance-and-spend` |
| `payables` | Supplier and contractor invoices (one owner for both) | invoice scenarios in `finance-and-spend`, `pay-and-benefits`, `procurement-and-supply-chain` |
| `procurement` | Purchase requisitions, purchase orders, suppliers, receipts | `procurement-and-supply-chain` |
| `commerce` | Product offers, confirmed customer orders and supply reservations | `product-sales-customer-delivery` |
| `projects` | Project plans and approval state. Assignment and asset workflows are planned. | `projects-assets-operations` |
| `workplace-access` | Provisioning and removing access to external workplace systems; reacts to workforce events | `identity-workplace-technology` |
| `analytics` | Read models only, never writes to other modules | `people-analytics` |

**Deferred until needed:** `ledger` (accounting postings).

Implemented vertical slices (not full module coverage): `@wyatt/procurement` captures business-need requests and unauthorized commitments, and lets an authorized buyer record a supplier's supplied business identity and contact details as a proposed (not purchasing-approved) supplier; `@wyatt/finance` captures employee expense claims with opaque receipt references, preserves an employee-supplied explanation when a receipt is unavailable without deciding evidence sufficiency, leaves claims pending without creating a review request when no organization workflow policy is configured, and with an explicitly configured policy lets an authorized reviewer read claim details and evidence while workflow owns the decision; finance records approved/rejected status and all decision reasons through the outbox, and the claimant can review the original amount, currency, transaction date, and decision history without inferred conversion; `@wyatt/timekeeping` records employee-entered worked shifts, publishes administrator-supplied reviewed schedules, lets employees review their own published shifts, and supports append-only employee-requested corrections with authorized-approver review, approval, and reasoned decline; `@wyatt/talent` records worker-reported learning completions and objectives, preserves exact worker responses beside disputed statements, reports worker-described access barriers, records administrator-supplied factual corrections with before/after history, creates individual manager-supplied learning assignments whose purpose and due date are visible through the worker's own query, and completes manager reviews linked to an existing worker objective and exact worker comments with dated feedback, supplied evidence/outcome, and agreed next steps. These operations do not add manager hierarchy rules, validate learning-resource catalogs/content, group assignments or aggregate completion/access status, infer objective outcomes, apply performance ratings or talent-record approval decisions, assess accessibility/legal compliance, decide accommodations or factual accuracy, create support workflows, verify qualifications, handle schedule conflicts, send reminders/notifications, process payments/payroll, upload documents, or implement the rest of their catalogue rows.

For an existing submitted time record, employees can request replacement start and end times and unpaid break minutes with a reason. The request remains pending and the original shift stays unchanged. An authorized approver can review the request and make a separate append-only decision: approval exposes the approved replacement values, while decline requires a reviewer reason visible in the employee's history. Both decisions preserve the submitted shift, and self-approval or self-decline is forbidden. Neither decision updates payroll inputs. An authorized administrator can separately record a manual missing-clock-out note against a published shift, preserving the worker, shift, explanation, and chosen correction/review next action without changing the schedule or starting a correction. Automatic punch detection and payroll handling remain out of scope.

Finance flags a new claim as a possible duplicate only when the same employee has a prior claim with the exact transaction date, currency, and amount; it remains pending review and is never auto-rejected. A distinct authorized reviewer can return a pending claim with a required reason; the employee’s own claim view exposes the returned status and append-only submission/return history. After return, the employee can correct purpose and receipt evidence only; amount, transaction date, and currency remain unchanged, the original submission and return reason stay in history, and the corrected claim returns to pending review. For claims covered by an explicitly configured organization workflow policy, an authorized reviewer can read claim details and evidence, then approve or reject through workflow; finance appends the final status and every decision reason to claim history, which the claimant can review. No default approval chain is created. These flows do not reimburse claims, issue payments, create accounting entries, or alter submitted expense evidence.

Some spec folders don't map one-to-one to a module. In those cases scenarios are assigned to modules individually: `identity-workplace-technology`, `pay-and-benefits`, `finance-and-spend`.

### Cross-cutting rules

These come from the `back-end-and-legal.md` notes in each spec folder. Each rule has exactly one home:

- **Organization.** Every call carries the organization in its context. Every organization table has `organization_id`, with forced row-level security, so a missing filter can't leak data.
- **Authority.** Each command declares the permission it needs. Scope, data category and purpose are checked in the application layer, along with separation of duties (nobody approves their own request). The UI only *reflects* `capabilities`.
- **Effective dating.** Approved changes are materialized with valid-time `date` ranges and system-time `tstzrange`; corrections append and retain superseded rows (ADR 0009).
- **Retention and privacy.** Each record type declares its purpose and retention period. Legal holds block deletion, and erasure is an event every module must handle.
- **Jurisdiction.** Unknown jurisdiction → an explicit `requires_review` outcome, never a guess.
- **Handoffs.** "Recorded" never means "done downstream". Handoffs to payroll, access and other areas carry their own status.
- **Outside authority → `403 outside_authority`**, with a pointer for requesting access and none of the record's data.

### Apps

| App | Role |
|---|---|
| `apps/web` | The Next.js app. It turns the session or token into an `ExecutionContext`, calls one command or query, and maps the `Result` to a view model (UI) or a response (`/api/v1`). It holds no business rules. |
| `apps/worker` | Claims platform work rows and dispatches registered handlers. Failed deliveries retry at most 10 times with exponential delays from 1 second to 15 minutes; the tenth failure persists dead-letter state. Hosting/job-runner choice is deferred; work uses the `JobRunner` port. |

### Target repository layout

```
wyatt/
├─ apps/
│  ├─ web/                    Next.js 16 – rendering and transport only
│  └─ worker/                 Node worker; hosting/job-runner choice deferred
├─ packages/
│  ├─ platform/               kernel, db, auth, auth-providers, i18n, theme-core, auth-adapters/*
│  ├─ contracts/              dependency-free leaf public module contracts
│  ├─ modules/                implemented packages only; no placeholders
│  ├─ service/                transaction-owning composition root
│  ├─ ui/                     vanilla-extract rendering and components
│  └─ api-contract/           OpenAPI spec
├─ e2e/
│  ├─ features/
│  ├─ steps/service/          in-process service project
│  ├─ steps/ui/               browser project
│  └─ support/
├─ docs/                      architecture, ADRs, reviews
└─ tooling/                   shared config and boundary rules
```

### How the boundaries are enforced

- **pnpm workspaces:** a package can only import what its own `package.json` declares.
- **`package.json#exports`:** only public entry points resolve, so deep imports fail.
- **dependency-cruiser:**
  - imports follow the layer rules;
  - package imports follow the layer rules; modules, kernel, db and service never import React, Next or vanilla-extract;
  - only the dedicated Better Auth adapter imports Better Auth; `'use client'` files can't reach service or modules;
  - `'import server-only'` is confined to `apps/web/src/server/*`;
  - PostgreSQL roles separate migrations (`wyatt_owner`), organization-scoped DML (`wyatt_app`), and platform-work claiming (`wyatt_worker`); forced RLS fails closed without `app.organization_id`.

---

## Roadmap

| Phase | Goal | Done when |
|---|---|---|
| **0 – Restructure** | Move to the target layout with no behaviour change | workspace and platform/service foundations; enforced boundaries; accepted ADRs 0007–0009; no placeholder modules |
| **1 – First slice: workforce** | One module end to end | Workforce plus minimal workflow requests/decisions, access authority, service/UI/API slice |
| **2 – Collaboration** | Modules working together | outbox and worker dispatch; lifecycle reactions; failed handoffs surfaced |
| **3+ – Remaining modules** | Breadth | In dependency order: agreements → time → pay → benefits → …, with `@important` scenarios as the tiebreaker |

## Decisions so far

| Decision | Where |
|---|---|
| Isolated monolith in pnpm workspaces; Turborepo later if needed | [ADR 0001](docs/adr/0001-modular-monolith-pnpm-workspaces.md) |
| Business logic and UI in separate packages, enforced | [ADR 0002](docs/adr/0002-separate-business-logic-from-ui.md) |
| Postgres + Drizzle, schema per module, row-level security | [ADR 0003](docs/adr/0003-postgres-drizzle-organization.md) |
| Contracts and outbox events between modules | [ADR 0004](docs/adr/0004-module-communication.md) |
| Contract-first API; **the whole API is experimental for now**; `403` outside authority | [ADR 0005](docs/adr/0005-api-surface.md) |
| Specs run at service level, UI features in the browser | [ADR 0006](docs/adr/0006-testing-strategy.md) |
| OAuth 2.0 / OIDC behind isolated ports and adapters; Better Auth | [ADR 0010](docs/adr/0010-authentication-oauth.md) |
| Approval gate: subject-owned state, workflow requests/decisions | [ADR 0007](docs/adr/0007-approval-gate.md) |
| Database roles, forced RLS and background work/retries | [ADR 0008](docs/adr/0008-database-roles-background-work.md) |
| Append-only corrections and bitemporal materialized records | [ADR 0009](docs/adr/0009-bitemporal-records.md) |
| RLS-scoped minimal workspace bootstrap; creator becomes initial administrator | [ADR 0012](docs/adr/0012-rls-scoped-organization-bootstrap.md); [DEC-0010](docs/decisions/DEC-0010-minimal-general-workspace-creation.md) |
| **Deferred:** worker-host/job-runner product choice | architecture §11 (open questions) |

---

## Working on the repo today

```bash
corepack enable                          # uses the pnpm version pinned in package.json
pnpm install
pnpm dev                                 # http://localhost:3000
```

**Styling.** vanilla-extract theme rendering and components live in `packages/ui`; pure organization theme schema, validation and contrast functions live in `packages/platform/theme-core`. Import UI features through `@wyatt/ui` and styles/assets through declared package exports. `apps/web/src/app/layout.tsx` loads the layer and base styles, then injects the active organization's compiled stylesheet. The Next.js config is in `apps/web/next.config.ts`.

**Tests and behavior specs.** `pnpm check` runs web lint, type checks, build, package tests, dependency boundary checks, and `pnpm api:check`. Gherkin in `e2e/features/` is the behavior contract.

The unified Playwright runner includes `ui` (browser UI), `auth-integration` (real Better Auth with local development OAuth), and `service` (in-process workflows with PostgreSQL). Existing `Needs implementation` steps fail visibly. Drafts with missing steps are skipped. The runner loads connection and mail settings from `.env.example`, then `.env.local`, then the shell. It starts the default local PostgreSQL and Mailpit services with Docker Compose if needed and migrates the test database before running. If you supply custom endpoints, start them before running the suite.

```bash
pnpm exec playwright install chromium  # once per machine
pnpm test:e2e:ui                       # interactive runner with all three projects
pnpm test:e2e --list                   # discover cases without starting services
pnpm test:e2e                          # run all cases with retries disabled
```

The browser UI and auth servers use ports 3100 and 3101. Set `WYATT_E2E_UI_PORT` and `WYATT_E2E_AUTH_PORT` to use different ports. To use running servers, set `BASE_URL` for the browser UI and set `WYATT_E2E_AUTH_URL` with `WYATT_E2E_START_AUTH_SERVER=false` for real auth. Headless reports are available with `pnpm test:e2e:report`. Playwright records videos for browser cases and retains failure traces.

To run workspace unit tests or checks separately, use the following setup.

```bash
pnpm exec playwright install chromium                         # once per machine
docker compose up -d postgres mailpit
DATABASE_URL=postgres://wyatt_owner:wyatt_owner_local@localhost:5432/wyatt \
DATABASE_OWNER_URL=postgres://wyatt_owner:wyatt_owner_local@localhost:5432/wyatt \
DATABASE_AUTH_URL=postgres://wyatt_auth:wyatt_auth_local@localhost:5432/wyatt \
pnpm db:migrate
DATABASE_OWNER_URL=postgres://wyatt_owner:wyatt_owner_local@localhost:5432/wyatt \
DATABASE_APP_URL=postgres://wyatt_app:wyatt_app_local@localhost:5432/wyatt \
DATABASE_URL=postgres://wyatt_app:wyatt_app_local@localhost:5432/wyatt \
WORKER_DATABASE_URL=postgres://wyatt_worker:wyatt_worker_local@localhost:5432/wyatt \
DATABASE_AUTH_URL=postgres://wyatt_auth:wyatt_auth_local@localhost:5432/wyatt \
pnpm -r --if-present test
DATABASE_OWNER_URL=postgres://wyatt_owner:wyatt_owner_local@localhost:5432/wyatt \
DATABASE_APP_URL=postgres://wyatt_app:wyatt_app_local@localhost:5432/wyatt \
DATABASE_URL=postgres://wyatt_app:wyatt_app_local@localhost:5432/wyatt \
WORKER_DATABASE_URL=postgres://wyatt_worker:wyatt_worker_local@localhost:5432/wyatt \
DATABASE_AUTH_URL=postgres://wyatt_auth:wyatt_auth_local@localhost:5432/wyatt \
BETTER_AUTH_URL=http://auth.localtest.me:3101 \
WYATT_ORGANIZATION_BASE_DOMAIN=localtest.me \
BETTER_AUTH_SECRET=wyatt-local-development-secret-for-auth-testing-32chars \
WYATT_AUTH_DEV_PROVIDER=true \
pnpm check
pnpm test:e2e:app                                               # browser UI with test accounts
pnpm exec bddgen test --tags @id-workforce-001                  # single accepted workforce scenario
pnpm exec bddgen test --tags @id-onboarding-001                 # single accepted contractor-identity scenario
pnpm exec bddgen test --tags @id-auth-009                        # single accepted provider-link scenario
pnpm exec bddgen test --tags @id-auth-016                        # matching verified-email account-link scenario
pnpm test:e2e:auth                                           # real Better Auth browser journeys with local OAuth/Mailpit
pnpm exec bddgen test --tags @id-auth-013                        # choose organization create or join path
DATABASE_APP_URL=postgres://wyatt_app:wyatt_app_local@localhost:5432/wyatt pnpm exec playwright test --project=service --grep "Confirm the contracting business before contractor onboarding proceeds" --retries=0
CI= DATABASE_AUTH_URL=postgres://wyatt_auth:wyatt_auth_local@localhost:5432/wyatt BETTER_AUTH_URL=http://localhost:3101 WYATT_ORGANIZATION_BASE_DOMAIN=localhost BETTER_AUTH_SECRET="$(openssl rand -base64 32)" WYATT_AUTH_DEV_PROVIDER=true PORT=3101 pnpm exec playwright test --project=ui --grep "Explicitly link a provider identity when verified emails do not match" --retries=0
CI= DATABASE_AUTH_URL=postgres://wyatt_auth:wyatt_auth_local@localhost:5432/wyatt BETTER_AUTH_URL=http://localhost:3101 WYATT_ORGANIZATION_BASE_DOMAIN=localhost BETTER_AUTH_SECRET="$(openssl rand -base64 32)" WYATT_AUTH_DEV_PROVIDER=true PORT=3101 pnpm exec playwright test --project=ui --grep @id-auth-016 --retries=0
CI= DATABASE_AUTH_URL=postgres://wyatt_auth:wyatt_auth_local@localhost:5432/wyatt BETTER_AUTH_URL=http://localhost:3101 WYATT_ORGANIZATION_BASE_DOMAIN=localhost BETTER_AUTH_SECRET="$(openssl rand -base64 32)" WYATT_AUTH_DEV_PROVIDER=true PORT=3101 pnpm exec playwright test --project=ui --grep @id-auth-012 --retries=0
CI= DATABASE_AUTH_URL=postgres://wyatt_auth:wyatt_auth_local@localhost:5432/wyatt BETTER_AUTH_URL=http://localhost:3101 WYATT_ORGANIZATION_BASE_DOMAIN=localhost BETTER_AUTH_SECRET="$(openssl rand -base64 32)" WYATT_AUTH_DEV_PROVIDER=true PORT=3101 pnpm exec playwright test --project=ui --grep @id-auth-013 --retries=0
# AUTH-014 tenant-host flow: use localtest.me as described below.
```

**Post-login UI testing**

See the [test account guide](docs/test-accounts.md) for the five roles, manual sign-in, and browser test setup.

The GitHub **Check** workflow runs on pull requests and pushes. One job runs the build and workspace unit tests and uploads the unit test log. A second job runs the Playwright browser UI and implemented service scenarios with retries disabled. Each job has its own PostgreSQL instance. The Playwright job uploads HTML and JSON results, traces on failure, and video for every browser test. Service scenarios run in-process without a browser. The service summary counts unfinished placeholder cases and drafts with missing steps, and unexpected non-draft skips fail the job.

**AUTH-014 local browser setup:** `.localhost` does not share the Better Auth session cookie across generated subdomains in Chromium. Use `localtest.me` (resolves to loopback) for the tenant-host flow.

```bash
# Terminal 1; leave the web server running.
DATABASE_AUTH_URL=postgres://wyatt_auth:wyatt_auth_local@localhost:5432/wyatt \
DATABASE_APP_URL=postgres://wyatt_app:wyatt_app_local@localhost:5432/wyatt \
DATABASE_OWNER_URL=postgres://wyatt_owner:wyatt_owner_local@localhost:5432/wyatt \
BETTER_AUTH_URL=http://auth.localtest.me:3101 \
WYATT_ORGANIZATION_BASE_DOMAIN=localtest.me \
BETTER_AUTH_SECRET=wyatt-local-development-secret-for-auth-testing-32chars \
WYATT_EMAIL_SMTP_URL=smtp://127.0.0.1:1025 \
WYATT_EMAIL_FROM='Wyatt <no-reply@wyatt.test>' \
WYATT_AUTH_DEV_PROVIDER=true WYATT_NEXT_DIST_DIR=.next-auth-integration-bdd PORT=3101 pnpm dev
```

Use a distinct `WYATT_NEXT_DIST_DIR` for each concurrently running Next.js development server so their generated build output stays separate.

```bash
# Terminal 2; BASE_URL disables Playwright's managed webServer.
BASE_URL=http://auth.localtest.me:3101 PORT=3101 CI= \
DATABASE_AUTH_URL=postgres://wyatt_auth:wyatt_auth_local@localhost:5432/wyatt \
DATABASE_APP_URL=postgres://wyatt_app:wyatt_app_local@localhost:5432/wyatt \
DATABASE_OWNER_URL=postgres://wyatt_owner:wyatt_owner_local@localhost:5432/wyatt \
BETTER_AUTH_URL=http://auth.localtest.me:3101 \
WYATT_ORGANIZATION_BASE_DOMAIN=localtest.me \
BETTER_AUTH_SECRET=wyatt-local-development-secret-for-auth-testing-32chars \
WYATT_AUTH_DEV_PROVIDER=true MAILPIT_API_URL=http://localhost:8025 \
pnpm test:e2e:auth
```

Local authentication requires `DATABASE_AUTH_URL`, `BETTER_AUTH_URL`, `WYATT_ORGANIZATION_BASE_DOMAIN`, and a `BETTER_AUTH_SECRET` of at least 32 characters. The configured base domain must match the auth URL host or one of its subdomains; auth cookies and trusted origins cover generated workspace subdomains. Contact-email verification additionally requires `WYATT_EMAIL_SMTP_URL` and `WYATT_EMAIL_FROM`; local Docker Compose runs Mailpit on SMTP port 1025 and its UI/API at `http://localhost:8025`, so messages stay local. Set `WYATT_AUTH_DEV_PROVIDER=true` only for local development and tests; the adapter rejects this provider in production. The development provider uses the real Better Auth OAuth callback and the dedicated `wyatt_auth` PostgreSQL role, but does not validate live GitHub or Discord credentials.
Run the selected real-auth browser journeys with `pnpm test:e2e:auth` after starting the web server and setting the environment above. AUTH-012, AUTH-013, AUTH-014, and AUTH-017 create fresh development OAuth personas. AUTH-022 signs in with the reusable local test account. All five exercise real Better Auth callbacks, sessions, and PostgreSQL. AUTH-017 also uses Mailpit for contact-email verification.

Run the selected scenarios from a second terminal.

```bash
BASE_URL=http://auth.localtest.me:3101 PORT=3101 CI= \
DATABASE_AUTH_URL=postgres://wyatt_auth:wyatt_auth_local@localhost:5432/wyatt \
DATABASE_APP_URL=postgres://wyatt_app:wyatt_app_local@localhost:5432/wyatt \
DATABASE_OWNER_URL=postgres://wyatt_owner:wyatt_owner_local@localhost:5432/wyatt \
BETTER_AUTH_URL=http://auth.localtest.me:3101 \
WYATT_ORGANIZATION_BASE_DOMAIN=localtest.me \
BETTER_AUTH_SECRET=wyatt-local-development-secret-for-auth-testing-32chars \
WYATT_AUTH_DEV_PROVIDER=true MAILPIT_API_URL=http://localhost:8025 \
pnpm test:e2e:auth
```

**AUTH-017 contact-email verification:** start the server with the SMTP variables above, then run the acceptance scenario with Mailpit's API URL:

```bash
BASE_URL=http://auth.localtest.me:3101 PORT=3101 CI= \
DATABASE_AUTH_URL=postgres://wyatt_auth:wyatt_auth_local@localhost:5432/wyatt \
DATABASE_APP_URL=postgres://wyatt_app:wyatt_app_local@localhost:5432/wyatt \
DATABASE_OWNER_URL=postgres://wyatt_owner:wyatt_owner_local@localhost:5432/wyatt \
BETTER_AUTH_URL=http://auth.localtest.me:3101 \
WYATT_ORGANIZATION_BASE_DOMAIN=localtest.me \
BETTER_AUTH_SECRET=wyatt-local-development-secret-for-auth-testing-32chars \
WYATT_AUTH_DEV_PROVIDER=true MAILPIT_API_URL=http://localhost:8025 \
pnpm exec bddgen test --tags @id-auth-017

BASE_URL=http://auth.localtest.me:3101 PORT=3101 CI= \
DATABASE_AUTH_URL=postgres://wyatt_auth:wyatt_auth_local@localhost:5432/wyatt \
DATABASE_APP_URL=postgres://wyatt_app:wyatt_app_local@localhost:5432/wyatt \
DATABASE_OWNER_URL=postgres://wyatt_owner:wyatt_owner_local@localhost:5432/wyatt \
BETTER_AUTH_URL=http://auth.localtest.me:3101 \
WYATT_ORGANIZATION_BASE_DOMAIN=localtest.me \
BETTER_AUTH_SECRET=wyatt-local-development-secret-for-auth-testing-32chars \
WYATT_AUTH_DEV_PROVIDER=true MAILPIT_API_URL=http://localhost:8025 \
pnpm exec playwright test --project=auth-integration --grep @id-auth-017 --retries=0
```
```

- **UI features:** top-level files in `e2e/features/`; their steps live in `e2e/steps/ui/`.
- **Domain specs:** files in `e2e/features/<domain>/`; implementations belong in `e2e/steps/service/` and call `createWyatt()` in-process.

**API contract.**

```bash
pnpm api:check                           # lint + bundle + check scenario links and conventions
pnpm api:docs                            # reference docs at packages/api-contract/dist/index.html
```

**For coding agents:** see [`AGENTS.md`](AGENTS.md) for the boundary rules in short form.
