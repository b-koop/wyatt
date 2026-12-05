# Report a failed electronic signature

The scenario initially failed at a `Needs implementation` step. The service can record a categorized failure for an identified attempt against the named employee's signature request. The failure record is separate from an employee response.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Report a failed electronic signature' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 164 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 171 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for service reporting and employee review of a failed signature attempt. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Reporting and reading require the signer and matching account link in the request's organization. The scenario denies unrelated and cross-organization calls.
- A report is scoped to an agreement and an attempt ID. Repeating the same report returns the existing record, and changing its failure code is rejected.
- Reporting the failure leaves the agreement awaiting a response and creates no signature receipt. The read returns the failure code and time with retry availability and alternate signing route unknown. Provider integration and recovery workflows are outside the verified scope.
