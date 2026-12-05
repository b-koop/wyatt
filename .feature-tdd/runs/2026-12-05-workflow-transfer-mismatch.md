# Correct a mismatch in field format or business meaning

The scenario first failed at a `Needs implementation` step. The receiving participant can now report a disputed field from the delivered record. The sending and receiving participants can review the unresolved field with the dedicated read permission. The sending participant can use the resolution permission to record the agreed correction. Both participants can still read the original value.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Correct a mismatch in field format or business meaning' --repeat-each=2 --retries=0
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workflow test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 111 scenarios. All four runs used retries disabled. The service type check and all 11 workflow tests passed. Generation found 111 implemented service scenarios and 224 scenarios with placeholder steps.

## Scoped Vette review

Approved for mismatch reporting and disposition of transferred fields within the application's recipient inbox. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Reporting, reading, and resolving use separate permissions and participant predicates. The acceptance scenario verifies that the sender cannot report on the recipient's behalf, an unrelated user with the read permission cannot see the field, and the recipient cannot record the sender's decision.
- The original value comes from the durable transfer payload. The correction is stored separately, and the scenario verifies that the inbox value and first decision survive an attempted rewrite.
- Tenant-scoped foreign keys and forced row-level security cover reports and resolutions. A resolution requires an existing report, and the primary key permits one resolution per disputed field.
- The two participants can review the dispute in the application. The sending participant records the agreed value after consultation. Any reusable partner mapping or separate sign-off workflow remains outside this scope.
