# 0007 – Approval gate and cross-module decisions

Status: Accepted · 2026-10-23

## Context
Subject modules own business state and transitions, while approval routing and decision records are shared workflow concerns. An approval-required change must not be reported as committed merely because a request was accepted.

## Decision
- The subject module owns its change request and state machine. `workflow` owns approval requests, routing, assignees and decisions; it does not own the subject's business state.
- `ApprovalGate` is the sole synchronous cross-module write. It creates/submits the workflow request and the subject-owned pending state within the same organization transaction/UoW, owned by the service.
- Decisions are emitted as `workflow.RequestDecided` through the transactional outbox. The subject module consumes that event and performs its own transition; workflow never writes subject tables.
- Capabilities are `requests.submit` and `requests.decide`. A requester/submitter MUST NOT decide their own request, regardless of any role or routing assignment.
- Phase 1 includes the minimal workflow request/decision capability needed for workforce changes requiring approval; no general workflow engine is implied.

## Consequences
- The service must bind the gate, workflow ports and subject handler to one organization UoW for submission; decision effects follow the event path.
- Pending, approved and rejected are distinct outcomes, and the subject module remains authoritative for its state.
