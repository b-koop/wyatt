# Review agreed work schedule

The scenario initially failed at a `Needs implementation` step. The existing publication and self-service operations support a contractor schedule through the assigned principal. The implemented feature steps publish agreed work periods through the service and read the current date range through the contractor account context.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review agreed work schedule' --repeat-each=2 --retries=0
pnpm --filter @wyatt/timekeeping typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/timekeeping test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 124 scenarios. All four runs used retries disabled. Both type checks and all 44 timekeeping tests passed, including PostgreSQL tests. Generation found 124 implemented service scenarios and 211 scenarios with placeholder steps.

## Scoped Vette review

Approved for contractor review of published work periods in the timekeeping service. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Publication and self-service access use separate permissions. The existing read requires the authenticated assigned principal and organization. The scenario denies a read without the self-service permission.
- The acceptance test publishes four work periods through the service. The exact response contains only the two periods assigned to the contractor within the requested date range, with their applicable dates and local start and end times.
- The scenario reuses the existing scheduling service. Its scope covers published schedule visibility.
