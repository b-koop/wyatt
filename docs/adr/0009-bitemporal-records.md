# 0009 – Append-only changes and bitemporal records

Status: Accepted · 2026-10-23

## Context
A single valid-time interval and `recorded_at` cannot preserve pending/cancelled requests, corrections, or what was known at an earlier system time. History must distinguish when a fact applies from when Wyatt recorded it.

## Decision
- Changes and corrections are append-only requests/evidence. They do not mutate or erase prior request records. Only approved changes project into materialized subject records; pending/rejected changes do not.
- Materialized records carry valid time as a `date` range and system time as a `tstzrange`. A correction/supersession closes the prior system-time interval and inserts a successor row; superseded rows are retained, not updated or deleted as history.
- Overlap exclusion applies only among rows current in system time; enforce using handwritten SQL migrations and `btree_gist` (not an assumed ORM-generated constraint).
- Worker-maintained versions advance when projections change and drive ETags.
- Business-time decisions use `ctx.now`, supplied by the execution context, rather than reading the machine clock in domain code.
- Purging historical rows is governed by the retention policy of the specific record type; legal holds and applicable retention requirements take precedence.

## Consequences
- Queries can reconstruct both the currently valid view and what was recorded at an earlier system time.
- Corrections remain auditable while current projections stay unambiguous through valid-time exclusion.
