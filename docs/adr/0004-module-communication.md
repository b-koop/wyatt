# 0004 – Modules talk through contracts and events

Status: Proposed · 2026-10-22

## Decision
- **Reads across modules:** a module declares the read it needs as a port in `application/ports.ts`. The service wires that port to the other module's public query. Only types from the other module's `/contracts` entry are imported.
- **Writes across modules:** never a direct call. The originating module publishes a **domain event** (e.g. `workforce.WorkerEngaged`) into a **transactional outbox** in the same transaction as its state change. A dispatcher delivers events to subscribed handlers in other modules.
- Events are versioned contracts (`type`, `version`, `tenantId`, `occurredAt`, `payload`) defined in the publisher's `contracts.ts`.
- Handlers are idempotent (deduplicated by event id) and record their own status, so a failed downstream handoff is visible. The specs require surfacing these failures rather than assuming completion.
- The dispatcher starts in-process (poll the outbox after commit plus on an interval). Moving to `pg-boss` or a queue is an adapter change.

## Consequences
- No module can corrupt another's state, and the coupling is listed in one place (the service wiring).
- Eventual consistency between modules. Screens that span modules must show pending handoffs honestly.
