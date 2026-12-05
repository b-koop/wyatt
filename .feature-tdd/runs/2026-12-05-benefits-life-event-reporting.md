# Report a qualifying life event

The scenario initially failed at a `Needs implementation` step. A linked employee can report a life event defined by the published plan. The report records the event date, the applicable reporting deadline, the required evidence, and a pending eligibility review state.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Report a qualifying life event' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 128 scenarios. All four runs used retries disabled. Both type checks and all 42 workforce tests passed, including PostgreSQL tests. Generation found 128 implemented service scenarios and 207 scenarios with placeholder steps.

## Scoped Vette review

Approved for reporting a life event and presenting published deadline and evidence terms. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The report is bound to an owned offer and a published event rule. The scenario rejects an unlinked submitter, an unlisted event, an invalid date, and a repeat submission. The report ID cannot be used by an unlinked account to read the report.
- The write snapshots the reporting deadline and evidence from the same event rule. The deadline is the event date plus the number of calendar days published for that event. The acceptance test verifies both fields against the source rule.
- The report remains pending eligibility review under plan terms and applicable law. The scenario confirms that reporting by itself cannot bypass the election deadline. Eligibility adjudication and evidence submission are separate workflows.
