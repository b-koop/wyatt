# Review: architecture plan and API contract

Date: 2026-10-22 · Reviewed commit: `860f898` (branch `plan/architecture-and-api`)
Scope: `docs/architecture.md`, `docs/adr/0001–0006`, `packages/api-contract/`, checked against `e2e/features/**`.

Five independent reviews ran in parallel. Each covered one area: architecture and boundaries (ARCH), data, organization and persistence (DATA), API design (API), security and privacy (SEC), and fidelity to the Gherkin specs (SPEC). This document de-duplicates their 78 findings into themes, records which claims were re-verified, and gives a decision for each one.

## Verdict

**The overall shape holds.** All five reviewers independently endorsed the core decisions:

- business logic in packages that can't import React or Next
- one command/query layer shared by the UI and the API
- organization isolation in Postgres row-level security (RLS)
- per-module schemas
- effective dating as a first-class concept
- keeping "transport succeeded" apart from "business accepted"
- the cautious `requires_review` stance on unknown jurisdictions

**The plan isn't ready to build from.** It leaves the hardest interactions undesigned, and the API contract has real correctness bugs. Five design gaps block Phase 0/1:

1. **Approvals across modules.** The API returns `202` + `requestId` from a workforce command. That needs a workflow request created in the same transaction, which ADR 0004 forbids, and approvals are scheduled for Phase 2.
2. **Database roles and background work.** As written, RLS is bypassed by the table owner. No job (outbox, scheduler, retention, webhooks) has a way to run across organizations, and no runtime is chosen for them.
3. **Temporal storage.** `valid_from/valid_to/recorded_at` plus one exclusion constraint can't hold corrections, pending or cancelled changes, or "what payroll saw".
4. **Who the API caller is.** Client-credential tokens can't represent "the employee". The API is linked to self-service scenarios, and it accepts a client-supplied `decidedBy` as evidence of a human approval.
5. **Authorization model.** Scope-based authority creates a workforce ↔ access cycle. It also has no data-category, purpose or separation-of-duties dimension, and no check that nested or referenced IDs belong together.

## Re-verified independently

Claims that change the plan were reproduced rather than taken on trust:

| Claim | Check | Result |
|---|---|---|
| Webhook bodies are untypable (API-1) | openapi-typescript + `tsc --strict` on a valid `worker.engaged` body | **Confirmed**: `data` resolves to `Record<string, never> & …` |
| Duplicate 409 rejects its own body (API-2) | Ajv 2020 on a valid `possible_duplicate` problem | **Confirmed**: "must match exactly one schema in oneOf" |
| Restricted fields break `required` (API-3) | Ajv on a `Worker` with `/engagement` withheld | **Confirmed**: "must have required property 'engagement'" |
| Request bodies accept typos (API-4) | Ajv on `WorkerChangeCreate` with `efectiveFrom` | **Confirmed**: accepted |
| `server-only` breaks headless use (ARCH-2) | `next/dist/compiled/server-only` exports | **Confirmed**: `default` condition throws |
| `transpilePackages` is redundant (ARCH-12) | Next 16 `transpilePackages.md` | **Confirmed**: "Turbopack transpiles workspace packages … automatically" |
| Spec wants denial to be visible (SPEC-2) | `administrator.feature:70`, `approver.feature:19` | **Confirmed**: "can see that access was denied", "access is unavailable, plus how to seek authorized review" |
| Late change is mislinked to corrections (SPEC-5) | `administrator.feature:101–103` | **Confirmed**: "When an authorized administrator records the late change" |
| Forced retry contradicts spec (SPEC-4e) | `integration-admin.feature:68` | **Confirmed**: "a retry is available only … after the outcome is confirmed" |
| Owners bypass RLS without FORCE (DATA-1/SEC-7) | PostgreSQL docs, row security | **Confirmed** (documented behaviour) |
| `'use cache: private'` exists in Next 16 (SEC-8) | Next 16 directive docs | **Confirmed** |

Findings marked *judgement* by reviewers were weighed on their reasoning; none was accepted solely because a reviewer asserted it.

---

## A. Blocking design gaps: resolve before Phase 1

### A1. Approval gate and cross-module writes · critical
Sources: ARCH-1, SPEC-11, ARCH-13, SEC-2, API-16

