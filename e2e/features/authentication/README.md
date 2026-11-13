# Authentication behavior map

## Capability

| ID | Outcome | Classification | Origin | Scope | Dependencies |
| --- | --- | --- | --- | --- | --- |
| AUTH-LOGIN | A person starts and completes a session sign-in from the login route using an allowed identity provider. | Core | Requested | Account creation, create-or-join organization paths, and verified-email or explicit linking accepted; other policies need human validation | ADR 0010; organization resolution |

The request names GitHub and Discord. The human first accepted invited/pre-provisioned-only access, then superseded that policy with permission for social sign-up. The human accepted both post-signup paths: create an organization and become its initial administrator, or join an existing organization with a valid invitation. Administrator approval alone does not authorize membership. Organization host routing, invitation mechanics, post-login destination, and session lifetime remain open.

## Observed behavior

- The web app currently has only a home page. There is no login route, auth handler, auth client, session lookup, or provider UI in `apps/web/src`.
- `apps/web/src/lib/organization.ts` selects the static `harbor-pine` demo organization; its comment says request-based lookup by host/session is future work. This cannot currently provide a trustworthy organization binding for login.
- The repository had no authentication feature spec at the start of this work; `e2e/features/login.feature` now captures the planned flow, but auth-specific browser steps still do not exist.
- Existing `e2e/features/onboarding/` scenarios cover worker/employee orientation and administrator tasks within an organization. They do not cover Wyatt account signup, organization creation, or account membership; their references to invitations are not a reusable social-login invitation flow.
- `packages/platform/auth` and `packages/platform/auth-providers` already exist, with minimal session/client ports, a provider registry, and a development provider. There is no Better Auth adapter or GitHub/Discord definition yet.
- The current auth contract differs from ADR 0010: the kernel `Principal` has `id`, `kind`, and `permissions`, with no `organizationId`; `PrincipalContext.createContext()` receives organization ID separately. ADR 0010 describes organization, provider, authentication-time and method claims on `Principal` and a `principalToContext()` bridge. Reconcile these models before building the Better Auth adapter.
- ADR 0010 already accepts Better Auth as an adapter behind `@wyatt/auth`; this request is a desired product flow, not evidence that auth is implemented.

## Canonical rules

