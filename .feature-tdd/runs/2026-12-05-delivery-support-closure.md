# Close a resolved customer request

The acceptance test failed before implementation because `commerce.configureDeliverySupportRetention` was unregistered. The assigned support owner can now publish a resolution, then close that resolved request. The customer can read the resolution before closure and see the original message, resolution, and closed status afterward. Closing appends a record and snapshots the organization's configured minimum retention deadline. The applicable retention schedule is supplied by an authorized user. Disposal and legal holds remain governed separately under ADR 0009.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Close a resolved customer request|Escalate an unresolved support request|Submit a support request about a delivery' --repeat-each=2 --retries=0
pnpm --filter @wyatt/commerce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/service test
node scripts/check-boundaries.mjs
node scripts/run-service-e2e.mjs
```

The three focused scenarios passed twice each with retries disabled. Two consecutive service regression runs each passed all 293 runnable scenarios. The suite still includes 42 placeholder-backed scenarios and 13 drafts with missing steps. Commerce and service type checks, both service unit tests, the migration command, and the dependency boundary check passed.

## Scoped Vette review

Approved in self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. Scope covered owner authorization, the resolution-to-closure transition, retention evidence, and concurrent escalation.

- Closure needs the assigned owner, closure capability, and a recorded resolution. Resolution and closure have separate append-only, tenant-scoped records. The customer read checks the submitting principal and returns the original request content.
- The test checks that a request and its resolution remain readable through the configured date. A later policy version leaves the closure-time deadline intact. Concurrent close attempts and later retries retain the first closure time.
- Resolution and escalation serialize on the request. An overdue response commitment cannot create an escalation after resolution. The assigned reviewer cannot read an escalation that was never created.

## Hosted verification

Two hosted runs of PR #5 head `e48d82eff093e6d8518864be3fb60e8b3be52d8f` passed build and unit checks, all 19 browser scenarios, and all 293 runnable service scenarios.

- [Pull request run and artifacts](https://github.com/nivoset/wyatt/actions/runs/47535650737)
- [Push run and artifacts](https://github.com/nivoset/wyatt/actions/runs/47535645446)
