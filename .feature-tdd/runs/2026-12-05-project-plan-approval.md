# Approve a project plan with a defined scope

The project lead submits the proposed outcome, deliverables, owner, milestones, resources, cost, and assumptions. Workflow routes the request using the workspace's approval policy. Wyatt shows the proposal as pending until the worker applies the final Workflow decision.

## ATDD evidence

The initial acceptance run failed because the projects module was unregistered. The focused acceptance scenario then passed twice with retries disabled using the working service E2E accounts. It covers the full review payload, workspace isolation, the submission and decision permission boundaries, concurrent identical submissions, a conflicting submission, and the transition to approved after a real outbox delivery.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Approve a project plan with a defined scope' --repeat-each=2 --retries=0
node scripts/run-service-e2e.mjs
node scripts/run-service-e2e.mjs
```

Two consecutive service regression runs passed all 296 runnable cases with retries disabled. Of 348 generated service cases, 39 still use placeholder steps and 13 drafts have missing steps. Projects, Workflow, service, and worker type checks, the Workflow and service unit tests, and the dependency boundary check passed. The next scope-change scenario produced the expected placeholder failure.

## Scoped Vette review

Approved in self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. Scope covered permissions, workspace isolation, approval integrity, retries, and worker delivery.

- The project submission and Workflow request share a transaction. A generic Workflow request cannot reserve a project plan approval, and Workflow rejects self-approval.
- Projects stores the proposal and final decision as separate, workspace-scoped records. A submission retry must match the original proposal and submitting principal. An opposing decision cannot overwrite a recorded decision.
- The worker applies the final decision through the existing Workflow outbox handler. The acceptance scenario reads a pending plan before delivery and the approved plan with the recorded reason after delivery.
