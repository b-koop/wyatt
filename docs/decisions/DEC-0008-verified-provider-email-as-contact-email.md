# DEC-0008: Accept a verified provider email as the contact email

Status: accepted
Authority: human
Decision owner: human
Recorded: 2026-10-24
Affected: [AUTH-017, AUTH-018, AUTH-020](../../e2e/features/login.feature), [AUTH-C11 and AUTH-C17](../../e2e/features/authentication/README.md), [DEC-0005](DEC-0005-verified-contact-email-for-organization-membership.md)
Supersedes: none
Superseded by: none

## Context and constraints

DEC-0005 requires a verified contact email before organization membership but left open whether a provider-verified GitHub or Discord address could satisfy that requirement. Some provider identities have no email or return an unverified email. Any library placeholder address is not a contact address.

## Authority and user evidence

The user answered: “Accept verified provider email” to whether a verified GitHub/Discord email can satisfy the contact-email requirement, collecting and verifying a separate address only when the provider has no verified email.

## Candidates considered

| ID | Candidate | Disposition | Evidence and assessments |
| --- | --- | --- | --- |
| DEC-0008-A | Accept a GitHub/Discord email marked verified as Wyatt's verified contact email; collect and verify a separate address only when no verified provider email is available. | Chosen | Direct human selection. |
| DEC-0008-B | Always collect and verify a separate Wyatt contact email regardless of provider verification. | Not chosen | Direct human selection favored the verified provider email when available. |

## Agent assessments

No independent assessments requested; this is a user-selected policy.

## Chosen option and rationale

Chosen: **DEC-0008-A**, by the human on 2026-10-24. A provider email marked verified by GitHub or Discord satisfies Wyatt's verified contact-email requirement. If neither provider supplies a verified email, Wyatt asks the person to provide and verify a contact email before organization membership.

## Consequences and reversal

Provider verification state must be retained distinctly from a missing, unverified, or `.invalid` placeholder address. Wyatt must never use a placeholder as a contact address. The accepted matching-verified-email account-linking rule in DEC-0004 remains separate: this decision does not permit automatic linking for an unverified or nonmatching provider email. For contractor invitations, the verified contact email must also match the email address to which the invitation was sent under [DEC-0009](DEC-0009-contractor-invitation-email-match.md).

## Reopening conditions

Reopen if provider verification signals change or a supported identity provider cannot provide a trustworthy verification signal.

## Related research and follow-up

- [Verified contact-email requirement](DEC-0005-verified-contact-email-for-organization-membership.md)
- [Contractor invitation email matching](DEC-0009-contractor-invitation-email-match.md)
- [Login scenarios](../../e2e/features/login.feature)
