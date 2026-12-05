# Check the written statement duty for an employee in Great Britain

The scenario initially failed at a `Needs implementation` step. An authorized reviewer can check first-day principal statement timing for an employee agreement. With confirmed Great Britain coverage and the date employment begins, the service identifies the first-day deadline. Compliance remains unverified. The wider written statement has different timing. [GOV.UK guidance](https://www.gov.uk/employment-contracts-and-conditions/written-statement-of-employment-particulars)

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Check the written statement duty for an employee in Great Britain' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 167 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 168 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for the read-only Great Britain principal statement review. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- A dedicated permission protects the review, and the agreement lookup is scoped to the caller's organization. The scenario rejects unauthorized and cross-organization reads.
- The deadline uses administrator-confirmed jurisdiction and coverage and a validated start date. Unconfirmed facts and starts before the first-day rule took effect return for scope review. A different jurisdiction receives an outside-scope result. [Employment Rights (Employment Particulars and Paid Annual Leave) (Amendment) Regulations 2018](https://www.legislation.gov.uk/uksi/2018/1378/contents/made)
- The service leaves compliance unverified. Verifying the contents or delivery of statements, the wider written statement, and historical or other jurisdictions' rules are outside the verified scope.
