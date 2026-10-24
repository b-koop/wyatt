# Feature specification map

The repository uses `e2e/features/` for Gherkin behavior contracts. Top-level features describe browser-facing flows; domain folders contain service-level specs, consistent with [ADR 0006](../../docs/adr/0006-testing-strategy.md).

## Capabilities

| Capability | Outcome | Classification | Origin | Scope status | Specification |
| --- | --- | --- | --- | --- | --- |
| App shell | Discover domain areas and view the themed landing page. | Supporting | Existing | Existing draft | [app-shell.feature](app-shell.feature) |
| Login | Create a Wyatt account and start or continue an organization-scoped session using GitHub or Discord after organization association. | Core | Requested | Account creation, create-or-join organization paths, verified contact email before organization membership, automatic linking for matching verified emails, and explicit linking otherwise accepted; organization form fields and operational details need human validation | [login.feature](login.feature), [authentication map](authentication/README.md) |
| Organization creation | Set up an organization workspace using a type-specific creation path. | Core | Requested | Draft paths for for-profit business, nonprofit, public-sector organization, and other organization; legal/tax details stay conditional on jurisdiction and enabled services | [organization-creation.feature](organizations/organization-creation.feature), [authentication map](authentication/README.md) |
| Contractor onboarding | Start a contractor engagement onboarding record and surface applicable tasks. | Core | Requested | US flow stub only; classification, required fields, state reporting, and tax-form conditions need validation | [contractor.feature](onboarding/contractor.feature), [legal boundaries](onboarding/back-end-and-legal.md) |

## Scope and non-goals

Authentication work currently means a browser login route and provider-based people sign-in. Social account creation is accepted. Signup offers creating an organization (creator becomes initial administrator) or joining an existing one (valid invitation or administrator approval required). Organization routing, implementing the catalogued organization owner ahead of its current roadmap position, authorized organization bootstrap, and operational details are still open. Workforce provisioning, enterprise SSO, API client tokens, logout, and account recovery are not specified here.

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
| `@skip` | Playwright BDD execution tag; temporarily excludes a feature with unimplemented steps from execution and missing-step generation failures. Remove it when the feature's steps are implemented. | Feature or scenario |
| `@category-core` / `@category-supporting` | Distinguishes primary requested outcomes from supporting capabilities. | Scenario |
| `@auth` | Authentication capability grouping. | Scenario |

Lifecycle tags are scenario-level and mutually exclusive: exactly one of `@draft`, `@reviewed`, `@accepted`, or `@superseded`. `@accepted` cannot be combined with `@needs-human-validation`.

## Decisions and concerns

- [DEC-0001: Login route and GitHub/Discord sign-in policy](../../docs/decisions/DEC-0001-login-route-github-discord.md)
- [DEC-0002: Allow social sign-up](../../docs/decisions/DEC-0002-social-sign-up.md)
- [DEC-0003: Offer organization creation or joining after sign-up](../../docs/decisions/DEC-0003-organization-onboarding-paths.md)
- [DEC-0004: Account linking by verified email or explicit confirmation](../../docs/decisions/DEC-0004-verified-email-account-linking.md)
- [DEC-0005: Require a verified contact email before organization membership](../../docs/decisions/DEC-0005-verified-contact-email-for-organization-membership.md)
- Organization creation paths and the field boundary are drafted in [organization-creation.feature](organizations/organization-creation.feature).
- Authentication concerns and canonical auth rules live in [authentication/README.md](authentication/README.md).

## Next behavior under discussion

Define organization host routing and bootstrap authority, how join requests and administrator approval work, contact-email handling when a provider has no email, and where a successful sign-in lands.
