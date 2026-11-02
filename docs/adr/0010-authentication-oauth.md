# 0010 – Authentication: OAuth 2.0 / OIDC behind isolated adapters

Status: Accepted · 2026-10-22

## Context
Wyatt has two kinds of callers:
- **People** using the web UI: employees, managers, people ops, approvers. Enterprise organizations will want to sign in with their own identity provider (Entra ID, Okta, Google Workspace) over OIDC or SAML.
- **Systems** using `/api/v1`: payroll and benefits providers, identity sync, supplier portals. They authenticate with OAuth 2.0 client credentials (see the spec's `oauth2` scheme). Wyatt must *issue* these tokens, with its own scopes.

We want OAuth now, wired once, and every vendor library and identity provider isolated so they can be added or replaced without touching the rest of the system.

## Decision

### 1. Standards, not vendors
People sign in with **OIDC / OAuth 2.0**, and SAML through the same SSO layer when an organization needs it. Systems use **OAuth 2.0 client credentials** issued by Wyatt.

### 2. Three layers, each isolated

| Layer | Package | Knows about | Depends on |
|---|---|---|---|
| **Port** | `@wyatt/auth` | `Principal`, `SessionAuth`, `ClientAuth`, `ProviderDefinition`, `principalToContext()` | `@wyatt/kernel` only; no vendor libraries |
| **Provider registry/definitions** | `@wyatt/auth-providers` under `packages/platform/` | Protocol definitions, claim mapping and organization binding, including dev identities | `@wyatt/auth` only |
| **Adapter** | `@wyatt/auth-adapter-better-auth` under `packages/platform/` | Better Auth implementation of the ports | Better Auth library + `@wyatt/auth` + `@wyatt/db` migration tooling |

- **Two ports, not one.** `SessionAuth` (people → web session) and `ClientAuth` (API clients → access tokens) are separate interfaces.
- **Provider quirks stay in provider definitions.** Provider-specific claim mapping belongs in definitions, not adapters.
- Organization-registered providers use generic OIDC/SAML definitions.
- Composition is in `apps/web/src/server/auth.ts`; no other application code imports an adapter.
- Only the dedicated Better Auth adapter may import Better Auth; that adapter is planned for Phase 1.

### 3. The port
```ts
type Principal = {
  kind: 'user' | 'client'; id: string; organizationId: string;
  scopes: string[];            // OAuth scopes (clients) or role-derived permissions (users)
  authTime: Date; amr: string[]; // how they authenticated (pwd, mfa, sso, private_key_jwt…)
  providerId: string;          // which ProviderDefinition – for audit only, never for authorization
};
interface SessionAuth { getPrincipal(req: Request): Promise<Principal | null>; handler: (req: Request) => Promise<Response>; }
interface ClientAuth  { verifyAccessToken(token: string): Promise<Principal | null>; handler: (req: Request) => Promise<Response>; }
```
`principalToContext(principal)` is the only bridge into `@wyatt/service`. Modules never see tokens, sessions or provider names.

### 4. Which library for the first adapter
**Auth.js (NextAuth)** is still usable, but:
- Since September 2025 it is maintained by the Better Auth team, who promise security patches and urgent fixes and recommend Better Auth for new projects.
- v5, the Next.js App Router version, is still labelled beta, with no announced stable date.
- It signs people *in* with providers but is not an OAuth authorization server, so it can't issue client-credentials tokens to API clients.
- It has no built-in per-organization, database-registered SSO.

**Better Auth** covers both ports: OAuth/OIDC sign-in, an SSO plugin for per-organization OIDC/SAML registered at runtime, and an OAuth 2.1 provider plugin with `client_credentials`, scopes, JWT access tokens and `private_key_jwt`.

**Decision: Better Auth implements both ports** (`@wyatt/auth-adapter-better-auth`), chosen 2026-10-22. Because of the isolation above, another adapter (Auth.js, WorkOS, …) can be added later without other changes. Pin versions and check the OAuth provider plugin's release notes when building.

### 5. Other rules
- **Organization binding:** a person's organization comes from the provider definition or verified email domain, never from a request parameter. Sessions whose organization ≠ the host's organization are rejected (review F1).
- **API tokens** are short-lived JWTs (≈10 min) verified locally against Wyatt's JWKS. Write operations also check that the client isn't disabled, because JWTs can't be revoked individually.
- **Evidence:** the actor recorded as evidence is always the authenticated principal. v1 has no `onBehalfOf` or `decidedBy` (review A4).
- **Development/test provider:** the local OAuth provider uses scenario-isolated test identities and real Better Auth callbacks. It is disabled in production: its routes return 404 and adapter creation rejects the development-provider flag. It does not validate live GitHub or Discord credentials.

## Package placement

All shared auth ports and provider definitions live under `packages/platform/`.
The Better Auth adapter also lives under `packages/platform/` and is the only
package importing Better Auth; it is a Phase 1 implementation, not a Phase 0
vendor dependency.

```
packages/platform/auth/                    @wyatt/auth – ports and Principal
packages/platform/auth-providers/           @wyatt/auth-providers – registry and definitions
packages/platform/auth-adapter-better-auth/ @wyatt/auth-adapter-better-auth – isolated adapter
apps/web/src/server/auth.ts                 server-only composition
```

The local OAuth test provider supports scenario-isolated identities and real
Better Auth callbacks. Its endpoints return 404 in production; adapter creation
rejects the development-provider flag in production. It does not validate live
GitHub or Discord credentials. Provider ports remain framework- and vendor-neutral.

## Consequences
- Each provider integration is a small definition with independently testable claim mapping.
- Replacing a library means writing one adapter; replacing a provider is configuration.
- The extra package boundary is a deliberate isolation cost.
- SCIM provisioning and MFA policy for admin roles get separate decisions when needed.
