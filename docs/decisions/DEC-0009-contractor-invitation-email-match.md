# DEC-0009: Match the verified contact email to the contractor invitation

Status: accepted
Authority: human
Decision owner: human
Recorded: 2026-10-24
Affected: [AUTH-020 and AUTH-021](../../e2e/features/login.feature), [ONBOARDING-003](../../e2e/features/onboarding/contractor.feature), [AUTH-C18](../../e2e/features/authentication/README.md)
Supersedes: none
Superseded by: none

## Context and constraints

The organization invites a contractor through an email address. Wyatt authentication may use GitHub or Discord, whose verified email may be absent or differ from the email that received the invitation. Organization membership must only be granted through the authorized invitation.

## Authority and user evidence

The user answered: “Require invite email match” to whether Wyatt should require a verified contact email matching the invitation or allow any signed-in provider identity to redeem the invitation.

## Candidates considered

| ID | Candidate | Disposition | Evidence and assessments |
| --- | --- | --- | --- |
| DEC-0009-A | Require the person's verified Wyatt contact email to match the invitation's destination email before redeeming it. | Chosen | Direct human selection. |
| DEC-0009-B | Allow any signed-in provider identity to redeem the invitation link regardless of the invitation email. | Not chosen | Direct human selection favored matching the invitation email. |

## Agent assessments

No independent assessments requested; this is a user-selected policy.

## Chosen option and rationale

Chosen: **DEC-0009-A**, by the human on 2026-10-24. A contractor may join the invited organization only when their verified Wyatt contact email matches the invitation's destination email. A verified provider email may satisfy the contact-email requirement under DEC-0008; when it does not match the invitation, Wyatt must not grant membership until the invited address is verified as the person's contact email.

## Consequences and reversal

The invitation address and verified Wyatt contact email must be compared before membership is created or organization-scoped access is granted. On mismatch, Wyatt leaves the invitation unredeemed, denies access to the invited organization's contractor onboarding, and explains that the verified contact email must match the invitation. The user can verify the invited address and retry. This rule does not bind a Wyatt account to one provider email; account linking continues to follow DEC-0004.

## Reopening conditions

Reopen if the product changes invitation authorization from an email-address match or needs to support invitations delivered to shared inboxes or alternate identities.

## Related research and follow-up

- [Verified provider email as contact email](DEC-0008-verified-provider-email-as-contact-email.md)
- [Contractor invitation scenario](../../e2e/features/onboarding/contractor.feature)
- [Login scenarios](../../e2e/features/login.feature)
