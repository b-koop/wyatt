# Record a partial delivery

The scenario initially failed at a placeholder after the purchase order was registered. The acceptance steps now exercise the same persisted receiving operation as a complete delivery. The order shows eight accepted units in stock and four still outstanding.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Record a partial delivery' --repeat-each=2 --retries=0
```

The generated service suite contains 84 implemented scenarios and 251 with placeholder steps.
The final targeted scenario passed twice. Both consecutive 84-case service runs passed with retries disabled.

## Scoped Vette review

Approved for partial acceptance using the existing approved receiving implementation. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The scenario confirms that reusing a receipt reference is rejected even when the attempted quantity fits the remaining balance. A separate attempt with a fresh reference and quantity above the remaining balance is also rejected.
- The final read checks the full accepted receipt, organization stock for the item, and outstanding order quantity. The complete-delivery scenario continues to cover contention between concurrent receipts.
- This change adds Gherkin coverage to the existing service and database behavior.
