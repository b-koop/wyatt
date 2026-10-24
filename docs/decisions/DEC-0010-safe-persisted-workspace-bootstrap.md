# DEC-0010: Safe persisted workspace bootstrap boundary

Status: Proposed · requester approval pending
Authority: requester-owned; no security boundary approved by this spike
Decision owner: requester
Recorded: 2026-10-24
Affected: DEC-0003, ADR 0003, ADR 0006, ADR 0008, ONBOARDING-001, future organization module and service bootstrap command

## Context and evidence

Issue #2 needs the service-level Given `a U.S. business has created a Wyatt workspace` to establish real persisted state. The constant fixture was rejected by independent Vette because it established neither a workspace identity nor persistence. ADR 0006 requires service Gherkin to call `createWyatt()` in-process against real PostgreSQL, and requires test data to be created through commands/builders rather than direct inserts. The existing service contract composes modules and opens organization transactions, but `ExecutionContext` requires an `organizationId`; there is no supported command for creating that first organization.

DEC-0003 accepts both user-facing create and join paths and says a creator becomes the initial administrator. It leaves organization/host registration and initial-administrator failure handling open, and explicitly identifies the lack of a pre-organization write path. The README/module catalogue assigns organization/settings to an unimplemented platform module; architecture forbids empty placeholder modules. ADRs 0003 and 0008 reserve `wyatt_owner` for migrations, keep `wyatt_app` non-owner/non-BYPASSRLS and scoped to organization DML, and deny `wyatt_worker` organization-data bypass. Organization RLS is forced and fails closed when the transaction-local organization setting is absent. The kernel's `ExecutionContext` itself requires organization scope. These constraints mean an ordinary organization-scoped command cannot create the first organization by fabricating a context.

Issue #2's exact target is only the workspace-created Given. The linked scenario later mentions pre-approval and an authorized administrator, but those are different steps and not established by the target Given. This spike does not redefine their setup or imply that workspace creation grants an administrator.

## Candidate boundaries

| Candidate | Evidence and fit | Tradeoffs / disposition |
| --- | --- | --- |
| Organization-module command | The catalogue assigns organization/settings ownership to the organization module, and module commands provide the natural domain ownership boundary. | The module does not exist; an ordinary command requires an organization-scoped `ExecutionContext`, impossible before the first ID exists. It still needs a separately authorized bootstrap capability/transaction and cannot be made valid by inventing an organization ID. Good owner for the persisted organization model after the bootstrap boundary is approved, but insufficient as the authority boundary alone. |
| Separate controlled provisioning boundary | Separates first-workspace authority from ordinary tenant-scoped module operations and lets service composition create the initial ID before entering organization scope. This addresses the cycle in DEC-0003 and supports the `createWyatt()` service test required by ADR 0006. | Requires a narrowly scoped pre-organization database capability, an authorization principal/provisioner policy, and audited atomic/recovery semantics. No current ADR defines such a role or its grants. A privileged connection, role, SECURITY DEFINER function, or RLS exception would be a material change and is not approved here. Preferred proposal for the bootstrap boundary, conditional on requester security approval and an explicit database design that preserves ADRs 0003/0008. |
| Full user-facing create flow | DEC-0003 accepts create after social signup and says the creator is the first administrator; the architecture puts identity/session and host resolution in web adapters. | Requires auth, verified-contact policy (DEC-0005), membership, host routing/uniqueness, and user-facing behavior beyond the service Given. It conflates test setup with a product flow, expands #2, and does not itself resolve safe database authority. Not selected for #2; remains the eventual product path decision for onboarding. |

## Proposed contract (approval pending)

Recommend the separate controlled provisioning boundary as the *architectural boundary*, with an organization-owned command/model and service composition providing access to it. This recommendation does not approve an actor class, credential, database role, grant, SECURITY DEFINER function, policy exception, or RLS bypass. The boundary's authority is deliberately unresolved pending requester decision: choose who may invoke first-workspace creation (an authenticated user under the accepted create path, a separately controlled provisioner, or another explicit principal), how that authority is authenticated/authorized, and the smallest DB enforcement compatible with forced RLS. No caller may gain authority merely by supplying a new UUID. A service-only command is not itself an authorization mechanism.

Before `organizationId` exists, do not construct `ExecutionContext`, call `withOrganization`, or run organization-scoped DML. Ordinary runtime access remains `wyatt_app` with no ownership, superuser, or `BYPASSRLS`; `wyatt_worker` remains limited to platform work claims; `wyatt_owner` remains migration-only. The implementation ticket must present a concrete, least-privilege pre-organization mechanism and prove its privilege boundary before any implementation. Do not use owner credentials at runtime, disable/skip FORCE RLS, or add an unreviewed RLS exception. After an organization ID is safely created, all tenant-owned writes/reads run through service-owned `withOrganization` under `wyatt_app`, with forced RLS and organization-leading keys/FKs. If those invariants cannot be achieved with an approved mechanism, stop rather than weaken isolation.

