# DEC-0003: Offer organization creation or joining after social sign-up

Status: accepted for user-facing paths; operational details open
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
2. Join an existing organization. Membership requires a valid invitation or administrator approval.

The choice does not define organization fields, name/slug uniqueness, how a person finds an existing organization, how a join request reaches an administrator, or whether approval is immediate or asynchronous.

## Consequences and reversal

The login journey now includes organization onboarding. A newly created social identity must not receive an organization-scoped `ExecutionContext` until the chosen path has established its membership. An unassociated account may use only signup/organization-onboarding behavior until then.

Organization creation and initial-administrator assignment may involve separate organization and access domains. Implement their relationship through the established service/domain-event boundaries in ADRs 0001 and 0004, with a defined outcome if initial admin provisioning fails. The accepted architecture resolves the organization from the host and rejects a session whose organization does not match that host. Replace the current static demo organization lookup and provide hostname-to-organization registration before matching the eventual session to the selected organization.

**Architecture gap for the accepted create path:** the [module catalogue](../../README.md#module-catalogue) assigns organizations and settings to the `organization` platform module, but that module is not implemented and the architecture forbids empty placeholders. [ADR 0003](../adr/0003-postgres-drizzle-organization.md) limits `wyatt_app` to organization-scoped DML and grants it neither table ownership nor `BYPASSRLS`; the current ADRs do not define the application-authorized write path for a platform-level organization/host registry before an organization exists. Pull a real minimal organization capability forward and define its narrowly authorized bootstrap operation, plus whether initial-admin provisioning is atomic with organization creation or recoverable through a durable state/event. Do not bypass RLS or grant broad platform privileges as a shortcut.

## Reopening conditions

Reopen if the user changes either path, the initial administrator policy, or the invitation/approval gate. Resolve operational details before implementation or before enabling organization data access.

## Related research and follow-up

- [Wyatt architecture](../architecture.md) requires every execution context to carry `organizationId`, forbids direct cross-module writes, and assigns organization resolution to the web host adapter.
- [ADR 0001](../adr/0001-modular-monolith-pnpm-workspaces.md) and [ADR 0004](../adr/0004-module-communication.md) define module boundaries and event-mediated cross-module writes.
- [DEC-0002](DEC-0002-social-sign-up.md) records the accepted creation of an authentication account through social sign-up; this decision adds the selected paths to establish organization membership.
- Next: define join discovery and administrator approval mechanics, and determine how a newly created organization receives its host/subdomain under the accepted host-based organization resolution rule.
