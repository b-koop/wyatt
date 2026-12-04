# Maintain qualification evidence

The service scenario in `e2e/features/performance-talent-learning/administrator.feature` initially failed with `Needs implementation`. The same scenario then passed twice against PostgreSQL with retries disabled. It records source and validity dates, reads persisted evidence by ID, and checks both date boundaries and denied access.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Maintain qualification evidence' --repeat-each=2 --retries=0
```

The regenerated service suite contains 335 cases. The placeholder count dropped from 269 to 268, with 67 implemented scenarios.
All 67 implemented scenarios passed twice with retries disabled, in 19.4 s and 16.2 s. The Talent and service type checks and all 40 Talent package tests passed.

## Scoped Vette review

Approved for recording and reviewing evidence. Separate user permissions govern recording and reading. PostgreSQL requires organization scope and applies forced row-level security. The service returns date-window status using inclusive UTC calendar dates supplied by the administrator. That status describes the evidence window. External verification, jurisdiction rules, and eligibility determinations remain outside this scenario.
