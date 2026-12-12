# Feature specification map

The repository uses `e2e/features/` for Gherkin behavior contracts. Top-level features describe browser-facing flows; domain folders contain service-level specs, consistent with [ADR 0006](../../docs/adr/0006-testing-strategy.md).

## Capabilities

| Capability | Outcome | Classification | Origin | Scope status | Specification |
| --- | --- | --- | --- | --- | --- |
| App shell | Discover domain areas and view the themed landing page. | Supporting | Existing | Existing draft | [app-shell.feature](app-shell.feature) |
| Login and account landing | Authenticate with a configured social provider and reach the authorized next step or signed-in account landing. | Core | Requested | Social signup, create-or-join paths, verified contact email before membership, and email-based account-linking policy are accepted product behavior. Role-specific landing content and production grants remain draft; self-service organization setup and cross-provider linking remain outside the current slice. | [login.feature](login.feature), [account landing proposal](authentication/account-landing.feature), [authentication map](authentication/README.md) |
| Role dashboards | Open and act on assigned work from the signed-in dashboard. | Supporting | Requested | Draft workflow scenarios for five roles. The local dashboards currently display sample data. | [Dashboard workflow proposals](dashboards/README.md) |
| Organization creation | Set up an organization workspace using a type-specific creation path. | Core | Requested | Draft paths for for-profit business, nonprofit, public-sector organization, and other organization; legal/tax details stay conditional on jurisdiction and enabled services | [organization-creation.feature](organizations/organization-creation.feature), [authentication map](authentication/README.md) |
| Contractor onboarding | Start a contractor engagement onboarding record and surface applicable tasks. | Core | Requested | The U.S. first slice is in scope. The workspace/contracting-business identity boundary is accepted; task contents, detailed required fields, classification decisions/tooling, conditional W-9 collection, and state-specific reporting remain open or out of scope as noted below. | [contractor.feature](onboarding/contractor.feature), [legal boundaries](onboarding/back-end-and-legal.md) |

## Contractor onboarding first-slice status

This table tracks what is decided, documented, and still needs refinement for the first U.S. contractor-onboarding path. “Accepted policy” records human agreement to that policy; it does not mean the full flow is implementation-ready.

| Area | Status | Current record | Still to refine |
| --- | --- | --- | --- |
| Business workspace | Accepted policy: create a workspace from its name and primary operating jurisdiction; it is not a legal entity. | [Organization creation](organizations/organization-creation.feature), [DEC-0006](../../docs/decisions/DEC-0006-workspace-and-contractor-identity.md) | Exact jurisdiction choices and validation. |
| Initial administrator | Accepted: the organization creator becomes its initial administrator. | [DEC-0003](../../docs/decisions/DEC-0003-organization-onboarding-paths.md) | Authorized bootstrap and recovery if admin provisioning fails. |
| Contracting business identity | Accepted policy: confirm legal name and address before contractor onboarding proceeds; reuse the workspace name as the legal name when correct. | [Contractor onboarding](onboarding/contractor.feature), [DEC-0006](../../docs/decisions/DEC-0006-workspace-and-contractor-identity.md) | Address type, evidence/verification, sole-proprietor handling, and multiple entities. |
| Start condition | MVP assumption: the organization is already pre-approved to sign up U.S. contractors. The draft flow also needs the contractor entry point, work state, and start date. | [Contractor onboarding](onboarding/contractor.feature), [DEC-0007](../../docs/decisions/DEC-0007-pre-approved-contractor-sign-up.md) | How the contractor gets access; whether any per-engagement approval is required. |
| Contractor invitation | Draft recommendation: email a named-business onboarding link, show pending status, and allow resend. The recipient must authenticate with a verified contact email matching the invitation. | [ONBOARDING-003](onboarding/contractor.feature), [DEC-0009](../../docs/decisions/DEC-0009-contractor-invitation-email-match.md); vendor pattern summarized below | Link expiry and reuse, duplicate addresses, and exact invitation status transitions. |
| Onboarding task list | Draft flow stub: show applicable tasks, owner, and status. | [Contractor onboarding](onboarding/contractor.feature) | Task set, ownership, completion rules, corrections, and failure recovery. |
| Tax and classification | Explicit boundary: no automated classification decision or universal field list; W-9 and state reporting depend on applicable service and jurisdiction. | [Legal boundaries](onboarding/back-end-and-legal.md) | Revisit when launch states, payment services, and reporting responsibility are chosen. |