- **Problem:**
  - `recordWorkerChange` returns `202` with `requestId`, so the workflow request has to exist when the workforce transaction commits. ADR 0004 says cross-module writes are outbox-only.
  - No document says who owns the change state machine, or how a decision flows back to the module that owns the subject.
  - Approvals appear in 35 feature files, so this is *the* main cross-module interaction.
  - Separately, a client holding `workforce.write` and `requests.write` can approve its own change.
- **Decision: fix.** Write **ADR 0007 "Approval gate"**:
  - The subject module owns its state machine (`pending_approval → scheduled → effective …`).
  - `workflow` owns Request, routing, assignee and Decision.
  - Opening a request goes through a synchronous `ApprovalGate` port inside the same `withOrganization` transaction. This is a named, deliberate exception to ADR 0004.
  - Decisions return as a `workflow.RequestDecided` event, handled by the subject module.
  - Domain rule: the decider ≠ the requester or the submitter (client or user), enforced in workflow and reported as `422 self_approval_forbidden`.
  - Split the scope into `requests.submit` and `requests.decide`.
  - Pull a minimal Request/Decision into Phase 1.

### A2. Database roles, RLS hardening and background runtime · critical
Sources: DATA-1, DATA-2, DATA-3, SEC-7, ARCH-6, DATA-10, DATA-11, DATA-13, ARCH-9

- **Problem:**
  - Drizzle migrations usually run with the app's connection, so the app owns the tables and **skips every policy**.
  - No path exists for jobs that span organizations: outbox, scheduled changes becoming effective, retention, webhook delivery, the overdue-acknowledgement sweep. The tempting shortcut is `BYPASSRLS` everywhere.
  - Foreign-key and unique checks ignore RLS, so organization-A rows can reference organization-B rows, and uniques can reveal that a value exists in another organization.
  - The planned isolation test passes trivially when it connects as superuser.
  - Some drivers (the Neon HTTP driver) can't run `withOrganization` at all.
  - With one migration journal, migrations from several modules collide.
- **Decision: fix.** Rewrite ADR 0003 and add **ADR 0008 "Background work"**:
  - Roles:
    - `wyatt_owner` runs migrations only.
    - `wyatt_app` handles requests: it has DML grants, no BYPASSRLS, and owns no tables.
    - `wyatt_worker` can only claim rows in `platform.outbox`, `platform.jobs` and `platform.deliveries`, then re-enters `withOrganization(row.organization_id)` as `wyatt_app`.
  - `FORCE ROW LEVEL SECURITY` on every organization table.
  - Policy `organization_id = nullif(current_setting('app.organization_id', true), '')::uuid` with `WITH CHECK`. It fails closed when the setting is missing.
  - Composite keys `(organization_id, id)`; every unique and FK leads with `organization_id`.
  - `@wyatt/db` accepts only drivers with interactive transactions. Session-scoped features (`SET`, session advisory locks, `LISTEN`) are banned.
  - **Background work runs in a separate `apps/worker` process**, never in request handlers: one `platform.outbox` claimed with `FOR UPDATE SKIP LOCKED` in per-aggregate order, `platform.inbox(handler, event_id)` for dedupe in the handler's transaction, attempts and dead-letter.
  - Migrations: platform first (extensions, roles, outbox, helper functions), then modules in registry order. Each module has its own migrations table. They run as a deploy step as `wyatt_owner`, from the service or tooling, not from `@wyatt/db`.
  - Tests connect as `wyatt_app`. A catalog test asserts that every module table has RLS enabled and forced, a policy, a leading `organization_id`, and an owner other than the app. Write-path and unset-context tests are added.
  - Break-glass support access is time-boxed, reasoned and audited. There is no bypass role.

### A3. Temporal model · high
Sources: DATA-4, DATA-5, DATA-9, DATA-12, SPEC-6, SPEC-14, API-8, API-18

- **Problem:**
  - One `recorded_at` never says when a value was superseded. A correction either overwrites history (losing what downstream systems saw) or overlaps it (rejected by the exclusion constraint).
  - Pending and cancelled changes collide with the constraint.
  - "Today in the organization's time zone" is wrong for workers spread across time zones.
  - §6 contradicts itself on keeping prior values.
  - The ETag source is undefined and interacts with `asOf`.
  - Drizzle can't declare `EXCLUDE` constraints.