### Issue #2 scope recommendation

For the exact Given, create and return a real persisted workspace/organization identity through a `createWyatt()` service command or test builder. Use a unique test name/slug or explicit idempotency key per invocation; retries with the same key return the same committed organization and must not create duplicates, while a conflicting reuse with different input fails explicitly. Database uniqueness must enforce the selected canonical workspace key; normalization/case/slug policy remains a product decision and must be settled before schema implementation.

Initial-administrator membership is **not required** to make the issue #2 Given true, and must not be silently inferred from workspace creation. The scenario's later administrator/pre-approval lines are outside the Given's acceptance; if the checkpoint executes the entire scenario, their setup is separately owned and requires the corresponding approved policy. User-facing DEC-0003 still anticipates creator-as-initial-admin, so eventual product creation needs a separate explicit membership operation and recovery/atomicity decision. Host registration is also **not required** for this service-level Given: no browser/host lookup is exercised by ADR-0006's service project. Do not create a default host or imply the workspace is web-routable. The eventual user-facing host registry remains required by DEC-0003 and needs a unique canonical host constraint and explicit conflict behavior.

For the proposed minimal Given, workspace creation is one atomic database transaction: either the organization record and idempotency record commit together, or neither does. A retry after an uncertain client outcome uses the same idempotency key and resolves to the original record. The final schema/authority design must show how that all-or-nothing transaction is implemented without cross-module table writes or bypassing RLS. If the approved authority mechanism cannot support this atomic operation, the implementation ticket must return for a decision; do not compensate with unsafe credentials or claim success after partial writes. Since membership and host are excluded, their partial-failure recovery is not part of this Given.

## Proposed service and acceptance-test contract

`createWyatt()` exposes an explicitly named bootstrap operation through its public service API (exact name and types to be settled in implementation). It accepts the approved provisioner/actor credential or scoped capability plus workspace setup data and a caller-supplied idempotency key. It returns a typed result containing the persisted `organizationId` and created/existing outcome, or a typed authorization, validation, idempotency-conflict, or persistence failure. It has no `ExecutionContext` input because no organization exists yet. It does not accept arbitrary SQL/Drizzle handles, does not insert rows from the Gherkin step, and does not create membership/host implicitly. Ordinary organization commands continue to require `ExecutionContext` and `withOrganization`.

The reusable service Gherkin Given in `e2e/steps/service/` calls that `createWyatt()` operation/builder. Its assertion must prove persistence by reloading/querying through a supported service query under the returned organization context, not by comparing a constant or directly inserting rows. Run it in the ADR-0006 Playwright BDD `service` project with real PostgreSQL and runtime `wyatt_app`; retain the project boundary (no browser/webServer). Add authorization-negative, duplicate/idempotent retry, transaction rollback, forced-RLS/unset-context, and cross-tenant isolation/catalog tests as applicable to the selected database design. Policy/catalog tests must not pass using superuser or table-owner credentials.

## Rejected / deferred alternatives

- Reusing ordinary `withOrganization` with a fabricated organization ID: rejected; violates the precondition and does not establish authority.
- Runtime `wyatt_owner`, superuser, or `BYPASSRLS`: rejected by accepted ADRs 0003/0008; no such use is approved.
- Direct inserts from the Gherkin step or test-only constant/in-memory fixtures: rejected by ADR 0006 and the real-persistence requirement.
- Treating the organization module alone as pre-organization authority: rejected as incomplete; it has no existing implementation and does not resolve authorization or the initial-ID cycle.
- Implementing the entire UI/auth/create/join flow in #2: deferred; broader than the service Given and still needs the pre-organization security design.
- Implicitly create initial membership and host along with the #2 Given: not required for the exact Given; deferred rather than assumed. Their consistency/compensation contract must be decided for user-facing creation.

## Unresolved risks / required requester decisions

1. Select and approve who may create the first workspace and how that authority is established, including whether product-user creation and test provisioning share the same policy.
2. Approve the concrete least-privilege database mechanism. Current ADRs do not define a pre-organization application writer; a new role/grant or narrow function needs explicit security review and verification that it cannot read/write across tenants.
3. Decide whether user-facing initial administrator assignment must be atomic with organization creation or can be a recoverable state machine/event-mediated operation; define the incomplete-workspace state and retry/recovery path.
4. Define canonical workspace/host identity normalization, uniqueness and conflict semantics before schema/migrations. Host registration is outside #2's Given but unresolved in DEC-0003.
5. Confirm that excluding membership and host from the #2 Given is acceptable while preserving the later user-facing flow; ensure future full-scenario tests set up their own approved preconditions.
6. Current `createWyatt()` infrastructure does not yet have an organization module/bootstrap API, so exact API and schemas must fit existing module ownership and migration-journal rules.

