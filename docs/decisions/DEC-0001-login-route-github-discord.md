# DEC-0001: Login route and GitHub/Discord sign-in policy

Status: proposed
Authority: human
Decision owner: human
Recorded: 2026-10-23
Affected: [AUTH-LOGIN](../../e2e/features/authentication/README.md), [AUTH-001–AUTH-021](../../e2e/features/login.feature), [ADR 0010](../adr/0010-authentication-oauth.md)
Supersedes: none
Superseded by: [DEC-0002](DEC-0002-social-sign-up.md) (account eligibility only); [DEC-0003](DEC-0003-organization-onboarding-paths.md) (organization paths only); [DEC-0004](DEC-0004-verified-email-account-linking.md) (account linking only)

## Context and constraints

The request is to research existing flows and plan a login route supporting GitHub and Discord through Better Auth. Repository inspection on 2026-10-23 found no current auth route or sign-in flow. ADR 0010 is already accepted and chooses Better Auth as the adapter behind provider-neutral auth ports. Its organization-mismatch rule applies to this work.

## Authority and user evidence

User request: “lets research the flows we have, and help plan the support of login route via best-auth (i think the successor to next auth?) for github and discord”. This record is a draft overall. Its earlier account-eligibility policy was later superseded; organization paths and account linking are now decided separately, while other login policies remain undecided.

User decision received 2026-10-23: “Only pre-provisioned or invited users (Recommended)”. This was superseded by the later user choice recorded in DEC-0002.

## Candidates considered

| ID | Candidate | Disposition | Evidence and assessments |
| --- | --- | --- | --- |
| DEC-0001-A | Build a `/login` flow with GitHub and Discord as provider choices, using the existing Better Auth adapter decision. | Requested direction; technical approach aligns | User request; ADR 0010; official Better Auth provider documentation. |
| DEC-0001-B | Keep login out of scope and only add adapter plumbing. | Not selected as the requested outcome | Would not provide the requested login route. |
| DEC-0001-C | Allow sign-in only for a pre-provisioned account or a valid invitation; do not allow social OAuth alone to create an eligible Wyatt account. | Superseded by DEC-0002 | User selected this, then explicitly changed the policy in a later reply. |

## Agent assessments

No independent agent assessments were run. This record is a research and planning draft.

## Product recommendation

Use a login page with provider choices only when configured; route OAuth through the existing provider-neutral boundary. Follow DEC-0002 for the superseding social sign-up policy. Do not equate OAuth authentication with authorization to join an organization or create a Wyatt workforce identity. Organization association remains a separate decision.

If invitations are retained for joining existing organizations, two approaches remain open:

| Approach | Benefits | Costs and risks |
| --- | --- | --- |
| Match the provider's verified email to the invitation | Familiar, low-friction where the provider supplies a trusted matching email | GitHub may require `user:email` and can still fail to return email; Discord can return no email. Email mismatch, alias, or account changes need a recovery path. |
| Redeem an invitation bound to the organization/account after provider authentication | Works without provider email and binds explicitly to one organization and account | Requires secure invitation creation/delivery, expiration, single-use handling, and recovery for forwarded or lost links. |

Recommendation: prefer explicit organization/account-bound invitation redemption for any invited path, and treat email as a contact or optional consistency check rather than the sole identity key. This is a recommendation only; the human has not selected redemption mechanics.

## Historical recommendation: linking a second provider

Better Auth currently enables implicit linking by default when a new provider reports a verified email that matches an existing user. DEC-0004 now records the selected behavior: keep that verified-match path and require authenticated explicit linking otherwise.

| Approach | Benefits | Costs and risks |
| --- | --- | --- |
| Automatically link matching verified emails | A person can access one Wyatt account from either provider with little friction. | Provider-email equality becomes an account-merge rule; behavior varies when emails are missing or changed, and automatic merges may surprise users. |
| Require the person to sign in first and explicitly link the second provider | The person demonstrates control of the existing Wyatt account before adding another identity. | Requires an authenticated account-linking flow; people can create duplicate Wyatt accounts if they sign in through the other provider first. Later accepted by DEC-0004 for cases without a matching verified email. |
| Keep provider identities as separate Wyatt accounts | Avoids implicit merges and is simplest to explain. | People may accumulate duplicate accounts and separate organization memberships. |

The earlier recommendation was to require explicit linking for every second provider. The human later chose automatic linking for a matching verified email and, on 2026-10-23, explicit authenticated linking for all other email cases; see DEC-0004.

## Chosen option and rationale

The prior invited/pre-provisioned-only rule is superseded by DEC-0002. Identity linking for a matching verified email is decided in DEC-0004; no choice is made here for post-login destination, provider availability by organization, or session policy, so the complete feature remains proposed.