- **Decision: fix.** Add **ADR 0009 "Temporal records"**:
  - Separate **change/correction requests** (append-only state machine with evidence) from the **materialised timeline** (`valid daterange` + `sys tstzrange`; rows are superseded, never updated). The exclusion constraint applies only to current rows (`WHERE upper_inf(sys)`). Only approved changes are projected.
  - Effective dates are `date`. "Today" is resolved per worker's work location or legal entity, and the zone is recorded on the change.
  - Effective state is derived at read time. `*.effective` events come from a jobs table keyed by (zone, date).
  - Each module defines a history policy per record type and field (keep / minimise / purge after N), which the timeline honours. This resolves the §6 contradiction.
  - The aggregate `version` on the worker row is bumped by every change, correction and cancellation. ETag = version, independent of `asOf`. Commands take `SELECT … FOR UPDATE` on the worker row.
  - All business time is written from `ctx.now`; no DB defaults. Builders accept a clock.
  - `EXCLUDE` constraints and `btree_gist` live in hand-written SQL migrations, with a CI check that the expected constraints exist.

### A4. Who calls the API, and how authority works · critical
Sources: SPEC-1, SEC-1, ARCH-3, SPEC-8, SEC-4, SEC-6, SPEC-2, API-16

- **Problem:**
  - The API authenticates *clients* only, yet links worker self-service scenarios to its endpoints.
  - `decidedBy` and `onBehalfOf` let a client name any person as the approver, and that name becomes legal evidence.
  - Authority needs reporting lines from workforce, while workforce needs grants from identity-access: a cycle. identity-access also mixes Wyatt's own role-based access control with provisioning to external systems.
  - The specs also require data-category and purpose limits and separation of duties.
  - Nested IDs (`changeId` under `workerId`) and referenced IDs (`managerId`, target `orgUnitId`, `correctionRequestId`) aren't checked against authority.
  - The duplicate check returns worker IDs and matched attributes from outside the caller's authority.
  - The specs want denial to be *visible* ("can see that access was denied"), while the API returns `404`.
- **Decision: fix**, with one call for you (D1 below):
  - **The integration API is system-to-system.** Remove `x-wyatt-scenarios` links for `@actor_worker`, `@actor_contractor` and human-approver scenarios; those map to service commands used by the UI. Drop `onBehalfOf` and `decidedBy` from v1. The actor is always the authenticated client. Relaying a human needs a user-bound token (RFC 8693 token exchange), deferred. `api:check` warns when a linked scenario's actor isn't a system.
  - Split **`access`** (platform: roles, grants, authority scopes) from **`workplace-access`** (business module: provisioning to external systems, consuming workforce events). The actor's resolved scopes go into `ExecutionContext` once per request, from an org-scope read model fed by workforce events. This removes the cycle.
  - `authorize()` = scope × data category × purpose, plus separation-of-duties constraints.
  - Repositories load children by `(organization, parentId, childId)`, and a mismatch returns not-found. Every referenced ID is authorized, including both source and target org units on moves. Add negative scenarios for each.
  - Duplicate check: return candidates only within authority. Otherwise `409 possible_duplicate_needs_review` with no IDs, routed to a reviewer. Never reveal which attribute matched. Match keys are organization-configured and minimised.

### A5. Contract packaging and dependency rules · high
Sources: ARCH-4, ARCH-5, ARCH-2

- **Problem:**
  - ADR 0002's direction list omits `module → other /contracts` and `web → kernel`.
  - "Types only" contradicts runtime parsing of events.
  - Importing `@wyatt/x/contracts` requires depending on `@wyatt/x`, which creates workspace cycles when modules subscribe to each other.
  - No unit-of-work: the sample's `// same transaction` comment sits on calls that take no transaction.
  - `server-only` on `@wyatt/service` would crash tests, the worker and any CLI.
- **Decision: fix.**
  - Contracts and event schemas live in dependency-free leaf packages (`@wyatt/<module>-contracts`).
  - Rewrite the full direction table, including kernel, e2e and tooling.
  - The service's `command()` wrapper opens `withOrganization`, builds ports bound to that transaction, and passes a `uow` to handlers.
  - `server-only` goes only in `apps/web/src/server/*`. A dependency-cruiser rule stops `'use client'` files and `@wyatt/ui` from reaching the service or modules.

