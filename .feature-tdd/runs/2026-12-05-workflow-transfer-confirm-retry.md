# Retry only after confirming the prior outcome

The scenario initially failed at a `Needs implementation` step. Prior-outcome review uses persisted recipient inbox delivery and acknowledgement records and reported pre-delivery failures. It indicates whether a retry is available based on the recipient's recovery approval and the current transfer grant.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Retry only after confirming the prior outcome' --repeat-each=2 --retries=0
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workflow test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 115 scenarios. All four runs used retries disabled. The service type check and all 11 workflow tests passed. Generation found 115 implemented service scenarios and 220 scenarios with placeholder steps.

## Scoped Vette review

Approved for prior-outcome confirmation against the application's durable inbox. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The query requires result-read permission and uses the existing tenant and participant predicates. The exact result distinguishes unconfirmed status, an acknowledged delivery, and a reported failure without a delivery record.
- Under the same grant lock as send and revocation, recovery approval requires a reported failure, the assigned recipient, an active grant, and no existing delivery. The acceptance run verifies that unconfirmed and delivered records cannot be approved, and that an expired grant prevents both approval and retry.
- Sending reevaluates the grant and approval. The scenario verifies successful delivery after a permitted approval and that its resulting inbox entry makes further retry unavailable. The existing unique delivery key protects repeat attempts.
- Scope covers application inbox records and recorded pre-delivery failures. Partner receipts and downstream business completion require their own evidence.
