# Review U.S. health plan coverage after employment ends

The scenario initially failed at a `Needs implementation` step. The review links an existing enrollment offer to the same employee's recorded employment end and returns the governing plan reference. Confirmed federal COBRA facts determine whether to continue. If the applicable schedule is confirmed, the result assigns the employer notice when applicable, assigns the election notice to the plan administrator, and identifies the election deadline and potential coverage dates.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review U.S. health plan coverage after employment ends' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 143 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 192 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for the service review and notice assignment output. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- A dedicated permission gates the review. The query runs with organization scope and requires a matching employee and a recorded, effective employment end. The service test checks unauthorized and cross-organization calls.
- A coverage loss unrelated to the event rules out this federal COBRA path. Missing qualifying facts or schedule details return pending, with no dates or assignments. The service checks an inconsistent date and verifies that the confirmed dates and roles appear in the eligible result.
- The schedule comes from the authorized review of the applicable plan and legal requirements. The operation returns potential coverage and an election step. Notice delivery, election processing, and state continuation rules are outside the verified scope. [U.S. Department of Labor employer guide](https://www.dol.gov/agencies/ebsa/about-ebsa/our-activities/resource-center/publications/an-employers-guide-to-group-health-continuation-coverage-under-cobra)