---

## B. API contract fixes: mechanical, do now

| # | Fix | Sources |
|---|---|---|
| B1 | **Webhooks:** split the envelope into `EventEnvelopeBase` + one schema per event with `type: const` and required `data`; add `security: []`; add `Wyatt-Delivery-Id` and `Wyatt-Event-Type` headers; allow multiple `v1=` signatures for rotation; state "no ordering guarantee, use `occurredAt` and refetch"; describe the signing scheme once in `info` | API-1, API-13, SEC-11 |
| B2 | **409 duplicate:** `anyOf`, or a code-discriminated union | API-2 |
| B3 | **Restricted fields:** `required` only on id, state and links; any other field may be absent when restricted; `access.restricted: [{pointer, reason}]` + `howToRequest`; coarse field-group names | API-3, SPEC-2, SEC-13 |
| B4 | **Request bodies:** `unevaluatedProperties: false` on inputs; drop discriminator `mapping` (the `const` is enough; Ajv rejects mapping) | API-4 |
| B5 | **Corrections:** typed union per correctable field (allowlist; classification, retention, legal hold and authority-defining fields are never correctable); per-field permission and approval policy; add `GET` list and item endpoints and `requestId`; align states with `ChangeState` | API-5, SEC-3 |
| B6 | **Response enums:** add a convention that clients must tolerate unknown values; `x-extensible-enum` on output enums | API-7 |
| B7 | **ETag/If-Match:** ETag on every single-resource 200/201/202; ETag = aggregate version; `If-Match` required on decide, cancel, withdraw and correct (`428` when missing); remove `412` from acknowledge or add `If-Match` | API-8, DATA-9 |
| B8 | **Status codes:** always `201` + `state` for synchronously created resources; `202` only for truly asynchronous work (retry); add shared `5XX` problem response and `WWW-Authenticate` on 401 | API-9, API-10 |
| B9 | **Idempotency:** scoped to (organization, client, method+path, key); request hash; in-flight duplicate → `409 idempotency_in_progress`; `Idempotent-Replayed` header; store a resource reference, not a response body; re-authorize on replay | API-11, SEC-9, DATA-8 |
| B10 | **Cursors:** encrypted and bound to (organization, client, filters, resolved `asOf`, expiry); echo the resolved `asOf` | API-18, SEC-13 |
| B11 | **Compatibility section** in `info`: additive-change rules, `Deprecation`/`Sunset` headers, webhook version policy; fix the `/v1` vs `/api/v1` base path | API-14 |
| B12 | **Nullable style:** `anyOf: [{$ref}, {type: 'null'}]` everywhere | API-17 |
| B13 | **PII:** move `sourceRef` lookup to `POST /workers/search`; problem `detail` must never echo input; `retention` visible only to records roles | SEC-13 |
| B14 | **Links:** move "Correct a change entered after its effective date" to `recordWorkerChange`; unlink "Resolve conflicting workforce details" until a disputes resource exists; require `ownerWorkerId` (or warn) on org units and positions | SPEC-5, SPEC-15 |
| B15 | **Runtime validation (ADR 0005):** validate public requests and responses with Ajv against `dist/openapi.json`; shared `problem()` helper for `application/problem+json`; contract test for status and content-type | API-15 |

## C. API scope changes: redesign, partly deferred

- **C1. Exchanges need a redesign · high** (SPEC-4, SEC-14). There is no "send" operation. An exchange holds a single record, yet has a `partially_completed` state. There is no owner or next action. A late acknowledgement returns 409 instead of being reconciled. The forced retry contradicts the spec. Any `exchanges.write` client can acknowledge on a partner's behalf.
  - **Decision:** mark `/exchanges*` `x-experimental: true` now and redesign in Phase 2.
  - Model `Exchange` (group) → `Transfer` (item): owner, next action, dispositions, `requires_reconciliation`.
  - Acknowledgements are bound to the partner's credential; admin acknowledgements need a separate scope and a reason.
  - No unknown-outcome retry unless a named organization policy allows it.
- **C2. Work arrangements · high** (SPEC-3). Global mobility needs its own aggregate:
  - jurisdictions in scope
  - facts marked reported or verified
  - separate reviews per domain (employment, immigration, tax, payroll, social security), each with its own reassessment trigger
  - a readiness state separate from approval

  **Decision:** design it in the workforce module before global-workforce scenarios are implemented. Unlink those scenarios from `recordWorkerChange` now.
