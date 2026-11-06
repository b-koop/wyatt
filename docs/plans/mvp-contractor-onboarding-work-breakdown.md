# MVP contractor onboarding: agent work breakdown

**Status:** Architecture/dependency reference; superseded as the ticket breakdown by [the line-by-line GitHub issue draft](mvp-contractor-onboarding-github-issues-draft.md).  
**Scope:** The 13 `@mvp` scenarios in [the MVP feature map](../../e2e/features/README.md) and their 80 individual Gherkin step lines.  
**Purpose:** Give agents small, dependency-aware work items and preserve traceability from each Given/When/Then line to the work that makes it true.

## Shared understanding

The slice begins with a seeded U.S. organization that is already approved for contractor signup and has an authenticated administrator. It does not include self-serve organization creation or the approval decision. The administrator confirms the contracting business identity and invites one contractor. The contractor signs in through a configured provider, proves a verified contact email matching the invitation, receives access only to the invited organization, and starts onboarding.

The repository currently has behavior specifications and platform ports, but no implemented login, OAuth callback/session, organization host resolution, contractor invitation, contractor onboarding module, or service/browser steps for these scenarios. Treat this as a build plan, not a list of issues that can all start immediately.

## Important policy and readiness gaps

These are explicit gates before implementation of the affected work:

| Gate | Scope and decision needed | Blocks |
| --- | --- | --- |
| G-01: Invitation lifecycle | Decide token expiry, single-use/reuse, duplicate email behavior, and what “pending until the contractor enters onboarding” means. The current invitation scenario is `@draft @needs-human-validation`. | WB-05, WB-06 |
| G-02: Onboarding task catalog | Name the first U.S. tasks, owners, statuses, completion behavior, and why each sensitive field/document is requested. Keep conditional tax/reporting requirements out until applicable services and launch states are chosen. | WB-08 |
| G-03: Trusted invitation/host resolution | Decide how an opaque invite resolves its organization safely before an organization-scoped `ExecutionContext` exists, and how the current host is bound to that same organization. | WB-01, WB-03, WB-06 |
| G-04: AUTH-018 scope | AUTH-018 describes generic “join an existing organization” and overlaps AUTH-020 for this invite-only MVP. Decide whether to rewrite it as the missing-verified-email branch of contractor invitation redemption or remove it from this slice. Do not build administrator approval as part of this MVP by implication. | WB-06, WB-09 |
| G-05: Provider set and email delivery | Confirm which provider(s) are configured first (GitHub, Discord, or both) and whether local/test email delivery is sufficient for the first runnable slice. | WB-02, WB-04 |

The provider verified-email and invitation-email match rules are already accepted in [DEC-0008](../../docs/decisions/DEC-0008-verified-provider-email-as-contact-email.md) and [DEC-0009](../../docs/decisions/DEC-0009-contractor-invitation-email-match.md). A mismatch must leave the invite unredeemed and allow retry after verifying the invited address. Do not reopen those decisions while resolving the mechanics above.

## Work order

`WB-00` is a short coordination/refinement item. After its gates are resolved, work can proceed in parallel where the dependency column permits. Implement service/domain behavior before the corresponding UI flow; add executable BDD steps as each behavior lands.

