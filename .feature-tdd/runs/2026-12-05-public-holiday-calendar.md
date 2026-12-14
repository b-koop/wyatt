# Check dates marked as public holidays

The scenario initially failed at a placeholder. An employee now reads the organization's marked holidays for a selected date range and can see which dates affect their published schedule.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Check dates marked as public holidays' --repeat-each=2 --retries=0
```

The generated service suite contains 100 implemented scenarios and 235 with placeholder steps.
Both targeted runs and both 100-case service runs passed with retries disabled. Timekeeping and service type checks and all 44 timekeeping package tests passed.

## Scoped Vette review

Approved for a service-level organization holiday calendar with employee-specific schedule effects. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Calendar recording and reading require distinct permissions. The test verifies that ordinary schedule-read permission does not grant holiday-calendar access.
- The query reports a schedule effect only when the organization configures one and the requesting employee has a published assignment occupying the date. The scenario exercises a scheduled work holiday, a marked observance with no effect, an unscheduled date, and another worker with no schedule.
- The date filter is inclusive and tenant-scoped. The test verifies that a holiday beyond the requested end date is omitted.
- Administrators supply calendar dates and their organization-wide effect. Jurisdictional calendar feeds, multiple calendars within an organization, payroll rules, and updates to published assignments require separate coverage.
