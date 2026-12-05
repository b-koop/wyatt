# Decline an incorrect time record

The service scenario in `e2e/features/time-and-attendance/admin.feature` initially failed with `Needs implementation`. It then passed twice against PostgreSQL with retries disabled. The worker reads the persisted return reason and follows the advertised correction action to submit a pending correction for the same shift.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Decline an incorrect time record' --repeat-each=2 --retries=0
```

The 335 regenerated service cases now include 263 cases referencing implementation placeholders, down from 264. Timekeeping and service type checks and the 44 timekeeping package tests passed.
All 72 implemented service scenarios passed twice with retries disabled, in 22.8 s and 18.3 s. Both browser reruns passed all 10 tests with retries disabled. The production build also passed after replacing the two Talent validation imports that prevented Turbopack from compiling.

## Scoped Vette review

Approved for the correction route. Only a returned review exposes the correction action. The worker reads their own review before submitting the correction, and submission goes through the existing employee correction command with its own permission and ownership checks. The decision, original hours, and new pending correction remain separate records.