| Order | ID / outcome title | What the agent delivers | Depends on | Gherkin coverage |
| --- | --- | --- | --- | --- |
| 0 | **WB-00 — Close MVP implementation gates** | Record decisions for G-01 through G-05 in the feature/decision docs. Confirm scope remains a pre-approved seeded organization and one contractor invitation. | None | AUTH-018; ONBOARDING-003; ONBOARDING-002; AUTH-001/002 provider choices |
| 1 | **WB-01 — Resolve a trusted seeded organization context** | Define and implement the minimal organization registry/host binding and seeded pre-approved organization/admin setup needed by the slice. Invitation lookup must not query arbitrary tenant data outside a safe boundary. Build the context required by `@wyatt/service` and enforce `withOrganization` for tenant reads/writes. | WB-00 (G-03) | AUTH-003, AUTH-007, AUTH-020, ONBOARDING-001/003/002 setup lines |
| 1 | **WB-02 — Implement provider session and callback boundary** | Implement the accepted ADR-0010 auth adapter/composition behind existing ports; show only configured providers; handle OAuth start, successful callback, cancellation, invalid callback/provider failure, and session issuance without exposing credentials/tokens. Preserve invite return destination. | WB-00 (G-05); WB-01 for organization-bound sessions | AUTH-001–005, AUTH-012 |
| 1 | **WB-03 — Create or authenticate the provider account safely** | Map provider identities and verified-email claims into Wyatt accounts according to DEC-0004/0008. Create a first-time Wyatt account for an unlinked provider identity; do not grant organization access from a provider email or request parameter alone. | WB-00; WB-02 | AUTH-003, AUTH-012, AUTH-020 account lines |
| 1 | **WB-04 — Confirm the contracting business identity** | Add the smallest domain/service operation and administrator UI to confirm the legal name and address, allow workspace-name reuse, and explain any additional sensitive data only when an enabled service requires it. Keep workspace identity distinct from legal-entity identity. | WB-01 | ONBOARDING-001 |
| 2 | **WB-05 — Issue and track a contractor invitation** | Add an organization-scoped admin operation to create/send an invitation for a named contractor and confirmed business, record pending state, and resend while pending. Use an injectable delivery adapter; do not place invitation policy in the UI. | WB-00 (G-01, G-05); WB-01; WB-04 | ONBOARDING-003 admin/send/status/resend lines |
| 2 | **WB-06 — Redeem an invitation with verified-email matching** | Resolve the invitation safely; collect and verify the invite address if no provider-verified contact email exists; compare normalized verified contact email to invitation destination; reject mismatch without membership or onboarding access; allow retry; atomically associate the account and create only the invited organization context. | WB-00 (G-01, G-03, G-04); WB-01; WB-02; WB-03; WB-05 | AUTH-018, AUTH-020, AUTH-021; ONBOARDING-003 entry line |
| 3 | **WB-07 — Start contractor onboarding from redeemed access** | Add the service/domain operation to capture work state and start date, create a pending contractor onboarding record once, and preserve organization scope. Keep classification responsibility with the organization. | WB-00 (G-02); WB-01; WB-06 | ONBOARDING-002 record and classification lines |
| 3 | **WB-08 — Show the first applicable onboarding tasks** | Implement the task catalog and task-list read model/UI with named owner, status, and field/document purpose using decisions from G-02. Do not infer universal W-9, tax, reporting, or classification requirements. | WB-00 (G-02); WB-07 | ONBOARDING-002 task/purpose lines |
| 4 | **WB-09 — Complete browser and service BDD coverage for the slice** | Add service-level steps for domain behavior and UI steps for visible login/invitation/onboarding behavior; use builders/commands for data setup. Keep the feature unskipped and make each tagged scenario executable in its intended project. Resolve AUTH-018 per G-04 first. | WB-01 through WB-08 as relevant; G-04 | All 13 tagged scenarios |

### Suggested agent lanes

- **Lane A — Platform/auth:** WB-01, WB-02, WB-03. WB-01 is the security boundary for both provider callback and invitation redemption.
- **Lane B — Admin/business setup:** WB-04, then WB-05. WB-04 may be designed while WB-01 proceeds, but its persistence/service work needs the organization context.
- **Lane C — Contractor access:** WB-06 after invitation and auth contracts stabilize; it depends on WB-05 and the auth/account work.
- **Lane D — Contractor record/tasks:** WB-07 and WB-08 after WB-06; WB-08 must wait for G-02.
- **BDD support:** Begin step-definition scaffolding alongside each capability, but WB-09 closes the integrated scenario coverage after the behavior is available.

This earlier grouped view is retained for architecture and dependency context. The current ATDD ticket plan uses one issue per distinct Gherkin step line, including Given setup lines; repeated identical lines share one issue and list every scenario occurrence. Given lines should be implemented as reusable builders/fixtures rather than production features.

## Ticket definitions

### WB-00 — Close MVP implementation gates

- **Goal:** Make the draft scenarios implementable without inventing invitation lifecycle or task rules.
- **User benefit:** Agents can build the same contractor journey and avoid incompatible assumptions.
- **Primary acceptance:** Given the current MVP feature map, when gates G-01 through G-05 are reviewed, then each gate has an explicit accepted decision or a documented scope removal, and the feature map points to it.
- **Verification area:** Feature/decision documentation only.

### WB-01 — Resolve a trusted seeded organization context

