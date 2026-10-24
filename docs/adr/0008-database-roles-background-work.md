# 0008 – Database roles and background work

Status: Accepted · 2026-10-23

## Context
RLS is ineffective if runtime connections own tables or bypass policies. Background delivery must claim shared platform work without granting a cross-organization bypass for organization data. Worker hosting remains an operational choice.

## Decision
- `wyatt_owner` owns database objects and runs migrations only. Application/runtime paths never migrate as this role.
- `wyatt_app` performs organization-scoped DML, owns no tables, and has no superuser or `BYPASSRLS` privilege. Organization policies are enabled and forced and compare `organization_id` against transaction-local `app.organization_id`; an unset or invalid setting fails closed.
- `wyatt_worker` may claim/update only platform job, outbox and delivery rows. It claims with `FOR UPDATE SKIP LOCKED`; organization-scoped inbox deduplication and business effects run after re-entry through service/`withOrganization` as `wyatt_app`. It has no bypass for organization data.
- Organization-scoped primary/unique keys and foreign keys include `organization_id` first. Inbox deduplication prevents repeated committed effects.
- Delivery attempts and dead-letter state are persisted. A failed delivery is retried at most 10 times with exponential delays starting at 1 second and capped at 15 minutes; after the tenth failure it is dead-lettered, not retried again.
- Handler success/failure and attempts are recorded idempotently. Hosting and job-runner product selection is deferred; expose scheduling/dispatch through the `JobRunner` port rather than choosing pg-boss, serverless, or another host.

## Consequences
- Database tests must connect as `wyatt_app` and fail if run as superuser/table owner; catalog checks verify forced RLS, policy, organization key ordering and distinct ownership.
- The worker's cross-organization scope is limited to platform queue metadata/claims; domain effects always run within explicit organization context.