## MVP vertical slice: U.S. contractor sign-up

The first slice starts with a verified organization administrator and a business workspace that has already been created and pre-approved to sign up U.S. contractors. Workspace creation and organization approval are setup, not part of this contractor-onboarding slice. The contractor authenticates through a configured social provider as part of the slice.

| Order | Scenario | Slice role | Current specification state |
| --- | --- | --- | --- |
| 1 | [`id-onboarding-001`](onboarding/contractor.feature) | Confirm the contracting business identity before contractor onboarding proceeds. | Accepted policy; `@mvp`. |
| 2 | [`id-onboarding-003`](onboarding/contractor.feature) | Email the contractor an invitation link and track pending entry. | Draft recommendation; `@mvp`, needs validation of invitation lifecycle details. |
| 3 | [`id-auth-001`](login.feature) | Open login and see the configured providers. | Draft; `@mvp`. |
| 4 | [`id-auth-002`](login.feature) | Start provider authentication. | Draft; `@mvp`. |
| 5 | [`id-auth-003`](login.feature) | Return successfully and create or authenticate the provider account. | Draft; `@mvp`. |
| 6 | [`id-auth-012`](login.feature) | Create a Wyatt account for a first-time contractor identity. | Accepted policy; `@mvp`. |
| 7 | [`id-auth-018`](login.feature) | Collect and verify a contact email when the provider supplies no verified email. | Accepted policy; `@mvp`. |
| 8 | [`id-auth-020`](login.feature) | Authenticate from a matching-email invitation and continue into the invited organization's contractor onboarding. | Accepted; `@mvp`. |
| 9 | [`id-auth-021`](login.feature) | Block invitation redemption when the verified contact email differs from the invitation. | Accepted; `@mvp`. |
| 10 | [`id-onboarding-002`](onboarding/contractor.feature) | Create a pending U.S. contractor onboarding record and show applicable tasks. | Draft flow stub; `@mvp`, not ready to implement until task rules are refined. |
| 11 | [`id-auth-004`](login.feature) | Recover from provider cancellation without creating a session. | Draft; `@mvp`. |
| 12 | [`id-auth-005`](login.feature) | Recover from provider or callback failure without creating a session. | Draft; `@mvp`. |
| 13 | [`id-auth-007`](login.feature) | Reject a session for an organization different from the current host. | Draft security boundary; `@mvp`. |

**Minimum setup implied by the scenarios:**

- At least one of GitHub or Discord configured for the contractor's Wyatt login.
- An already-created U.S. for-profit workspace with its name and primary operating jurisdiction.
- The organization seeded as pre-approved for U.S. contractor sign-up; the production representation of this state is not defined.
- A verified organization administrator's account and an authenticated admin session.
- The contracting business's legal name and address to confirm; the workspace name may be reused when it is the legal name.
- A contractor test email address that can receive an invitation; contractor enters via the emailed link and signs in or creates an account.
- A contractor test identity that can authenticate with a configured provider; the invitation must remain the intended next step after sign-in.
- The engagement's U.S. work state and start date.

**Not yet specified:** the exact invitation link security, expiry and reuse rules, duplicate-address handling; what qualifies as a pre-approved organization and who records that status; whether individual engagement approval is required; and the exact onboarding task list, owners, completion rules, and recovery behavior. The 13 `@mvp` scenarios define intended scope but do not all have step definitions or implementation yet. The login feature is unskipped, but its browser scenarios need step definitions before they can run successfully.

### Invitation pattern research

The proposed Wyatt pattern is a direct email invitation with one clear action to begin onboarding, a recognizable business name, a pending state for the administrator, and a resend action. Deel documents inviting the contractor by email after contract preparation, with the contractor reviewing and signing; it also supports a personalized message or sharing the contract link. Rippling publicly documents sending onboarding links to employees or contractors and customizing invites for a batch. For Wyatt's first single-contractor slice, use the familiar email-and-link shape and defer contract signature, custom message editing, batch sends, and link sharing outside email. This is a product recommendation, not an accepted policy; lifecycle/security details remain open. ([Deel: create a contractor contract](https://help.letsdeel.com/hc/en-gb/articles/4407745459985-How-to-Create-a-Contractor-Contract-on-Deel), [Deel: contractor account overview](https://help.letsdeel.com/hc/en-gb/articles/9940209181457-Contractor-Account-Overview), [Rippling: September 2025 product updates](https://www.rippling.com/blog/september-2025-product-updates))