- **Goal:** Establish the pre-created, pre-approved organization and administrator context needed for the first slice, including host-to-organization resolution.
- **User benefit:** A login or invitation link cannot silently grant access to another organization.
- **Primary acceptance:** Given a request for a host bound to organization A and an identity/invitation bound to organization B, when Wyatt resolves organization context, then the request receives no organization-B session or data.
- **Dependencies:** WB-00/G-03.
- **Code references:** [architecture rules](../architecture.md); [host theme stub](../../apps/web/src/lib/organization.ts); [ExecutionContext](../../packages/platform/kernel/src/index.ts); [organization-scoped service composition](../../packages/service/src/index.ts); [ADR-0010](../adr/0010-authentication-oauth.md).
- **Verification area:** Platform/service boundary and organization-scoped persistence; seed/builders for service scenarios.

### WB-02 — Implement provider session and callback boundary

- **Goal:** Complete people sign-in through the configured provider set using the existing auth port/registry and ADR-0010 adapter boundary.
- **User benefit:** The contractor can sign in without Wyatt handling provider passwords, and failures do not create sessions or leak tokens.
- **Primary acceptance:** Given an available configured provider, when the user completes, cancels, or fails the provider flow, then success creates an authenticated provider identity and cancellation/failure creates no session and shows a retry path.
- **Dependencies:** WB-00/G-05; organization-bound session completion depends on WB-01.
- **Code references:** [auth ports](../../packages/platform/auth/src/index.ts); [provider registry](../../packages/platform/auth-providers/src/index.ts); [ADR-0010](../adr/0010-authentication-oauth.md); [login feature](../../e2e/features/login.feature).
- **Verification area:** Auth adapter/provider claim mapping; server composition; `/login` and callback UI behavior.

### WB-03 — Create or authenticate the provider account safely

- **Goal:** Map provider identity to an existing Wyatt account or create a new account under the accepted verified-email linking policy.
- **User benefit:** A first-time contractor can create an account without accidentally inheriting another person’s account or organization access.
- **Primary acceptance:** Given an unlinked provider identity with no matching verified Wyatt email, when sign-up succeeds, then Wyatt creates one provider account and issues no organization membership until an authorized invite is redeemed.
- **Dependencies:** WB-02; access issuance depends on WB-01 and WB-06.
- **Code references:** [DEC-0004](../../docs/decisions/DEC-0004-verified-email-account-linking.md); [DEC-0008](../../docs/decisions/DEC-0008-verified-provider-email-as-contact-email.md); [AUTH-012](../../e2e/features/login.feature).
- **Verification area:** Auth/account service behavior and provider identity mapping.

### WB-04 — Confirm the contracting business identity

- **Goal:** Save the legal contracting business name/address separately from workspace identity and permit reuse of workspace name when correct.
- **User benefit:** The invited contractor sees which business the engagement is with, without forcing unrelated EIN or payment setup.
- **Primary acceptance:** Given an authorized admin and a workspace name, when the admin confirms that name and the business address as the legal identity, then Wyatt records the contracting business identity and proceeds without requiring EIN, formation documents, or payment details when no enabled service requires them.
- **Dependencies:** WB-01.
- **Code references:** [ONBOARDING-001](../../e2e/features/onboarding/contractor.feature); [DEC-0006](../../docs/decisions/DEC-0006-workspace-and-contractor-identity.md); [architecture rules](../architecture.md).
- **Verification area:** Domain/service operation, tenant-scoped persistence, and admin UI.

### WB-05 — Issue and track a contractor invitation

- **Goal:** Let an authorized admin invite one named contractor to the confirmed contracting business, see pending state, and resend while pending.
- **User benefit:** The contractor receives a clear, business-branded entry link and the admin can tell whether the contractor has entered onboarding.
- **Primary acceptance:** Given a pre-approved organization with confirmed business identity and an authorized admin, when the admin sends an invitation, then Wyatt delivers the named-business link and displays the invitation as pending until the contractor enters onboarding.
- **Dependencies:** WB-00/G-01 and G-05; WB-01; WB-04.
- **Code references:** [ONBOARDING-003](../../e2e/features/onboarding/contractor.feature); [organization-scoped service composition](../../packages/service/src/index.ts).
- **Verification area:** Invitation domain/service, delivery adapter, admin status/resend UI. Do not implement lifecycle rules not decided by G-01.

### WB-06 — Redeem an invitation with verified-email matching