- **C3. Sync and recovery · high** (API-6). Integrations need "everything changed since X", and webhooks that are dropped after 24h have no replay. **Decision:** add `GET /events?after=` (same envelope, retained ≥ 30 days) and a delivery log + redeliver, both in Phase 2. Add `recordedAfter` to `/workers` now.
- **C4. Webhook authorization · medium** (SEC-10, API-13). Subscribing to `worker.*` needs `workforce.read`, and deliveries are filtered by the client's authority at delivery time. **Decision:** fix with B1.
- **C5. Missing endpoints · medium** (API-12). Requested: change or close org units and positions, PATCH and rotate-secret for webhooks, externalId upsert, bulk import, `sort`, multi-value filters. **Decision:** add externalId and the consistent filters now; defer bulk import to Phase 2.
- **C6. Policies stated as requirements · medium** (SPEC-12). The 5-minute signature window, 10s timeout, 24h retries and 24h idempotency are transport choices, not spec requirements. **Decision:** keep them as documented defaults and label them "provisional, configurable"; `workLocation` becomes optional with `unknown`.
- **C7. Vocabulary · medium** (SPEC-13). **Decision:** add a glossary to `architecture.md`. Split `engagementCategory` (employee / contractor / eor_employee / unknown) from `engagementModel`; use `contractingEntity`. Defer the `Exchange` → `Transfer` rename to C1.
- **Scope note** (ARCH-15). The reviewer suggested trimming v1 to workers only. **Modified:** keep workers, org units, positions and requests (approvals need them). Exchanges and webhooks stay in the file as experimental until C1/C3.

## D. Privacy and compliance gaps

- **D-1. Security audit log · high** (SEC-5, DATA-15). Reads, exports, denials, data shares and grant changes aren't recorded anywhere, although the specs ask for "record each data share". **Decision:** add a platform `security_events` stream:
  - written by `authorize()` and the route layer
  - append-only, under a separate role with no UPDATE or DELETE
  - holds IDs, not values
  - has its own retention class and anomaly alerts
- **D-2. Retention, erasure, legal hold · high** (DATA-6). Copies of personal data spread into outbox payloads, idempotency rows, exchange attempts, free-text evidence, superseded rows and analytics. **Decision:**
  - Each module registers record types with `{purpose, retentionPolicy, purge, restrict}`.
  - A platform `legal_holds` table is checked by the purge runner and by a `BEFORE DELETE` trigger.
  - Erasure is an event every module must handle.
  - Outbox and idempotency rows carry IDs only, with short time-to-live.
  - Personal data goes in separate columns so it can be redacted from superseded rows.
- **D-3. Data-subject requests and worker communication · high** (SPEC-7). **Decision:** add §6 rows for:
  - data-subject requests (access, rectification, restriction, erasure, with a disputed-data flag)
  - outcome communication to workers, tracked as delivered, not assumed from sending

  Add `resubmit` for returned requests.
- **D-4. Sensitive fields and enterprise controls · medium** (SEC-12). **Decision:** ADR for sensitive-field handling: national IDs, DOB, right-to-work evidence and bank details go in separate tables with a separate permission, encrypted with keys managed in a KMS, and masked by default; crypto-shredding for erasure. An identity ADR covers SSO (SAML/OIDC), SCIM, and MFA for admins. Set rate limits per client and per organization before v1.

## E. Module map and roadmap

- **E1. Module seams · medium** (ARCH-7, ARCH-8, SPEC-9, SPEC-10). **Decision:** revise §5:
  - **Person** and **Engagement** live in workforce (rehire, concurrent engagements, candidate → worker).
  - New modules: `organization` (settings, jurisdictions, approval policies, theme config), `documents`, `notifications`, `payables` (supplier and contractor invoices; ends the duplication between pay, spend and procurement).
  - Add `ledger` when posting is in scope.
  - Onboarding becomes a lifecycle process manager covering joiners and leavers, using events and ports only. A `WorkerSeparated` event drives offboarding.
  - Deductions: benefits issues the instruction; pay applies it.
  - I-9 and right-to-work evidence live in workforce; onboarding only creates tasks.
  - Defer `commerce` until there is demand.
  - Map identity-workplace-technology, pay-and-benefits and finance at scenario level, not folder level.
