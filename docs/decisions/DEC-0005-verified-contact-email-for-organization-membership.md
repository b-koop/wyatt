# DEC-0005: Require a verified contact email before organization membership

Status: accepted
Authority: human
Decision owner: human
Recorded: 2026-10-23
Affected: [AUTH-014, AUTH-015, AUTH-017, and AUTH-018](../../e2e/features/login.feature), [AUTH-C11](../../e2e/features/authentication/README.md), [DEC-0003](DEC-0003-organization-onboarding-paths.md)
Supersedes: none
Superseded by: none

## Context

Wyatt permits a person to create an authentication account with GitHub or Discord before they belong to an organization. Creating an organization also creates its organization and makes that person its initial administrator. A provider identity may not supply a usable email address, and an authentication-store placeholder must not be treated as a contact address.

## Decision

Before a person can create or join an organization, Wyatt must have a verified contact email address for that person. If they do not, Wyatt asks them to provide and verify one. Organization membership and organization-scoped access wait until verification succeeds. The social sign-up account itself may be created before email verification.

The requirement applies before any organization membership. DEC-0003 currently requires a valid invitation for joins; administrator approval alone is not an accepted authorization path.

## Consequences and resolved detail

- A signed-up account without a verified contact email remains unbound and cannot create or join an organization.
- The product must distinguish a deliverable contact address from any placeholder used to satisfy an authentication-library schema.
- At the time this decision was recorded, whether a verified email returned by GitHub or Discord could satisfy the contact-email requirement remained open. The human resolved that question in [DEC-0008](DEC-0008-verified-provider-email-as-contact-email.md) on 2026-10-24.
- The interaction between email collection and linking another provider remains governed by DEC-0004: automatic linking requires a matching verified email; otherwise linking requires an authenticated explicit action.

## Addendum (2026-10-24)

The human decided that a GitHub or Discord email marked verified satisfies the verified contact-email requirement. Wyatt asks the person to provide and verify a contact email only when no verified provider email is available. See [DEC-0008](DEC-0008-verified-provider-email-as-contact-email.md). For contractor invitations, the verified contact email must also match the invitation destination; see [DEC-0009](DEC-0009-contractor-invitation-email-match.md).
