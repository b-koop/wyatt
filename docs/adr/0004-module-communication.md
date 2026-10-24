# 0004 – Modules communicate through contracts and events

Status: Accepted · 2026-10-23

## Decision
- Cross-module reads are declared as ports and wired by the service to another module's public query. Only its independent, dependency-free contract package is imported.
- Cross-module writes use versioned domain events in the transactional outbox, committed with the originating change. Handlers are idempotent; inbox deduplication records delivery status.
- The approval gate is the sole synchronous cross-module write, as defined by ADR 0007. The subject module owns its state machine; workflow owns requests and decisions.
- The service owns the transaction/UoW and binds module ports to it; module handlers do not open or own the cross-module transaction.
- Worker-host and job-runner product choice is deferred. The worker dispatches through the `JobRunner` port, with platform claiming and retry semantics in ADR 0008; no host such as pg-boss is selected here.

## Consequences
- Module coupling is explicit in service wiring; no module can directly mutate another module's state.
- Eventual consistency applies to ordinary events; approval requests are the explicitly defined synchronous exception.
