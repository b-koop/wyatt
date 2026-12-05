# Identify unresolved exchanges during routine monitoring

The scenario initially failed at a `Needs implementation` step. Routine monitoring uses stored delivery, acknowledgement, and pre-delivery failure records to distinguish overdue, unresolved, and completed exchanges. It identifies the sender or failure reporter as the responsible owner.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Identify unresolved exchanges during routine monitoring' --repeat-each=2 --retries=0
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workflow test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 116 scenarios. All four runs used retries disabled. The service type check and all 11 workflow tests passed. Generation found 116 implemented service scenarios and 219 scenarios with placeholder steps.

## Scoped Vette review

Approved for participant-scoped monitoring of application inbox exchanges and reported pre-delivery failures. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Monitoring uses the result-read permission, tenant keys, and persisted sender, reporter, or recipient identities. The exact response assertions verify metadata only. The query returns no items to an unrelated principal.
- One query derives the current status without mutating records. The scenario checks a pending receipt just before and at its review deadline, a separate pending receipt, a failed delivery, and an acknowledged exchange.
- The displayed owner comes from persisted transfer or failure evidence. The test verifies that the owner and recipient see the same exchange states and owner.
