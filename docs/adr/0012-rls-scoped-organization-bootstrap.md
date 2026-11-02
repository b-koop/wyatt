# 0012 – RLS-scoped organization bootstrap and generated hosts

Status: Accepted · 2026-11-02

## Context

DEC-0010 accepts minimal workspace creation with a stable platform-generated host and immediate initial-administrator authority. Authentication is global and exists before an organization; business data remains behind forced RLS as required by ADRs 0003, 0008, and 0011. The existing service opens organization transactions only after it receives an organization ID. There is no need for a global host registry if Wyatt derives the host from a service-generated organization ID.

## Decision

- The `organization` platform module owns the workspace record and its immutable creator identity. The record is keyed by `organization_id` and includes the required name and primary operating jurisdiction.
- Add a narrow service bootstrap operation for workspace creation. It accepts the authenticated principal and workspace fields, generates the organization UUID inside the trusted service, builds the new `ExecutionContext`, and executes the module operation through the ordinary `withOrganization` transaction. The caller cannot choose the organization ID or host.
- The web server verifies the Better Auth session and verified contact email before constructing a principal with `organization.create`. The organization command checks that capability and validates the required fields; it does not trust client-supplied verification or permission claims.
- The creator identity is written in the same organization row as the workspace. The organization query denies workspace reads to non-creators and identifies the matching creator as initial administrator. Future membership and role grants remain owned by `access` and use the event boundary in ADR 0004.
- A workspace host is `workspace-<organization-uuid>.<WYATT_ORGANIZATION_BASE_DOMAIN>`. The server accepts only that generated label under the configured base domain, extracts the UUID, and loads the organization through a normal `withOrganization` query. No global host table, custom alias, or user-selected slug is introduced in this slice.
- Share Better Auth's session cookie only across the configured organization base domain so the verified session survives the redirect to the generated host. Configure trusted origins for that base host and its workspace subdomains. The configured base domain must be a trusted Wyatt-controlled domain; deployments need wildcard DNS and TLS for generated hosts.
- Organization tables enable and force RLS, use `organization_id` as the leading/primary key, and grant `wyatt_app` only the DML needed by implemented operations. Bootstrap inserts are scoped to the newly generated organization ID inside `withOrganization`; reads and updates use the same service-owned scope.
- Keep `wyatt_owner` migration-only. Do not use `BYPASSRLS`, table ownership, `row_security=off`, `SECURITY DEFINER`, a global host registry, or direct owner credentials at runtime.

## Consequences

- Organization and creator authority are committed in one transaction; a failed create leaves neither workspace nor initial-administrator relationship.
- The organization's generated host is deterministic and stable without a separately privileged registry lookup. A syntactically valid but unknown UUID resolves to no organization row.
- The app's host adapter must reject hosts outside the configured base domain and sessions that do not match the organization's access policy.
- Local browser tests use generated subdomains of `localtest.me`, which resolves to loopback and supports the shared base-domain cookie. Set `BETTER_AUTH_URL` to `http://auth.localtest.me:<port>` and `WYATT_ORGANIZATION_BASE_DOMAIN=localtest.me`; deployments must configure the matching wildcard DNS, TLS certificate, base domain, Better Auth cookie domain, and trusted origins.
- Custom domains, invitations, join approval, mutable administrator grants, and type-specific workspace setup are not part of AUTH-014.

## Verification obligations

- PostgreSQL integration tests must run as `wyatt_app`, assert it is neither superuser nor `BYPASSRLS`, and prove organization rows fail closed without scope and remain isolated across organizations.
- The focused AUTH-014 browser scenario must verify the two required fields, omission of type/legal/tax fields, generated host persistence across reload, initial-administrator visibility, and authenticated workspace context on that host.
