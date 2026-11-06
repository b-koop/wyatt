# DEC-0003: Offer organization creation or joining after social sign-up

Status: accepted for both user-facing paths; minimal create contract accepted in DEC-0010; invitation-required joins accepted, operational mechanics open
Authority: human
Decision owner: human
Recorded: 2026-10-23
Affected: [AUTH-013–AUTH-015](../../e2e/features/login.feature), [authentication map](../../e2e/features/authentication/README.md), [ADR 0010](../adr/0010-authentication-oauth.md)
Supersedes: organization-path alternatives in [DEC-0002](DEC-0002-social-sign-up.md)
Superseded by: none

## Context and constraints

The user has accepted social sign-up through GitHub or Discord (DEC-0002). ADR 0010 models the auth `Principal` with an organization, while the current kernel `Principal` contains no organization field and `ExecutionContext` separately requires an organization. The web app selects a static demo organization and has no organization creation, membership, or hostname lookup flow. The next step after account creation must therefore establish an organization before the user can access organization-scoped features, while reconciling the Principal contract.

## Authority and user evidence

The user selected “Offer both create and join paths (Recommended)” for what happens after sign-up. The options as presented were: create an organization with the signer as its first administrator, or join an existing organization with a valid invitation or administrator approval. That selection accepts both outcomes at the policy level.

## Candidates considered

| ID | Candidate | Disposition | Evidence and assessment |
| --- | --- | --- | --- |
| DEC-0003-A | Offer only organization creation; creator becomes initial administrator. | Not selected as the only path | Would block people whose employer already has a Wyatt organization. |
| DEC-0003-B | Offer only joining an existing organization through invitation or approval. | Not selected as the only path | Would block the requested self-service creation path. |
| DEC-0003-C | Offer both organization creation and joining an existing organization; require an invitation or administrator approval for the join path. | Chosen | Direct human selection of the combined option. |

## Agent assessments

No independent agent assessments were run. Repository evidence shows the organization lookup and membership flow do not exist yet.

## Chosen option and rationale

After social account creation, offer both paths:

1. Create a Wyatt organization. The creator becomes its initial administrator.
2. Join an existing organization. Membership requires a valid invitation; administrator approval alone does not authorize membership.

The creation fields and host policy are resolved by DEC-0010. Invitation discovery, issuance, and redemption mechanics remain open; administrator approval is not an accepted join path. ORG-001's organization-type-specific setup remains draft and is not a prerequisite for the minimal create path.

## Consequences and reversal

The login journey now includes organization onboarding. A newly created social identity must not receive an organization-scoped `ExecutionContext` until the chosen path has established its membership. An unassociated account may use only signup/organization-onboarding behavior until then.

The creator-as-initial-administrator outcome is accepted and atomic under DEC-0010. ADR 0012 specifies the service-owned, RLS-scoped bootstrap and derives initial-administrator authority from the organization's creator fact; the organization module does not write an access-module grant. Organization IDs determine stable generated hosts, so no global host registry is needed. Host-based session resolution must still match the requested organization's UUID.

**Architecture gap for the accepted create path:** resolved by DEC-0010 and ADR 0012. Implement a real organization capability and a service-owned bootstrap that generates the new organization ID and creates the workspace within `withOrganization` under the existing `wyatt_app` role. The generated host derives from that ID and the configured base domain. Keep organization data behind forced RLS; do not add a global host table, owner-role runtime access, broad platform privileges, or `BYPASSRLS`.

## Reopening conditions

Reopen if the user changes either path, the initial administrator policy, or the invitation requirement. Resolve operational details before implementation or before enabling organization data access.

## Related research and follow-up

- [Wyatt architecture](../architecture.md) requires every execution context to carry `organizationId`, forbids direct cross-module writes, and assigns organization resolution to the web host adapter.
- [ADR 0001](../adr/0001-modular-monolith-pnpm-workspaces.md) and [ADR 0004](../adr/0004-module-communication.md) define module boundaries and event-mediated cross-module writes.
- [DEC-0002](DEC-0002-social-sign-up.md) records the accepted creation of an authentication account through social sign-up; this decision adds the selected paths to establish organization membership.
- Next: define invitation discovery and membership-boundary details. The create-path host and authority boundary is specified in ADR 0012.

## Addendum (2026-11-02)

The human clarified that joining an existing organization requires a valid invitation; administrator approval alone does not authorize membership. This narrows DEC-0003-C's join authorization without changing the accepted create-or-join paths. Verified contact email remains required under DEC-0005.
