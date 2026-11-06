# 0011 – Dedicated authentication persistence boundary

Status: Accepted

## Context

Wyatt identity accounts and sessions exist before a person joins an organization. They also connect external provider identities to one Wyatt account. Treating those records as organization rows would require an organization context that does not exist during sign-up and sign-in. Allowing the ordinary application role to query them would weaken tenant isolation.

The Better Auth adapter therefore needs persistent global authentication state without granting it access to business data or weakening `wyatt_app` row-level security.

## Decision

- Store Better Auth users, sessions, provider accounts, and verification records in the `auth` PostgreSQL schema. These are platform identity records, not organization data; they do not carry an `organization_id` and are not protected by tenant RLS.
- Provision a dedicated `wyatt_auth` runtime role. It is `LOGIN`, `NOSUPERUSER`, and `NOBYPASSRLS`; it receives only `USAGE` on `auth` and `SELECT`/`INSERT`/`UPDATE`/`DELETE` on the auth tables. It owns no schema or table and has no privileges on `platform` or business schemas.
- `wyatt_owner` remains migration-only and owns auth schema objects. `wyatt_app` and `wyatt_worker` receive no privileges on `auth`.
- Only `@wyatt/auth-adapter-better-auth` may use `DATABASE_AUTH_URL`. The adapter owns Better Auth persistence and OAuth account linking; domain packages and ordinary web data access must not query the auth schema directly.
- All organization and business data remains accessed through `withOrganization(ctx, ...)` as `wyatt_app`; this decision is an explicit, limited exception for platform identity persistence only.
- Local Docker provisions a separate `wyatt_auth` credential. Production credentials must be supplied through the deployment secret manager and must never reuse the owner or business-app credentials.
- Auth schema migrations run as `wyatt_owner`. Integration tests must prove that `wyatt_auth` can use auth tables but cannot access business/platform tables, and that `wyatt_app` cannot access auth tables. Both roles must remain non-superuser and without `BYPASSRLS`.

## Consequences

- Sign-up and provider linking can persist before organization membership exists without inventing a tenant or bypassing RLS.
- A compromise of `wyatt_auth` is limited to identity records; it does not grant access to business records.
- The auth schema contains global personal data and requires its own backup, retention, and access controls. Provider access/refresh tokens are not used by the application outside the auth boundary.
- Adding a new global platform store requires an explicit ADR; it must not be implemented by granting broad access to `wyatt_app` or `wyatt_worker`.
