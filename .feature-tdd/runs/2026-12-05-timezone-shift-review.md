# Review a shift near a time-zone change

The scenario initially failed at a placeholder. The timekeeping service now displays a worker's recorded shift in the confirmed organization time zone, with the UTC offset at each endpoint and the elapsed minutes from the stored instants.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review a shift near a time-zone change' --repeat-each=2 --retries=0
```

The generated service suite contains 101 implemented scenarios and 234 with placeholder steps.
Both targeted runs and three 101-case service runs passed with retries disabled. Timekeeping and service type checks and all 44 timekeeping package tests passed.

## Scoped Vette review

Approved for displaying recorded instants under an explicitly confirmed organization time zone. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The scenario covers the skipped hour in spring and the repeated 1:30 a.m. in autumn using `America/New_York`. UTC offsets distinguish the repeated time. Each example correctly reports 60 elapsed minutes from the stored instants.
- Confirming the organization policy and reading a shift use distinct permissions. The read requires employee ownership and the scenario checks denial of access to another employee's shifts.
- Organization-scoped storage retains the confirmed time zone. This review leaves recorded times intact and reports the stored unpaid break separately. Policy changes, alternate clock-time calculations, and payroll rounding require separate coverage.
