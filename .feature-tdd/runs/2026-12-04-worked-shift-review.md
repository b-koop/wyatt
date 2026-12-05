# Approve a submitted time record

The service scenario in `e2e/features/time-and-attendance/admin.feature` initially failed with `Needs implementation`. The focused scenario then passed twice against PostgreSQL with retries disabled. The employee reads both an approved shift and a shift returned with a reason. Another employee cannot read the decision, and a second decision cannot replace the first.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Approve a submitted time record' --repeat-each=2 --retries=0
```

The regenerated service suite has 335 cases. Its placeholder count fell from 265 to 264, leaving 71 implemented scenarios. The scenario uses a timekeeping-specific step definition so the pending payroll scenario still uses its own placeholder.
All 71 implemented scenarios passed twice with retries disabled, in 14.9 s and 17.8 s. Timekeeping and service type checks and all 44 timekeeping package tests passed.

## Scoped Vette review

Approved for the submitted-shift review scenario. Each decision belongs to the original shift and organization, with one append-only decision per record. The review requires a distinct authorized reviewer. The own-record query verifies employee ownership before returning the outcome. The submitted hours stay immutable and returned decisions require a reason.
