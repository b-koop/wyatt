# Record an offering change before it is sold

The acceptance test failed because `commerce.publishApprovedOfferingRevision` was unregistered. An authorized approver records the exact revised description and effective date. The original publisher can publish the approved revision. Authorized sales users can distinguish the scheduled revision from the current description and the superseded description after the effective date.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Record an offering change before it is sold|Review customer feedback before changing an offering' --repeat-each=2 --retries=0
node scripts/run-service-e2e.mjs
```

Both focused portfolio scenarios passed twice with retries disabled. Two consecutive service regression runs each passed all 295 runnable scenarios. Playwright listed 348 generated service cases, including 40 placeholder-backed cases and 13 drafts with missing steps. Commerce and service type checks, both service unit tests, migration, and dependency boundary checks passed.

## Scoped Vette review

Approved in self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. Scope covered approval integrity, publication authority, and effective-date visibility.

- Approval fixes the description and date. Publication requires separate authority and the original publisher's identity. It reads the approved record, and a conflicting approval cannot replace the approved terms.
- Ownership and access are workspace-scoped. The focused test verifies an authorized sales read and another workspace's denial.
- A future revision is visible as scheduled, and the original description remains current until the effective date. Both dates use the service's UTC date convention. Prior offers without a stored description use the existing product label for their baseline version. Concurrent publication retries preserve one publication.

The hosted PR run passed build and unit tests, 295 service scenarios, and 19 browser scenarios. The two browser failures were the expected contractor reminder placeholders. [Playwright results, traces, and videos](https://github.com/nivoset/wyatt/actions/runs/47537048659/artifacts/15939603020)
