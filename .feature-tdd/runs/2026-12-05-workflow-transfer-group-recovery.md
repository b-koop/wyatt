# Recover a partially completed exchange

The scenario initially failed at a `Needs implementation` step. The workflow reconciles a caller-supplied group of authorized request and recipient pairs. It distinguishes acknowledged deliveries from reported pre-delivery failures. A failed record becomes available for recovery after the assigned recipient approves it and while the transfer authorization is active.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Recover a partially completed exchange' --repeat-each=2 --retries=0
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workflow test
```

Both targeted runs and two consecutive runs of all 113 implemented service scenarios passed with retries disabled. After correcting the exported TypeScript types, the service type check, all 11 workflow tests, and a repeat of both targeted runs passed. Generation found 113 implemented service scenarios and 222 scenarios with placeholder steps.

## Scoped Vette review

Approved for reconciliation of a supplied group of in-application record transfers and recovery of reported pre-delivery failures. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Review returns metadata for the responsible participants only. An unrelated principal with result-read permission cannot review the group. The scenario checks the exact result for one acknowledged record and two failed records.
- Recovery approvals are insert-only and scoped to a prior failure. The sender cannot grant the recipient's recovery approval. Approval alone does not make an expired authorization usable.
- Failure reports and delivery both use the existing grant lock. A report cannot overwrite a successful send. The unique delivery key and the send-time approval check prevent replay and bypass. The scenario verifies that an approved recovery sends once, while acknowledged and unapproved records cannot send again.
- Group membership is supplied to the operation. Failure evidence comes from the authorized caller, with delivery and acknowledgement read from persisted application records.
