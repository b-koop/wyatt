# Review customer feedback before changing an offering

The focused acceptance test first failed because `commerce.collectOfferingReviewEvidence` was unregistered. For this service workflow, the publishing principal owns the offering. The owner can record customer feedback and delivery outcomes, review that evidence, and record a decision to retain, change, or retire the offering. Authorized reviewers can read the supporting evidence and decision. The decision is recorded separately from publication or retirement.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review customer feedback before changing an offering|Submit a support request about a delivery|Close a resolved customer request' --repeat-each=2 --retries=0
pnpm --filter @wyatt/commerce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/service test
node scripts/check-boundaries.mjs
node scripts/run-service-e2e.mjs
```

The three focused scenarios passed twice each with retries disabled. Two consecutive service regression runs each passed all 294 runnable scenarios. The suite still includes 41 placeholder-backed scenarios and 13 drafts with missing steps. Commerce and service type checks, both service unit tests, migration, and dependency boundary checks passed.

## Scoped Vette review

Approved in self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. Scope covered owner and reviewer permissions, evidence integrity, decision timing, and retries.

- Evidence and decisions have separate append-only records linked by organization and review reference. The write requires both capability and ownership. The review verifies unauthorized and cross-workspace requests are denied.
- All three outcomes persist. An earlier read still shows the original evidence with no later decision. An authorized reviewer sees the exact feedback and delivery outcomes with the recorded decision.
- Identical evidence retries and concurrent identical decision requests are idempotent. A conflicting retry cannot replace the original evidence or outcome.

## Hosted verification

Both hosted runs of PR #5 head `e0fdba63374faac23b5cbb185e394d265e8e9e55` passed build and unit checks, the 19 implemented browser tests, and all 294 runnable service scenarios. Both newly merged contractor reminder scenarios failed with their explicit `Needs implementation` placeholders.

- [Pull request run and artifacts](https://github.com/nivoset/wyatt/actions/runs/47536402211)
- [Push run and artifacts](https://github.com/nivoset/wyatt/actions/runs/47536398034)