- `RULE-AUTH-ORGANIZATION`: Resolve a person's organization from trusted provider configuration or verified identity evidence, never a request parameter. Reject a session whose organization does not match the organization resolved for the host. Canonical source: [ADR 0010](../../../docs/adr/0010-authentication-oauth.md#5-other-rules).
- `RULE-AUTH-BOUNDARY`: Provider/library code stays behind the adapter; the web app turns a verified principal into context and does not make business authorization decisions. Canonical source: [ADR 0010](../../../docs/adr/0010-authentication-oauth.md#decision).

## Proposed user journey

```mermaid
flowchart TD
  A[Open login on Wyatt host] --> B[Choose configured GitHub or Discord]
  B --> C{Provider callback valid?}
  C -->|No, declined, or error| D[Show recoverable error; no new session]
  C -->|Yes| E{Provider identity already linked?}
  E -->|Yes| F[Authenticate linked Wyatt account]
  E -->|No| G{Same verified email as existing Wyatt account?}
  G -->|Yes| H[Automatically link to existing account]
  G -->|No| X{Already authenticated to existing Wyatt account?}
  X -->|Yes| I[Explicitly link provider to current account]
  X -->|No| I2[Create a new auth account]
  H --> J{Organization membership state?}
  F --> J
  I --> J
  I2 --> J
  J -->|No organization membership| K[No organization-scoped access; continue to onboarding]
  K --> V{Verified contact email exists?}
  V -->|No| W[Collect and verify contact email] --> L
  V -->|Yes| L{Create or join?}
  L -->|Create| S[Complete organization form and type-specific subflow]
  S --> M[Create organization and organization; creator becomes initial administrator]
  L -->|Join| N[Valid invitation required]
  M --> O[Resolve organization and validate host match]
  N --> O
  J -->|Member of this host organization| O
  J -->|Member of another organization| R[Reject this host session without disclosing organization details]
  O --> P[Create organization-scoped Principal and ExecutionContext]
  P --> Q[Continue to destination]
```

This flow reflects accepted account creation, organization-path, account-linking, and verified-contact-email decisions. The account creation versus explicit-link result depends on whether the person is already authenticated to the existing Wyatt account. A verified contact email is required before organization creation or joining. Organization host assignment, invitation discovery/redemption beyond the existing contractor invitation path, and destination remain undecided; administrator approval is not an accepted join path.

## MVP login slice: enter a contractor invitation

The MVP login path starts with a pre-created, pre-approved organization and its administrator, then authenticates the invited contractor and ends at that organization's contractor onboarding entry point. The organization/admin setup is seeded. The direct invitation path preserves invitation context through social authentication, establishes membership only through the invitation, and grants organization-scoped access only after membership is authorized; invitation-link redemption does not pass through organization creation or a generic organization chooser. AUTH-018 separately covers a person who selects the join path before opening an invitation: Wyatt requires a verified contact email, then directs them to open a valid contractor-invitation link without creating membership or offering administrator approval.

| Stage | Behavior | Scenario | State |
| --- | --- | --- | --- |
| Enter and authenticate | Show configured providers, start provider sign-in, return and create/authenticate an account. | [AUTH-001–AUTH-003](../login.feature), [AUTH-012](../login.feature) | `@mvp`; scenarios draft except account-creation policy. |
| Recover from provider failure | Cancellation and provider/callback errors create no session and allow retry. | [AUTH-004–AUTH-005](../login.feature) | `@mvp`; draft. |
| Verify contact | Accept a provider email marked verified; otherwise ask the person to verify an address before membership. | [AUTH-018](../login.feature), [DEC-0005](../../../docs/decisions/DEC-0005-verified-contact-email-for-organization-membership.md), [DEC-0008](../../../docs/decisions/DEC-0008-verified-provider-email-as-contact-email.md) | `@mvp`; accepted. |
| Join from invite | Require the verified Wyatt contact email to match the invitation address; scope access to its organization and continue to contractor onboarding. | [AUTH-020–AUTH-021](../login.feature), [DEC-0009](../../../docs/decisions/DEC-0009-contractor-invitation-email-match.md) | `@mvp`; accepted. |
| Enforce boundary | Reject a host/session organization mismatch without revealing another organization's information. | [AUTH-007](../login.feature), [RULE-AUTH-ORGANIZATION](#canonical-rules) | `@mvp`; draft security boundary. |

Self-service organization creation and generic invitation discovery/issuance remain outside this contractor-invitation MVP run ([AUTH-013–AUTH-015, AUTH-017](../login.feature)). AUTH-018 covers the join choice's contact-verification gate before directing a verified person to a contractor-invitation link. The accepted join path requires a valid invitation; administrator approval alone is not an authorization route. Explicit or automatic linking of a second provider identity also remains outside this slice ([AUTH-009, AUTH-016](../login.feature)). Provider availability is configured for the test environment; the unconfigured-provider scenario is not tagged `@mvp`. Account recovery, logout, session duration, and email/password sign-in are not specified for this slice.

## Signup data and organization form boundary

The account form and organization form are separate steps. The account step uses the GitHub or Discord identity and requires a verified, deliverable contact email before organization membership. Accepted AUTH-014 and [DEC-0010](../../../docs/decisions/DEC-0010-minimal-general-workspace-creation.md) define the general organization form: organization name and primary operating jurisdiction. It creates a stable platform-generated host and makes the creator the initial administrator. Organization type and type-specific setup remain deferred in [organization-creation.feature](../organizations/organization-creation.feature); collect additional legal or billing details only when an enabled service requires them. Superseded AUTH-019 is retained as history, not an active requirement.

Worker records are a later, role- and jurisdiction-specific onboarding flow, not part of social signup or organization creation. The initial legal research baseline is the United States. The legal forms are conditional workflows: employee Form I-9 timing and document-choice rules apply after accepting a job offer; Form W-4 is for employee withholding; Form W-9 is a payee tax-identification request where information reporting applies. Do not label a person a contractor solely from a form selection: the IRS says classification depends on the actual relationship and facts (behavioral control, financial control, and relationship). State new-hire reporting requirements and independent-contractor reporting vary by state. See [USCIS Form I-9 instructions](https://www.uscis.gov/sites/default/files/document/forms/i-9instr.pdf), [IRS Form W-4 guidance](https://www.irs.gov/taxtopics/tc753), [IRS Form W-9 guidance](https://www.irs.gov/forms-pubs/about-form-w-9), [IRS worker classification](https://www.irs.gov/businesses/small-businesses-self-employed/employee-common-law-employee), and [state new-hire reporting reference](https://ocsp.acf.hhs.gov/irg/irgpdf.pdf?addrClassType=EMP&addrType=NHR&geoType=OGP&groupCode=EMP).

For regions covered by GDPR, provide privacy information at collection and minimize data to what is needed; if Wyatt processes workforce data on an organization's behalf, the processor relationship needs its own contractual terms. For covered California businesses, a notice at collection is required at or before collection. Signup inputs should have programmatic labels and text-described errors under WCAG 2.2. See [GDPR Articles 5, 13, and 28](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32016R0679), [California Privacy Protection Agency notice guidance](https://cppa.ca.gov/pdf/general_notices.pdf), and [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/).

## Delivery plan and dependency order

1. **Build the organization dependency first.** The module catalogue assigns organization and host registry ownership to `organization`, but the module is not implemented and the architecture prohibits empty placeholders. Pull a minimal real organization slice forward: trusted host lookup, a narrowly authorized organization/host bootstrap write, and a recovery path for initial-admin provisioning. Define how an unbound account reaches create/join onboarding without receiving an organization-scoped `ExecutionContext` prematurely. Reconcile the current organization-free kernel `Principal` with ADR 0010's organization-bearing `Principal` before using `principalToContext()` for a session.
2. **Reconcile and extend the auth port.** Build on the existing `@wyatt/auth` and `@wyatt/auth-providers` packages; do not duplicate them. Align the current minimal `SessionAuth`, `ClientAuth`, `ProviderDefinition`, and `PrincipalContext` shapes with ADR 0010, including verified organization binding and the data needed for audit. Add GitHub and Discord definitions that map stable provider/account IDs and trustworthy claims; keep provider libraries inside the Better Auth adapter package.
3. **Implement Better Auth persistence and callbacks.** Pin the Better Auth version, provide its database schema, explicit GitHub/Discord scopes and callback configuration, keep implicit linking limited to matching verified emails, and allow different-email/missing-email links only through an authenticated explicit link action per DEC-0004. Do not list GitHub or Discord as trusted providers that bypass the verified-email check. Because Better Auth requires a user email, map a missing provider email to a stable provider-ID-based `.invalid` placeholder so accepted signup still works; separately track verified provider email and any deliverable Wyatt contact email. Never use the placeholder for contact or organization identity.
4. **Mount and validate sessions server-side.** Compose the adapter only in `apps/web/src/server/auth.ts`, mount its catch-all route, resolve a session to a trusted organization, reject host/session mismatch, then create the `ExecutionContext`. Route or proxy cookie checks are only optimistic; protected operations validate the session.
5. **Build `/login` and onboarding UI.** Show configured providers, render provider cancellation/failure recovery, and expose the accepted create-or-join organization paths to accounts without membership. The type-specific organization form is drafted in [the organization feature](../organizations/organization-creation.feature). Organization setup and join approval need their own server commands/queries under module boundaries.
6. **Implement behavior coverage.** Use service-level steps for account/organization policies and browser steps for `/login` interaction, as ADR 0006 requires. Cover the accepted AUTH-009 and AUTH-012–AUTH-018 outcomes plus failure, organization mismatch, and approved policies for open scenarios before treating the route as production-ready.

## Scenario lifecycle and verification

`e2e/features/login.feature` contains 24 behavior scenarios. All remain accepted specifications except the four previously superseded scenarios. Every scenario inherits `@auth-integration-deferred`; AUTH-001 and AUTH-024 carry `@auth-ui-only` to opt into the UI project. AUTH-014 and AUTH-017 run in the separate local auth-integration project. The other 16 active login scenarios are not selected by current Playwright projects. The two UI scenarios cover login provider choices and visible retry feedback when the mocked sign-up request fails. The browser tests mock `/api/auth/*` requests; the UI test server disables Better Auth logging through `WYATT_AUTH_E2E_MOCKS`, while production logging is unchanged. Account creation/linking, callback, session, organization membership, and authorization behavior are not currently verified by auth browser E2E and need a separate integration verification path before production readiness.

## Concerns

| ID | Affected IDs | Concern | Evidence / impact | Owner | Status / re-entry |
| --- | --- | --- | --- | --- | --- |
| AUTH-C1 | AUTH-010, AUTH-012 | Decide whether a first-time GitHub/Discord identity may create a Wyatt account. | The human superseded invited/pre-provisioned-only access with social sign-up allowed. | Human | Resolved: social sign-up is allowed. Organization assignment remains open. |
| AUTH-C2 | AUTH-003, AUTH-009, AUTH-016 | Define how accounts from GitHub and Discord are linked when provider email claims are absent, unverified, or already used. | The human accepted automatic linking only when the provider returns the same verified email as the existing Wyatt account, and explicit linking otherwise. GitHub and Discord can both omit email for some users. | Human | Linking policy resolved by DEC-0004; email/contact handling remains open. |
| AUTH-C3 | AUTH-003 | Choose the post-login destination and define whether a safe return destination is preserved. | Current home page is a domain-area listing; no protected destination exists yet. | Human | Open; resolve before implementation. |
| AUTH-C4 | AUTH-003 | Define session lifetime, refresh, logout, and behavior when a provider or account is disabled. | ADR 0010 establishes sessions but does not state product-level timing or recovery behavior. | Human | Open; before production readiness. |
| AUTH-C5 | AUTH-001, AUTH-006 | Confirm whether both providers are always shown when configured globally, or can vary by organization. | Request names two providers; ADR 0010 supports provider definitions and organization-registered providers, but current hosting/configuration is absent. | Human | Open; resolve before UI implementation. |
| AUTH-C6 | AUTH-005 | Decide user-facing behavior for transient provider/network errors and whether an unknown callback result can be safely retried. | No current flow or recovery policy is implemented. | Human | Open; resolve before implementation. |
| AUTH-C7 | AUTH-003, AUTH-009, AUTH-016 | Define automatic linking and recovery for a second provider identity. | The human accepted automatic linking for a matching verified email and explicit authenticated linking otherwise. Better Auth has a server-side account-linking API for a current session. | Human | Resolved by DEC-0004; configure both paths explicitly. |
| AUTH-C8 | AUTH-003, AUTH-007, AUTH-012–AUTH-015 | Bind a social sign-up or invitation to an organization and match that organization to the incoming host. | The human accepted both create-new-organization and join-existing-organization paths. The current organization helper is a static demo organization; GitHub/Discord claims do not inherently identify a Wyatt organization. | Product / architecture | Path choice resolved; implement the accepted host-bound organization mapping before organization-scoped access. |
| AUTH-C9 | AUTH-015, AUTH-020, AUTH-021 | Decide how invitations match a social identity without depending on a provider email. | GitHub may not return email; Discord can return none. | Human | Resolved for contractor invitations by DEC-0009: verified Wyatt contact email must match invitation destination. |
| AUTH-C10 | AUTH-012–AUTH-015 | Define operational organization membership flows, including invitation discovery/redemption and initial administrator controls; administrator approval is not an accepted route. | The human accepted both signup paths and now requires a valid invitation for joining; contractor invitation membership exists, but generic invitation discovery/role assignment remains open. | Product / architecture | Join policy resolved; implement the invitation-authorized path and reconcile the Principal contract under AUTH-C15. |
| AUTH-C12 | AUTH-013–AUTH-015 | Resolve the incoming host to an organization and carry the validated organization into session context. | `apps/web/src/lib/organization.ts` currently selects a static demo organization; ADR 0010 requires rejecting sessions whose organization differs from the host organization. | Architecture | The host-based rule is already defined; replace the static demo lookup and implement the host-to-organization registry before production login. |
| AUTH-C11 | AUTH-012, AUTH-014, AUTH-015, AUTH-017, AUTH-018 | Decide how an identity with no provider email is represented in the auth store and what email Wyatt uses for contact. | Better Auth currently requires an email field; its documented fallback is a provider-ID-derived `.invalid` placeholder that cannot receive email. Do not expose it as contact email. | Product / architecture | Contact policy resolved by DEC-0008: use verified provider email; otherwise collect and verify a contact email. Keep placeholders separate. |
| AUTH-C13 | AUTH-003, AUTH-012–AUTH-015 | Define the pre-organization account/session state for signup and onboarding. | DEC-0002 allows account creation before organization membership. ADR 0010 places `organizationId` on `Principal`, while the current kernel `Principal` does not. Passing an unbound account through `principalToContext()` would violate the ADR's intended organization boundary. | Architecture / product | Resolve before implementation: define an account-level onboarding session separate from organization `ExecutionContext`, and align the kernel Principal contract with ADR 0010; do not synthesize an organization ID. |
| AUTH-C14 | AUTH-014, AUTH-C12 | Define the authorized organization-bootstrap and host-registration write path. | The [module catalogue](../../../README.md#module-catalogue) assigns organization ownership to `organization`, which is not implemented; architecture forbids placeholder modules. [ADR 0003](../../../docs/adr/0003-postgres-drizzle-organization.md) restricts `wyatt_app` to organization-scoped DML and describes no application writer for a platform-level organization/host registry. | Architecture | Resolve before implementation: implement the minimal organization capability and define its narrowly authorized bootstrap command/role plus atomic or recoverable initial-admin provisioning. |
| AUTH-C15 | AUTH-003, AUTH-007, AUTH-009, AUTH-016 | Reconcile the implemented auth ports with the accepted ADR 0010 contracts. | Current `SessionAuth` accepts a cookie and returns a kernel Principal with no organization or authentication-method claims; ADR 0010 specifies a request handler and a richer organization-bound Principal. | Architecture | Resolve before implementing the adapter: keep one provider-neutral contract that can validate the session, bind the host organization, and create the service context without leaking Better Auth types. |
| AUTH-C16 | AUTH-019 supersession; future worker-onboarding features | Define the country-/worker-specific compliance data model without treating workspace creation as statutory business registration. | A Wyatt organization is a workspace/organization, not proof of statutory business registration. US employee I-9/W-4, contractor W-9, and state new-hire reports have different triggers, timing, data and handling requirements. Contractor classification is fact-specific. DEC-0010 resolves general workspace creation to name and primary operating jurisdiction, with service-specific details deferred until an enabled service needs them. | Product / legal / architecture | General workspace field scope resolved by DEC-0010; future enabled-service requirements need separate jurisdictional analysis before collection.
| AUTH-C17 | AUTH-017, AUTH-018, AUTH-020 | Decide whether an email marked verified by GitHub/Discord satisfies Wyatt's verified contact email requirement. | DEC-0005 required verified contact email before organization membership. | Human | Resolved by DEC-0008; provider-verified email satisfies the requirement. |
| AUTH-C18 | AUTH-020, AUTH-021; ONBOARDING-003 | Define how the contractor invitation is bound to a Wyatt account and recover when the contractor signs in with a different identity. | Invitation authorization needs to remain tied to its destination address while provider emails can be absent or different. | Human / product | Resolved by DEC-0009: verified Wyatt contact email must match the invitation address; mismatch blocks membership and can be retried after verification. |

## Tags

The repository had no root tag registry. Tags used here: `@ui` (browser-level UI behavior, consistent with ADR 0006), `@id-auth-NNN` (stable scenario identity), `@draft` (not accepted), `@category-core` (requested primary outcome), `@auth` (discovery grouping), `@needs-human-validation` (behavior has material unspecified policy). Do not mark scenarios accepted until the human accepts their behavior.

## Next behavior under discussion

Both organization paths, verified contact email before membership, provider-verified contact email, contractor invitation email matching, and account-linking policies are accepted. Still define hostname-to-organization routing and registry authority, full organization creation details, invitation discovery/issuance and membership roles beyond the contractor invitation path, the pre-organization account/session contract, the generic post-login destination, and provider availability. Administrator approval is not an accepted join path. Explicitly configure Better Auth for the verified-email automatic path and authenticated explicit-link path rather than relying on defaults.
