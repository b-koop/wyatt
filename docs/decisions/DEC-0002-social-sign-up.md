# DEC-0002: Allow GitHub and Discord social sign-up

Status: accepted for authentication-account creation; organization access mechanics unresolved
Authority: human
Decision owner: human
Recorded: 2026-10-23
Affected: [AUTH-LOGIN](../../e2e/features/authentication/README.md), [AUTH-012](../../e2e/features/login.feature), [AUTH-C8 and AUTH-C10](../../e2e/features/authentication/README.md), [ADR 0010](../adr/0010-authentication-oauth.md)
Supersedes: account-eligibility policy in [DEC-0001](DEC-0001-login-route-github-discord.md)
Superseded by: none

## Context and constraints

DEC-0001 first recorded invited/pre-provisioned-only sign-in. The user later answered the invitation-matching question: “lets allow signing up with an account”. In context, this selects allowing a person to create a Wyatt account through GitHub or Discord social sign-up. The implementation is still only planned; the app has no auth code or user-registration flow.

ADR 0010 models the auth `Principal` with a `organizationId`, while the current kernel `Principal` has only id, kind, and permissions; `ExecutionContext` itself requires an organization. The app currently selects a single static demo organization in `apps/web/src/lib/organization.ts`, and GitHub/Discord identities do not inherently name a Wyatt organization. The selected account-creation behavior therefore does not by itself decide organization creation, membership, authorization, or access to organization data; the Principal contract also needs reconciliation before adapter implementation.

## Authority and user evidence

The human explicitly selected “lets allow signing up with an account” in response to the invitation flow alternatives. This supersedes the earlier “Only pre-provisioned or invited users (Recommended)” selection for whether an OAuth identity can create a Wyatt authentication account. It does not decide what organization a new account belongs to.

## Candidates considered

| ID | Candidate | Disposition | Evidence and assessment |
| --- | --- | --- | --- |
| DEC-0002-A | Allow first-time GitHub/Discord OAuth to create a Wyatt authentication account. | Chosen | Direct human instruction. |
| DEC-0002-B | Require an existing Wyatt account or invitation before OAuth sign-in. | Superseded | Earlier human instruction, replaced by the later choice. |

## Agent assessments

No independent agent assessments were run. The technical concerns below are based on repository and official provider documentation.

## Chosen option and rationale

Allow account creation through a configured GitHub or Discord identity when the provider identity is not already linked and no matching verified email links it to an existing Wyatt account under DEC-0004. AUTH-012 captures this accepted behavior. This choice concerns Wyatt authentication-account creation; it does not grant an organization membership or decide what organization context the new user receives.

## Consequences and reversal

Better Auth can create users during social sign-in. Wyatt must apply the selected policy in its adapter configuration and must not treat the external identity alone as organization membership. The old denial scenario AUTH-010 is retained as superseded; its scenario ID is not reused.

The user-facing signup is not ready for implementation until organization assignment mechanics are defined. The human later accepted the combined paths in DEC-0003. These alternatives were considered before that choice:

| Path | Result | Product effect |
| --- | --- | --- |
| Create an organization during signup | The first person becomes its initial administrator. | Self-service onboarding, but requires defining organization setup, uniqueness, initial authority, and organization-domain routing. |
| Create the user account, then require joining an existing organization | Signup can succeed before organization access. | Requires an explicit pending state and a secure invitation or administrator approval; the user cannot call organization-scoped services until joined. |
| Require organization selection or an existing organization invitation before signup completes | User creation and organization association happen together. | Strongly scoped onboarding, but an organization bootstrap and membership-approval journey still need definition. |

The Better Auth documentation says user records require an email. Discord may provide `email: null`; its suggested fallback is a provider-ID-derived placeholder in the reserved `.invalid` domain. That placeholder is not a contact address and cannot receive email. The provider identity itself remains the stable `(providerId, accountId)` pair. Keep any placeholder distinct from contact email and do not use it to assign organizations or merge accounts.

Recommendation while organization policy is open: treat a newly created Better Auth identity as an unbound account. Give it access only to organization setup or membership onboarding until it has an organization association; do not create an organization or grant organization-admin authority implicitly. Keep this account-level onboarding state outside organization-scoped `ExecutionContext`, then create the agreed organization-bound auth Principal/context only after membership is established.

## Reopening conditions

Reopen this decision if the user changes whether GitHub/Discord may create a Wyatt account, or if Better Auth changes its social sign-up and user-email requirements. Resolve organization bootstrap before enabling service access.

## Related research and follow-up

- Better Auth [OAuth documentation](https://better-auth.com/docs/concepts/oauth): user records currently require an email; Discord may omit it; the provider ID is the stable identity anchor and `mapProfileToUser` can provide a placeholder. It also provides `user.validateUserInfo` to reject OAuth before user creation/link/sign-in when eligibility rules are needed.
- Better Auth [Discord provider guide](https://better-auth.com/docs/authentication/discord): phone-only accounts can return no email despite the `email` scope.
- Better Auth [GitHub provider guide](https://better-auth.com/docs/authentication/github): latest label showed v1.7.12 on 2026-10-23; `user:email` is required to read private email addresses, and email may still be absent. Verify against the version selected during implementation.
- Next: define how organization details and organization routing work on creation, and how invitations or administrator approvals work on joining.

## Addendum (2026-10-23)

The human selected offering both organization creation and joining after social sign-up. See [DEC-0003](DEC-0003-organization-onboarding-paths.md). This resolves which broad paths are offered, but not their operational details or hostname mapping.
