# Correct an incomplete or invalid election

The scenario initially failed at a `Needs implementation` step. An authorized reviewer can request missing information for an election awaiting confirmation and specify a response deadline when applicable. The employee can read the correction request alongside the original election.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Correct an incomplete or invalid election' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 130 scenarios. All four runs used retries disabled. Both type checks and all 42 workforce tests passed, including PostgreSQL tests. Generation found 130 implemented service scenarios and 205 scenarios with placeholder steps.

## Scoped Vette review

Approved for recording and displaying a correction notice for an election awaiting confirmation. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Issuing a notice requires a dedicated permission and the same organization. The write checks that the election awaits confirmation and excludes the electing employee. The scenario rejects an unauthorized write and an invalid deadline.
- The original receipt and append-only correction notice have separate evidence. The acceptance path checks that a repeat request cannot replace the notice, and that the employee's original choice and effective date remain visible.
- The employee reads both records through the same tenant and account-link predicates as the election receipt. An unlinked caller cannot read a known election and notice. This scenario covers the service view and leaves corrective resubmission to a separate workflow.