- **Goal:** Bind the authenticated provider account to the exact invited organization only after the verified Wyatt contact email matches the invitation destination.
- **User benefit:** The invited person can continue onboarding securely, while a different email cannot claim the invitation.
- **Primary acceptance:** Given a valid invitation addressed to one email and an authenticated account with a different verified contact email, when the user redeems the invitation, then no organization membership or onboarding access is granted and the user can retry after verifying the invitation address.
- **Dependencies:** WB-00/G-01, G-03, G-04; WB-01, WB-02, WB-03, WB-05.
- **Code references:** [DEC-0008](../../docs/decisions/DEC-0008-verified-provider-email-as-contact-email.md); [DEC-0009](../../docs/decisions/DEC-0009-contractor-invitation-email-match.md); [AUTH-018/020/021](../../e2e/features/login.feature).
- **Verification area:** Invitation redemption transaction, email verification boundary, organization membership, session scope, and UI retry behavior.

### WB-07 — Start contractor onboarding from redeemed access

- **Goal:** Record work state/start date and create a pending contractor onboarding record for the invited person.
- **User benefit:** The organization can track a real contractor onboarding without treating the record as a worker-classification decision.
- **Primary acceptance:** Given an invited contractor with access to the correct organization and recorded work state/start date, when the contractor starts onboarding, then Wyatt creates one pending contractor onboarding record and leaves classification responsibility with the organization.
- **Dependencies:** WB-00/G-02; WB-01 and WB-06.
- **Code references:** [ONBOARDING-002](../../e2e/features/onboarding/contractor.feature); [architecture rules](../architecture.md).
- **Verification area:** Workforce module service operation and organization-scoped persistence; idempotency of start action.

### WB-08 — Show the first applicable onboarding tasks

- **Goal:** Present the agreed first task list with owner, status, and purpose for each requested sensitive field/document.
- **User benefit:** Contractor and organization understand what is required and why, with responsibility visible.
- **Primary acceptance:** Given a pending onboarding record and the accepted initial task catalog, when the contractor opens onboarding, then Wyatt shows each applicable task with its owner and status and explains the purpose of sensitive data requests.
- **Dependencies:** WB-00/G-02; WB-07.
- **Code references:** [ONBOARDING-002](../../e2e/features/onboarding/contractor.feature); [legal boundaries](../../e2e/features/onboarding/back-end-and-legal.md).
- **Verification area:** Task catalog, service read model, and contractor UI. Do not encode a universal W-9 or state-reporting rule.

### WB-09 — Complete browser and service BDD coverage for the slice

- **Goal:** Make all 13 scoped scenarios executable and traceable to service behavior or browser-visible behavior.
- **User benefit:** The agreed contractor signup path can be run end to end and regressions remain visible.
- **Primary acceptance:** Given the 13 MVP scenarios, when the service and UI BDD projects run against their intended features, then every scenario has real setup/steps and asserts its specified outcome without being skipped.
- **Dependencies:** WB-01–WB-08 and the AUTH-018 disposition in WB-00.
- **Code references:** [ADR-0006](../adr/0006-testing-strategy.md); [Playwright config](../../playwright.config.ts); [existing UI steps](../../e2e/steps/ui/app-shell.steps.ts); [BDD fixtures](../../e2e/support/fixtures.ts).
- **Verification area:** Service steps under `e2e/steps/service/`; browser steps under `e2e/steps/ui/`; appropriate feature placement/project configuration. Follow current AGENTS.md and Next.js docs before changing application code.

## Gherkin line-to-ticket traceability

Each source step line is listed individually below. “Given” lines are test-data/precondition work, normally delivered through seeded data, builders, or earlier capabilities. “When” and “Then/And” lines belong to the behavior ticket shown. The scenario IDs are stable; source line links point to the current feature lines.

### Login and invitation access