## Consequences and reversal

The draft scenarios cover opening the route, starting OAuth, successful return, cancellation, callback failure, provider configuration, organization mismatch, invitation redemption, and identity merging. AUTH-010's earlier denial rule is superseded by AUTH-012, which records accepted social account creation. Implementing the remaining flow before resolving organization binding and the pre-organization session contract could assign a session to the wrong organization or create an invalid execution context. Provider configuration can be changed, but account linking and persisted identity migration may be costly to reverse.

## Proposed implementation sequence

This sequence follows accepted ADR 0010 and does not select the outstanding product rules:

1. Build the minimal real `organization` slice required for trusted host-to-organization routing, the authorized organization/host bootstrap write path, and the accepted create/join paths. Specify account linking per DEC-0004 and the post-login destination.
2. Reconcile the existing `@wyatt/auth` and `@wyatt/auth-providers` package contracts with ADR 0010 and the current kernel `Principal`; pin the Better Auth version and verify provider capabilities/callback requirements against that version.
3. Extend `@wyatt/auth-providers` with GitHub and Discord definitions, mapping their stable external identity keys and verified claims into the agreed neutral contract without treating provider names as permissions.
4. Implement session storage, callback handling, and the `SessionAuth` adapter in `@wyatt/auth-adapter-better-auth`; allow social account creation, configure account linking explicitly, and ensure provider email placeholders are never treated as contact addresses or organization membership. Add the Better Auth catch-all handler under `/api/auth/[...all]` in `apps/web` as a transport adapter.
5. Add server-side session-to-context resolution and organization-host matching. Validate sessions at protected pages/actions; any proxy check is only an early redirect.
6. Add `/login`, showing configured providers and handling success, cancellation, invalid callback, and recoverable provider failure. Keep provider secrets and tokens out of browser-rendered output and user-facing errors.
7. Add service-level auth contract coverage and focused browser scenarios for login rendering and redirects, consistent with ADR 0006. Later phases can define logout, revocation, and recovery behavior.

The current repository has minimal `@wyatt/auth` and `@wyatt/auth-providers` packages plus a development provider, but no Better Auth adapter, GitHub/Discord provider definitions, auth route/client, server session composition, or auth step definitions. The current kernel `Principal` contract differs from ADR 0010's proposed organization-bearing auth principal, so that boundary must be reconciled before adapter work. Also, `apps/web/src/lib/organization.ts` currently selects a static demo organization and explicitly leaves host/session organization lookup for later; organization routing must precede secure organization-bound sign-in.

## Reopening conditions

Revisit if product policy, organization onboarding, or Better Auth provider behavior changes materially, or if the accepted ADR 0010 boundary changes.

## Related research and follow-up

- Official [Better Auth GitHub provider guide](https://better-auth.com/docs/authentication/github) and [Discord provider guide](https://better-auth.com/docs/authentication/discord): social sign-in is configured per provider and started via the social sign-in client API. GitHub's `user:email` scope is requested by default; some users' private primary email may still not appear in `/user`. Discord phone-only accounts may return `email: null` even with the `email` scope. Both guides identified v1.7.12 as latest on 2026-10-23; verify release and provider behavior against the version selected for implementation.
- Official [Better Auth OAuth concept guide](https://better-auth.com/docs/concepts/oauth) and [user/account guide](https://better-auth.com/docs/concepts/users-accounts): `user.validateUserInfo` can reject an OAuth identity before a user is created, linked, or signed in. Account linking is enabled by default; matching verified provider email can implicitly link an identity. Better Auth documents `linkSocial()` for authenticated users and `allowDifferentEmails` for explicit links where provider email differs or is absent. Configure Wyatt's verified-email automatic link and explicit authenticated fallback, and do not put either provider in a configuration that bypasses verified-email checks.
- Official [Better Auth Next.js integration guide](https://better-auth.com/docs/integrations/next): Next.js App Router mounts Better Auth through `/api/auth/[...all]`; route/page checks must validate the session server-side. For Next.js 16 the guide uses `proxy.ts` for optimistic routing, while explicitly warning cookie-only checks do not validate a session.
- Better Auth's [Auth.js transition announcement](https://better-auth.com/blog/authjs-joins-better-auth) says the Better Auth team maintains Auth.js (formerly NextAuth.js), will continue security and urgent fixes, and recommends Better Auth for new projects. So “successor” is a reasonable shorthand for the recommended new-project direction, but Auth.js remains a maintained separate option rather than being replaced or renamed.
- Current Better Auth provider pages list both GitHub and Discord as supported providers. Discord's guide documents the null-email case for phone-only accounts. Verify provider behavior against the pinned Better Auth version before implementation.
- Technical version and callback details should be verified again against the pinned Better Auth version before implementation.
