# Changelog

## Unreleased

### Testing

- UI-only authentication E2E runs mock Better Auth endpoints and suppress Better Auth logs; full authentication flows remain documented but are deferred from browser E2E.

### Workflow

- Organizations can configure reusable approver groups and nested `allOf`/`oneOf` approval policies. Requests snapshot group membership, finalize when the rule is decided, and publish reasoned decisions through the outbox for subject-owned transitions.

### Workforce

- Employees can see a list of persisted decision reasons with their profile-correction status; pending requests expose `reasons: []`, direct decisions retain one reason, and failed `oneOf` decisions include every rejection reason.
