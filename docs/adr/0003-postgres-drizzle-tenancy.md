# 0003 – Postgres + Drizzle, one schema per module, RLS tenancy

Status: Proposed · 2026-10-22

## Decision
- **PostgreSQL** is the only datastore to start with.
- **Drizzle ORM** for schema and queries. Each module defines its tables in its own **Postgres schema** (`workforce.workers`, `pay.pay_runs`, …) in `infrastructure/schema.ts`, with its own migrations folder. `@wyatt/db` runs all module migrations in order.
- **No cross-module foreign keys or joins.** Modules reference each other by id only. Cross-module reads go through the other module's public query or a read model.
- **Tenant isolation by row-level security.** Every tenant table has `tenant_id uuid not null` and a policy `tenant_id = current_setting('app.tenant_id')::uuid`. `withTenant(ctx, fn)` opens a transaction and runs `select set_config('app.tenant_id', $1, true)`. The app connects as a role without `BYPASSRLS`.
- **Effective-dated tables** use `valid_from`, `valid_to` (null = open) and `recorded_at`, with an exclusion constraint against overlapping periods where the record must be single-valued.
- Domain code never sees Drizzle types. Repositories map rows to domain objects.

## Consequences
- A missing `WHERE tenant_id` cannot leak data; a test per repository asserts that a second tenant sees nothing.
- Schemas per module make ownership obvious and keep the option to give each module its own DB role later.
- Reporting across modules goes through `analytics` read models, not ad-hoc joins.
