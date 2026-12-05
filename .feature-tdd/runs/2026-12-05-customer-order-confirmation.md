# Confirm an order with available supply

The acceptance test first failed because commerce was unregistered. The scenario now runs through the commerce service and PostgreSQL. An authorized publisher records an offer with available quantity, unit price, currency, and delivery date. Sales confirms the submitted customer selection and receives the committed terms. The customer can retrieve those terms by order reference, and fulfillment gets the product, quantity, date, and status.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Confirm an order with available supply' --repeat-each=2 --retries=0
pnpm --filter @wyatt/commerce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/service test
node scripts/check-boundaries.mjs
node scripts/run-service-e2e.mjs
```

The focused scenario passed twice with retries disabled. Two consecutive regression runs on the final code each passed all 282 runnable service scenarios. The generated service suite contains 53 placeholder-backed scenarios and 13 drafts with missing steps. Commerce, service, and worker type checks passed, along with both service unit tests, the commerce migration command, and dependency boundary checks. The web type check on work still reports the existing finance BigInt target errors. PR #5 carries the web TypeScript target correction.

## Scoped Vette review

Reviewed the new commerce module, migration, service composition, and acceptance test using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. Approved in self-review for this service slice.

- Scope and permissions. A customer read filters by principal. Fulfillment requires its own permission and receives only the fields required to fulfill the order. The test checks unauthorized reads and writes, a second customer, and another workspace.
- Data integrity. A row lock serializes reservations against an offer. Order creation and reservation occur in the same organization transaction. The test verifies that two requests competing for the final unit produce one order.
- Retries. A matching request for an existing order returns its original reference and terms without reserving extra supply. A conflicting retry fails. The application role can update available quantity only, so the terms associated with an accepted order remain stable.
- Scope assumption. Sales supplies the customer selection at submission. This scenario exposes a service receipt and read operation for the customer, and fulfillment reads the confirmed order by reference.