- **E2. Roadmap · medium** (SPEC-11, ARCH-13). **Decision:**
  - Phase 0 exits only when ADRs 0007–0009 and the job-runner and hosting decisions are made.
  - Phase 1 = workforce + minimal requests/approvals + stub auth adapter behind a port.
  - Phase 3+ is ordered by dependency (access → agreements → onboarding → time → pay → benefits), with `@important` only as a tiebreaker.
  - The workforce `@important` count comes from one feature-level tag; tags.md rule 8 says not to use it for edge cases alone. Consider re-tagging.
- **E3. Analytics backfill · low** (DATA-14, ARCH-14). **Decision:** modules expose versioned, read-only bulk export queries "as of date" for backfill; events are only incremental triggers.
- **E4. Shared non-React packages · medium** (ARCH-8). **Decision:**
  - The organization theme schema and contrast validation move to a pure package used by both `ui` and `organization`.
  - Message catalogues and terminology move to a non-React `@wyatt/i18n`, so headless notifications can use them.

## F. Web app and tooling

- **F1. Caching across organizations · high** (SEC-8, ARCH-10). `cacheComponents` is on. A `'use cache'` that doesn't take `organizationId` and the actor's scope as arguments serves one organization's data to another, and RLS can't help with an in-memory hit. **Decision:**
  - Rule in §6: no `'use cache'` around service queries unless `(organizationId, scopeHash)` are explicit arguments; otherwise `'use cache: private'`.
  - Add a lint check.
  - Reject sessions whose organization ≠ the host's organization.
  - Serve organization CSS from a per-organization URL.
- **F2. Theming and CSP · low** (SEC-15). The CSS output is safe today. **Decision:**
  - Validate organization JSON with zod at save time: https URLs on an allowlisted CDN; no raw SVG logos; terminology is plain text only.
  - Anchor the cookie regex.
  - Hash-based CSP for the constant pre-paint script.
- **F3. Test config vs ADR 0006 · medium** (ARCH-11). **Decision:**
  - Rename the projects to `service` (no browser, no `webServer`, one organization per scenario) and `ui`.
  - Do this when the first service steps land.
- **F4. Toolchain spike · medium** (ARCH-12). **Decision:**
  - Phase 0 step 1 becomes `next build` + `next dev` with a `.css.ts` file inside `packages/ui`. `packages/ui` declares `@vanilla-extract/css` itself.
  - Use package `exports` instead of the `@theme/*` path alias.
  - Drop `transpilePackages` from the plan.

---

## Decisions needed from you

Resolved 2026-10-22: **D1 → 403** (applied to the contract and ADR 0005). **D3 → OAuth 2.0 / OIDC behind a provider-neutral port, implemented with Better Auth** (ADR 0010). **D4 → the whole API is experimental for now** (every operation marked `x-experimental`). **D2 → deferred**; background work goes behind a `JobRunner` port so hosting can be chosen later (architecture.md §11–12).

| # | Question | Recommendation |
|---|---|---|
| D1 | When a caller asks for a record outside their authority: `404` (hide that it exists) or `403` (say access was denied)? The specs ask for visible denial; the API says 404. | `403` with code `outside_authority` and `howToRequest`, never data. Keep `404` only for IDs that don't exist. Organization-configurable masking can come later. |
| D2 | Hosting: a container (a long-running worker is easy) or serverless (needs an external job runner)? | Container for app and worker; `pg-boss` as the job runner on the same Postgres. |
| D3 | Auth provider for people and API clients | Decide before Phase 1. Until then use a stub `AuthPort`; the choice changes `access` but not modules. |
| D4 | v1 API scope | Workers, org units, positions and requests are stable. Exchanges and webhooks stay experimental until redesigned. |

## Suggested order of work

1. **B1–B15** API contract fixes (mechanical, a few hours) and **A4** link and actor cleanup in the spec.
2. **ADRs 0007–0009** (approval gate, background work, temporal records) plus the rewrites of ADR 0002/0003, the §5 module map (E1) and the §6 additions (D-1–D-3, F1, glossary).
3. **Phase 0** with the toolchain spike (F4) as its first step.
