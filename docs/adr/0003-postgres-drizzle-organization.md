# 0003 – PostgreSQL, Drizzle and organization isolation

Status: Accepted · 2026-10-23

## Decision
- PostgreSQL is the datastore; Drizzle defines schemas and queries. Modules own tables in their own schemas and migration journals; `@wyatt/db` provides shared transaction and migration tooling.
- `wyatt_owner` owns schema objects and runs migrations only. `wyatt_app` performs organization-scoped DML, owns no tables, and has neither superuser nor `BYPASSRLS` privileges. `wyatt_worker` may claim only platform job/outbox/delivery rows; organization work must re-enter through `wyatt_app` in `withOrganization`.
- Every organization table enables and forces RLS. Policies compare `organization_id` with `current_setting('app.organization_id', true)::uuid`; unset/invalid organization context grants no organization rows. Organization-scoped primary/unique keys and foreign keys put `organization_id` first and include it in references.
- Service owns each organization transaction/UoW. `withOrganization(ctx, callback)` sets `app.organization_id` transaction-locally. Domain code never sees Drizzle types.
- No cross-module foreign keys or joins; modules reference each other by id and use published queries/events.
- Temporal projections and append-only corrections are specified in ADR 0009; exclusion constraints requiring `btree_gist` use handwritten SQL migrations.

## Consequences
- RLS protects against missing organization filters, including when organization context is unset; tests must run as the non-owner `wyatt_app` role.
- Separate migration ownership prevents application DML credentials from owning/bypassing policies.
- Cross-module reporting uses analytics read models, not ad-hoc joins.
