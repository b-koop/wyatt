# Record equipment returned at separation

The scenario initially failed with `Needs implementation`. An authorized administrator can receive equipment from a worker whose separation is effective. The asset inventory then shows the organization's custody location, disposition, and receipt time.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Record equipment returned at separation' --repeat-each=2 --retries=0
pnpm --filter @wyatt/access typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/access test
```

Both focused runs passed. Two consecutive runs each passed all 202 implemented service scenarios with retries disabled. Both type checks and the access integration test passed. Generation found 133 scenarios with placeholder steps out of 335 total, down from 134.

## Scoped Vette review

Approved for service-level equipment returns and inventory status in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The receipt derives the former custodian from the existing inventory assignment and requires that worker's effective separation in the same organization. Acceptance denies early receipt and receipt without the designated permission.
- The return records custody, disposition, and receiving administrator together. The unique asset key protects the original return from repeated or competing receipts. Acceptance attempts to overwrite the disposition and confirms the original value is preserved.
- The inventory view reflects the returned state at the receipt time. A former assignee cannot file a new lost-device report for returned equipment. Acceptance denies a cross-organization inventory read.