## Implementation-ticket draft (approval required; do not create from this spike)

**Title:** Implement an authorized persisted workspace bootstrap command for service scenarios

**State:** Draft only — requester approval of this decision, authority model, and scope is required before ticket creation or implementation.

**Goal:** Provide one supported `createWyatt()` operation that creates or idempotently retrieves a real workspace for ONBOARDING-001 service setup, under an explicitly approved pre-organization authority, without weakening forced RLS or ordinary tenant isolation.

**Scope and deliverables**

1. **Schema and migrations:** Implement only the approved organization/workspace persistence model in its owning organization module/schema, with module-owned migration journal. Define organization identity, canonical key normalization/uniqueness, idempotency storage and required audit evidence. Use organization-leading composite keys/FKs where tenant-scoped. Add FORCE RLS to organization-owned tables and catalog assertions. Migration role only is `wyatt_owner`; runtime credentials do not own objects.
2. **Authorization and database boundary:** Implement only the requester-approved authority and least-privilege mechanism for the pre-organization write. Validate actor/capability at service boundary and at the trusted persistence boundary as designed. Prove ordinary `wyatt_app` remains non-owner/non-superuser/non-BYPASSRLS; no runtime `wyatt_owner`, broad platform write grant, hidden cross-tenant read, unreviewed policy exception, or RLS-off path. Document explicit audit attribution and denial behavior.
3. **Command/builder:** Add the organization module's public contract and a service-owned `createWyatt()` operation (or approved builder backed by the same operation). It accepts approved authority, validated workspace data, and idempotency key; returns persisted organization ID and typed outcome. It takes no organization `ExecutionContext`, creates no membership/host for the #2 Given, and does not expose Drizzle/SQL. Route subsequent tenant work through `withOrganization` only after creation.
4. **Atomicity, idempotency, failure handling:** Commit organization and idempotency record atomically; failed transaction leaves neither. Same-key/same-input retry returns the one committed workspace; same-key/different-input fails as conflict; concurrent duplicate requests yield one workspace. Enforce workspace-key uniqueness in PostgreSQL and return deterministic conflict for collisions. Specify behavior for unknown commit outcome, connection loss, authorization failure, and migration/schema failure. If an approved DB boundary cannot support these guarantees, stop and request decision rather than use unsafe fallback.
5. **Acceptance and regression tests:** Add organization module unit tests using in-memory ports for domain validation; service tests using `createWyatt()` and real PostgreSQL for persisted state and retry/concurrency/failure paths; RLS/catalog tests under `wyatt_app`, including unset-context fail-closed behavior and attempts to access another organization. No direct fixture inserts outside explicit RLS-policy integration tests. Implement only the exact `Given a U.S. business has created a Wyatt workspace` in `e2e/steps/service/`; prove the returned identity resolves to persisted state. Run via ADR-0006 Playwright BDD `service` project, no browser/webServer, and provide exact scenario ID/line/command evidence. Preserve all earlier accepted checkpoints.
6. **Explicit non-scope:** Do not implement UI/authentication, joining/invitations, initial-admin membership, host registration/routing, contractor onboarding behavior, or issue #3+. Do not create a default host or assign admin merely as a fixture convenience. Those need separately approved scopes and failure semantics.

**Acceptance criteria**

- Approved authority can create a workspace before an organization context exists; unauthorized callers are denied without database side effects.
- Persisted workspace is retrievable through supported service APIs and the exact issue #2 service Given passes against real PostgreSQL.
- Forced RLS remains enabled; organization access without a valid transaction-local setting fails closed; cross-tenant reads/writes are denied; no owner/BYPASSRLS runtime path exists.
- Same idempotency key/input and concurrent retries produce one workspace; changed-input reuse and unique-key collision have explicit typed conflict outcomes.
- Creation and idempotency metadata are all-or-nothing; failure injection demonstrates rollback and retry recovery.
- All tests use the applicable ADR-0006 project/credentials; independently reviewed checkpoint evidence records scenario ID, target line and command.

**Risks/dependencies:** This draft is not executable until requester approves authority actor, DB enforcement mechanism, identity/uniqueness policy, and the separate user-facing membership/host recovery design. The organization module/schema does not yet exist. No implementation should begin while these are pending.