| Source line | Gherkin step | Owning work |
| --- | --- | --- |
| [AUTH-001:9](../../e2e/features/login.feature#L9) | Given I am not signed in | WB-09 fixture |
| [AUTH-001:10](../../e2e/features/login.feature#L10) | When I open `/login` | WB-02 |
| [AUTH-001:11](../../e2e/features/login.feature#L11) | Then I see the available sign-in providers | WB-02 |
| [AUTH-001:12](../../e2e/features/login.feature#L12) | And I can choose GitHub or Discord | WB-00/G-05, WB-02 |
| [AUTH-002:16](../../e2e/features/login.feature#L16) | Given I am viewing the login route | WB-09 fixture |
| [AUTH-002:17](../../e2e/features/login.feature#L17) | When I choose a configured sign-in provider | WB-02 |
| [AUTH-002:18](../../e2e/features/login.feature#L18) | Then I am redirected to that provider to authenticate | WB-02 |
| [AUTH-002:19](../../e2e/features/login.feature#L19) | And Wyatt does not receive my provider password | WB-02 |
| [AUTH-003:23](../../e2e/features/login.feature#L23) | Given I started sign-in with a configured provider | WB-09 fixture, WB-02 |
| [AUTH-003:24](../../e2e/features/login.feature#L24) | When the provider confirms my identity and returns me to Wyatt | WB-02 |
| [AUTH-003:25](../../e2e/features/login.feature#L25) | Then Wyatt creates or authenticates my provider account | WB-03 |
| [AUTH-003:26](../../e2e/features/login.feature#L26) | And Wyatt grants organization-scoped access only after matching my account to the organization resolved for this host | WB-01, WB-03 |
| [AUTH-003:27](../../e2e/features/login.feature#L27) | And I continue to the intended destination or the onboarding step required by my account state | WB-02, WB-06 |
| [AUTH-004:31](../../e2e/features/login.feature#L31) | Given I started sign-in with a configured provider | WB-09 fixture, WB-02 |
| [AUTH-004:32](../../e2e/features/login.feature#L32) | When I decline authorization or cancel the provider flow | WB-02 |
| [AUTH-004:33](../../e2e/features/login.feature#L33) | Then I do not gain a signed-in session | WB-02 |
| [AUTH-004:34](../../e2e/features/login.feature#L34) | And I see a clear way to try again | WB-02 |
| [AUTH-005:38](../../e2e/features/login.feature#L38) | Given I started sign-in with a configured provider | WB-09 fixture, WB-02 |
| [AUTH-005:39](../../e2e/features/login.feature#L39) | When the provider returns an error or the callback cannot be validated | WB-02 |
| [AUTH-005:40](../../e2e/features/login.feature#L40) | Then I do not gain a signed-in session | WB-02 |
| [AUTH-005:41](../../e2e/features/login.feature#L41) | And I see a recoverable sign-in error without secrets or provider tokens | WB-02 |
| [AUTH-007:51](../../e2e/features/login.feature#L51) | Given I started sign-in from an organization-specific Wyatt host | WB-01, WB-09 fixture |
| [AUTH-007:52](../../e2e/features/login.feature#L52) | When the returned identity is bound to a different organization | WB-01, WB-02 |
| [AUTH-007:53](../../e2e/features/login.feature#L53) | Then Wyatt rejects the session for this host | WB-01, WB-02 |
| [AUTH-007:54](../../e2e/features/login.feature#L54) | And I see a sign-in error that does not disclose another organization's information | WB-02 |
| [AUTH-012:89](../../e2e/features/login.feature#L89) | Given I do not already have a Wyatt account for this provider identity | WB-09 fixture |
| [AUTH-012:90](../../e2e/features/login.feature#L90) | And the provider email does not match an existing Wyatt account as verified | WB-09 fixture, WB-03 |
| [AUTH-012:91](../../e2e/features/login.feature#L91) | When I choose to sign up with GitHub or Discord | WB-02 |
| [AUTH-012:92](../../e2e/features/login.feature#L92) | Then Wyatt creates an account for my provider identity | WB-03 |
| [AUTH-020:133](../../e2e/features/login.feature#L133) | Given I have a valid contractor onboarding invitation for a pre-approved organization | WB-01, WB-05, WB-09 fixture |
| [AUTH-020:134](../../e2e/features/login.feature#L134) | And the invitation is addressed to a specific email | WB-05 |
| [AUTH-020:135](../../e2e/features/login.feature#L135) | And I have followed the invitation link | WB-05, WB-06 |
| [AUTH-020:136](../../e2e/features/login.feature#L136) | When I authenticate with a configured provider | WB-02 |
| [AUTH-020:137](../../e2e/features/login.feature#L137) | Then Wyatt creates or authenticates my provider account according to the account-linking rules | WB-03 |
| [AUTH-020:138](../../e2e/features/login.feature#L138) | And Wyatt accepts a provider email marked verified as my contact email when it matches the invitation address | WB-03, WB-06 |
| [AUTH-020:139](../../e2e/features/login.feature#L139) | And when my provider supplies no verified email, Wyatt asks me to provide and verify the invitation address | WB-06 |
| [AUTH-020:140](../../e2e/features/login.feature#L140) | When my verified contact email matches the invitation address | WB-06 |
| [AUTH-020:141](../../e2e/features/login.feature#L141) | And Wyatt associates my account with the organization authorized by the invitation | WB-01, WB-06 |
| [AUTH-020:142](../../e2e/features/login.feature#L142) | And Wyatt grants me access only to that organization | WB-01, WB-06 |
| [AUTH-020:143](../../e2e/features/login.feature#L143) | And Wyatt takes me to the contractor onboarding entry point for that organization | WB-06, WB-07 |
| [AUTH-020:144](../../e2e/features/login.feature#L144) | And Wyatt does not ask me to create or choose another organization | WB-06 |
| [AUTH-021:148](../../e2e/features/login.feature#L148) | Given I have a valid contractor onboarding invitation addressed to one email | WB-05, WB-09 fixture |
| [AUTH-021:149](../../e2e/features/login.feature#L149) | And I authenticate with a Wyatt account whose verified contact email is different | WB-03, WB-09 fixture |
| [AUTH-021:150](../../e2e/features/login.feature#L150) | When I try to redeem the invitation | WB-06 |
| [AUTH-021:151](../../e2e/features/login.feature#L151) | Then Wyatt does not associate my account with the invited organization | WB-06 |
| [AUTH-021:152](../../e2e/features/login.feature#L152) | And Wyatt does not grant me access to the organization's contractor onboarding | WB-06 |
| [AUTH-021:153](../../e2e/features/login.feature#L153) | And Wyatt explains that the verified contact email must match the invitation address | WB-06 |
| [AUTH-021:154](../../e2e/features/login.feature#L154) | And I can retry after verifying the invitation address as my contact email | WB-06 |
| [AUTH-018:158](../../e2e/features/login.feature#L158) | Given I have signed up with GitHub or Discord | WB-03, WB-09 fixture |
| [AUTH-018:159](../../e2e/features/login.feature#L159) | And I do not yet belong to a Wyatt organization | WB-09 fixture |
| [AUTH-018:160](../../e2e/features/login.feature#L160) | And I do not have a verified contact email address | WB-09 fixture |
| [AUTH-018:161](../../e2e/features/login.feature#L161) | When I try to join an existing organization | WB-00/G-04, WB-06 |
| [AUTH-018:162](../../e2e/features/login.feature#L162) | Then Wyatt asks me to provide and verify a contact email address | WB-06 |
| [AUTH-018:163](../../e2e/features/login.feature#L163) | And Wyatt does not associate my account with the organization until that email is verified | WB-06 |
| [AUTH-018:164](../../e2e/features/login.feature#L164) | When I verify the contact email address | WB-06 |
| [AUTH-018:165](../../e2e/features/login.feature#L165) | Then I can continue with the invitation or administrator approval process | WB-00/G-04, WB-06 |

### Business identity and contractor onboarding

| Source line | Gherkin step | Owning work |
| --- | --- | --- |
| [ONBOARDING-001:11](../../e2e/features/onboarding/contractor.feature#L11) | Given a U.S. business has created a Wyatt workspace | WB-01, WB-09 fixture |
| [ONBOARDING-001:12](../../e2e/features/onboarding/contractor.feature#L12) | And the organization is pre-approved to sign up U.S. contractors | WB-01, WB-09 fixture |
| [ONBOARDING-001:13](../../e2e/features/onboarding/contractor.feature#L13) | When an authorized organization administrator prepares contractor onboarding | WB-04 |
| [ONBOARDING-001:14](../../e2e/features/onboarding/contractor.feature#L14) | Then Wyatt asks the administrator to confirm the contracting business's legal name and address | WB-04 |
| [ONBOARDING-001:15](../../e2e/features/onboarding/contractor.feature#L15) | And Wyatt lets the administrator use the workspace name as the legal name when it is correct | WB-04 |
| [ONBOARDING-001:16](../../e2e/features/onboarding/contractor.feature#L16) | And Wyatt does not require an EIN, formation documents, or payment details unless an enabled service requires them | WB-04 |
| [ONBOARDING-001:17](../../e2e/features/onboarding/contractor.feature#L17) | And Wyatt explains why any additional sensitive information is needed | WB-04 |
| [ONBOARDING-003:21](../../e2e/features/onboarding/contractor.feature#L21) | Given the organization is pre-approved to sign up U.S. contractors | WB-01, WB-09 fixture |
| [ONBOARDING-003:22](../../e2e/features/onboarding/contractor.feature#L22) | And the contracting business identity has been confirmed | WB-04, WB-09 fixture |
| [ONBOARDING-003:23](../../e2e/features/onboarding/contractor.feature#L23) | And an authorized administrator has the contractor's name and email address | WB-09 fixture |
| [ONBOARDING-003:24](../../e2e/features/onboarding/contractor.feature#L24) | When the administrator sends the contractor an onboarding invitation | WB-05 |
| [ONBOARDING-003:25](../../e2e/features/onboarding/contractor.feature#L25) | Then Wyatt emails the contractor a link to begin onboarding for the named business | WB-05 |
| [ONBOARDING-003:26](../../e2e/features/onboarding/contractor.feature#L26) | And Wyatt shows the invitation as pending until the contractor enters onboarding | WB-05, WB-00/G-01 |
| [ONBOARDING-003:27](../../e2e/features/onboarding/contractor.feature#L27) | And the administrator can resend a pending invitation | WB-05, WB-00/G-01 |
| [ONBOARDING-003:28](../../e2e/features/onboarding/contractor.feature#L28) | And the contractor can use the invitation to sign in or create an account before continuing | WB-02, WB-03, WB-06 |
| [ONBOARDING-002:34](../../e2e/features/onboarding/contractor.feature#L34) | Given the organization is pre-approved to sign up U.S. contractors | WB-01, WB-09 fixture |
| [ONBOARDING-002:35](../../e2e/features/onboarding/contractor.feature#L35) | And the contracting business identity has been confirmed | WB-04, WB-09 fixture |
| [ONBOARDING-002:36](../../e2e/features/onboarding/contractor.feature#L36) | And the contractor can access the onboarding entry point | WB-06, WB-09 fixture |
| [ONBOARDING-002:37](../../e2e/features/onboarding/contractor.feature#L37) | And the engagement's work state and start date are recorded | WB-07, WB-09 fixture |
| [ONBOARDING-002:38](../../e2e/features/onboarding/contractor.feature#L38) | When the contractor starts onboarding | WB-07 |
| [ONBOARDING-002:39](../../e2e/features/onboarding/contractor.feature#L39) | Then Wyatt creates a pending contractor onboarding record | WB-07 |
| [ONBOARDING-002:40](../../e2e/features/onboarding/contractor.feature#L40) | And Wyatt shows the applicable engagement, tax, and reporting tasks with their owner and status | WB-08 |
| [ONBOARDING-002:41](../../e2e/features/onboarding/contractor.feature#L41) | And Wyatt explains why each sensitive field or document is requested | WB-08 |
| [ONBOARDING-002:42](../../e2e/features/onboarding/contractor.feature#L42) | And the organization retains responsibility for the worker-classification decision | WB-07, WB-08 |

## Start-ready summary

**Can start first:** WB-00. Then WB-01 and the provider boundary work WB-02/WB-03 can proceed once the trusted-organization contract is set; WB-04 can be designed in parallel but needs WB-01 for implementation.  
**Wait for decisions:** WB-05/06 until invitation lifecycle and safe token resolution are decided; WB-08 until the actual task catalog and owner/status rules are written.  
**Build sequence:** Seeded organization/context → auth/account → confirmed contracting business → invitation issue/delivery → email-matched redemption and organization membership → pending onboarding record → task list → end-to-end executable scenarios.

## Evidence and architectural constraints

- Architecture and ADRs require modules to be isolated; web code calls service operations; cross-module writes use domain events; all tenant DB access is organization-scoped with `withOrganization`; expected business failures return `Result`.
- ADR-0010 defines a Better Auth adapter as Phase 1 work behind `@wyatt/auth`, `@wyatt/auth-providers`, and server composition. The current ports/registry are scaffolding, not working OAuth.
- ADR-0006 requires service-level Gherkin steps for domain behavior and browser steps only for UI behavior. Current UI steps cover only the app shell; current login scenarios have no auth steps.
- `apps/web/src/lib/organization.ts` is a static demo organization resolver; `ExecutionContext` already requires an organization ID. Invitation resolution is therefore a specific design dependency, not a routine lookup.
- No application modules exist yet. Build the first real capability with its public package boundary and service registration; do not create an empty placeholder module just to satisfy the architecture map.
