# Reconcile approved time before payroll

The scenario initially failed at a placeholder. The timekeeping service now compares prepared payroll durations with approved worked shifts for the selected period. It requires a note for each remaining difference before saving a reconciliation snapshot.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Reconcile approved time before payroll' --repeat-each=2 --retries=0
```

The generated service suite contains 102 implemented scenarios and 233 with placeholder steps. All 22 time-and-attendance cases now have implemented steps.
Both targeted runs and both 102-case service runs passed with retries disabled. Timekeeping and service type checks and all 44 timekeeping package tests passed.

## Scoped Vette review

Approved for comparing approved worked time with prepared payroll inputs and retaining a documented review snapshot. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The scenario compares net worked time in integer milliseconds and confirms that a returned shift has no approved counterpart. The query uses the approved correction when one exists for an approved shift.
- The service identifies both different durations and missing counterparts. An undocumented comparison is returned for follow-up without saving a documented result. The scenario confirms that saving succeeds after both differences are documented and that a repeat cannot overwrite the saved snapshot.
- Comparison and reading require separate payroll reconciliation permissions. Row-level security scopes the immutable snapshot and all approval sources to one organization.
- The selected period uses UTC dates of shift starts. This is a documented comparison for the selected period. Payroll finalization, payroll transfer, overtime calculations, and jurisdiction-specific cutoffs require separate coverage.