## Scope and non-goals

Authentication work currently means a browser login route and provider-based people sign-in. Social account creation is accepted. Signup offers creating an organization (creator becomes initial administrator) or joining an existing one through a valid invitation; administrator approval alone does not authorize membership. Organization routing, implementing the catalogued organization owner ahead of its current roadmap position, authorized organization bootstrap, and operational details are still open. Workforce provisioning, enterprise SSO, API client tokens, logout, and account recovery are not specified here.

## Tag registry

| Tag | Meaning | Placement |
| --- | --- | --- |
| `@ui` | Browser-level UI behavior, per ADR 0006. | Feature/scenario |
| `@id-<domain>-<number>` | Stable scenario identity; never recycle. | Scenario |
| `@draft` | Behavior has not been accepted by the human decision authority. | Scenario |
| `@reviewed` | Required independent reviews completed for this revision. No current scenario uses it. | Scenario |
| `@accepted` | Human accepted this exact behavior revision. | Scenario |
| `@superseded` | The behavior was displaced by a later recorded human decision; preserve its ID and history. | Scenario |
| `@needs-human-validation` | A material behavior or policy detail is open. | Scenario |
| `@out-of-scope` | Behavior is explicitly excluded from the current delivery scope; it may remain documented for future consideration. | Scenario |
| `@category-core` / `@category-supporting` | Distinguishes primary requested outcomes from supporting capabilities. | Scenario |
| `@mvp` | Scenario is included in the first agreed minimum vertical slice; it does not imply acceptance, implementation, or passing automation. | Scenario |
| `@auth` | Authentication capability grouping. | Scenario |
| `@worker_contractor` | Behavior specific to contractor workflows; does not determine legal worker classification. | Scenario |
| `@jurisdiction_us` | Behavior scoped to the United States; detailed state or federal applicability remains scenario-specific. | Scenario |

Lifecycle tags are scenario-level and mutually exclusive: exactly one of `@draft`, `@reviewed`, `@accepted`, or `@superseded`. `@accepted` cannot be combined with `@needs-human-validation`.

## Decisions and concerns

- [DEC-0001: Login route and GitHub/Discord sign-in policy](../../docs/decisions/DEC-0001-login-route-github-discord.md)
- [DEC-0002: Allow social sign-up](../../docs/decisions/DEC-0002-social-sign-up.md)
- [DEC-0003: Offer organization creation or joining after sign-up](../../docs/decisions/DEC-0003-organization-onboarding-paths.md)
- [DEC-0004: Account linking by verified email or explicit confirmation](../../docs/decisions/DEC-0004-verified-email-account-linking.md)
- [DEC-0005: Require a verified contact email before organization membership](../../docs/decisions/DEC-0005-verified-contact-email-for-organization-membership.md)
- [DEC-0006: Keep workspace identity separate from the contracting business identity](../../docs/decisions/DEC-0006-workspace-and-contractor-identity.md)
- [DEC-0008: Accept a verified provider email as the contact email](../../docs/decisions/DEC-0008-verified-provider-email-as-contact-email.md)
- [DEC-0009: Match the verified contact email to the contractor invitation](../../docs/decisions/DEC-0009-contractor-invitation-email-match.md)
- Organization creation paths and the field boundary are drafted in [organization-creation.feature](organizations/organization-creation.feature).
- Authentication concerns and canonical auth rules live in [authentication/README.md](authentication/README.md).

## Next behavior under discussion

For contractor onboarding, validate the draft invitation path, especially how an invited person claims access and what happens to expired, reused, or duplicate invitations. Then define the first task list with owners and completion/recovery behavior. Keep the current U.S. field, classification, conditional W-9, and state-reporting boundaries visible as the flow is refined.

For account and organization access, define organization host routing and bootstrap authority, how join requests and administrator approval work, contact-email handling when a provider has no email, and where a successful sign-in lands.

## Proposed contractor equipment handoff workshop

[Contractor equipment slice](onboarding/README.md) maps draft scenarios id-onboarding-014 through id-onboarding-019 and unresolved authority choices. [DEC-0011](../../docs/decisions/DEC-0011-contractor-equipment-shadow-rehearsal.md) preserves the original reviewers' critiques and Product recommendation. These additions are unaccepted and unimplemented; they do not change the existing first-slice policy or establish contractor readiness.
