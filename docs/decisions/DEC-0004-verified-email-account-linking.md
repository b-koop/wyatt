# DEC-0004: Automatically link verified email matches; require explicit linking otherwise

Status: accepted; linking policy decided for both verified-match and all other email cases
Authority: human
Decision owner: human
Recorded: 2026-10-23
Affected: [AUTH-009 and AUTH-016](../../e2e/features/login.feature), [AUTH-C2 and AUTH-C7](../../e2e/features/authentication/README.md), [DEC-0001](DEC-0001-login-route-github-discord.md)
Supersedes: account-linking recommendation in [DEC-0001](DEC-0001-login-route-github-discord.md)
Superseded by: none

## Context and constraints

Wyatt supports planned sign-up and sign-in through GitHub and Discord. A person may use a second provider identity after creating a Wyatt account. Better Auth currently supports implicit linking when the provider returns a matching verified email, but neither provider always supplies an email: GitHub requires `user:email` to read private addresses and may still return none; Discord can return no email for phone-only accounts.

## Authority and user evidence

Asked whether a later login through the other provider should automatically merge with an existing account when the provider confirms the same email, or require the person to sign in and explicitly link it. The user answered: “Automatically link matching verified emails”. When asked what to do if provider email is missing or unverified, the user chose: “Require explicit linking”.

## Candidates considered

| ID | Candidate | Disposition | Evidence and assessment |
| --- | --- | --- | --- |
| DEC-0004-A | Automatically link a provider identity to an existing Wyatt account only when the provider returns the same verified email. | Chosen for verified matches | Direct user selection. Better Auth supports verified-email matching; its OAuth validation hook can enforce additional policy. |
| DEC-0004-B | Require an authenticated Wyatt session to explicitly link a second provider when there is no matching verified email. | Chosen for missing, unverified, or different email | Direct user selection. Better Auth's `linkSocial()` is available to an already authenticated user and can allow a different or missing provider email. |
| DEC-0004-C | Treat any equal provider email string as sufficient to link identities. | Not selected | User's phrasing requires provider confirmation of the same email; equality without verification is insufficient. |

## Chosen option and rationale

When a provider returns the same email as an existing Wyatt account and marks that provider email as verified, Wyatt automatically links the new provider identity to that existing account. In all other cases, linking a second identity requires the person to be signed in to the existing Wyatt account and to complete an explicit linking flow. A provider login by itself must not merge an identity based on an absent, unverified, or different email.

The stable identity key remains the provider ID plus provider account ID. Email is the condition for this one linking decision; it is not the identity key, organization selector, or proof of organization membership. Better Auth configuration must be explicit and tested against the pinned version so only the accepted verified-email case links automatically.

## Consequences and reversal

AUTH-016 records the accepted matching-verified-email case. AUTH-009 records explicit linking when that condition is not met. Better Auth configuration must preserve the distinction: allow the verified match, and offer its authenticated account-linking flow for all other cases. GitHub's private-email scope and Discord's optional email mean the explicit flow will be needed for some users.

The user selected “Require explicit linking” for providers with no email or an unverified email. This resolves the linking policy; it does not decide whether signup requires a deliverable contact email. Better Auth's `.invalid` placeholder is storage-only and cannot be used for contact or invitation delivery.

Revisit if the human changes the linking rule or if the selected Better Auth version changes its verified-email linking semantics.

## Related research and adapter notes

- Better Auth [user and accounts documentation](https://better-auth.com/docs/concepts/users-accounts) (version label 1.7.12, checked 2026-10-23) documents that implicit linking is enabled by default for matching verified emails; `disableImplicitLinking` disables it entirely, while an already signed-in user can still use `linkSocial()`. It documents `allowDifferentEmails` for explicit linking to another email or to a provider without an email. Wyatt should configure these policies intentionally, allow GitHub and Discord verified-email matching, not list either as a trusted provider that bypasses verification, and allow cross-email/provider-without-email linking only via authenticated `linkSocial()`.
- Better Auth [OAuth concepts](https://better-auth.com/docs/concepts/oauth) documents GitHub and Discord as providers with reliable verification signals when those signals are present. Its provider-without-email handling documents stable provider account IDs and `.invalid` placeholder emails; the placeholders are not contact addresses.
- Better Auth [GitHub provider guide](https://better-auth.com/docs/authentication/github) documents that private addresses may not appear in `/user`, even with the required email permission; Better Auth's OAuth guide says `user:email` is requested by default and the primary verified email is available through `/user/emails`.
- Better Auth [Discord provider guide](https://better-auth.com/docs/authentication/discord) documents that phone-only accounts may return no email.
