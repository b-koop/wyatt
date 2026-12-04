# Check a rejected invoice payment

The contractor scenario started with a `Needs implementation` failure. It now records approval and rejection through the finance service and checks the contractor's own invoice status. The contractor can see the rejection and the next action supplied by finance.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Check a rejected invoice payment' --repeat-each=2 --retries=0
```

The selected scenario passed twice. The generated service suite now contains 75 implemented cases and 260 with placeholder steps. Finance and service type checks passed, along with all 31 finance package tests.
All 75 implemented service cases passed on consecutive runs with retries disabled, in 18.2 s and 18.1 s.

## Scoped Vette review

Approved for recording one rejected payment result on an approved contractor invoice and reading it at the service boundary. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Approval and payment are separate states. An open correction blocks approval. An organization-scoped foreign key requires approval before the payment result can be recorded.
- Recording a rejection requires payment authority. The scenario checks that approval authority alone is insufficient and that another contractor cannot read the result.
- An invoice-scoped transaction lock serializes competing review decisions. Insert-only records and unique keys preserve the first recorded decision and payment result on repeated requests.
- An authorized finance actor supplies the rejection result and optional next action. Connecting a payment provider or tracking later attempts requires separate acceptance coverage.
