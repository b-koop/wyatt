# Receive a protected result for a small team

The scenario first failed with `Needs implementation`. The existing manager report now has dedicated acceptance coverage for a real one-person cohort. It withholds the count and returns `suppressed_small_team`, which gives the caller a reason for the missing count.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Receive a protected result for a small team' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service regression runs each passed all 271 implemented scenarios with retries disabled. BDD generation counted 64 of 335 scenarios with placeholder steps, down from 65.

## Scoped Vette review

Approved in a self-review of the manager report disclosure behavior and Gherkin coverage using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The fixture creates one employee profile assigned directly to the manager. A separately authorized internal count confirms the nonempty fixture.
- The dedicated manager permission and organization-scoped aggregate query remain exercised by the adjacent manager scenario.
- The manager receives a null count and the suppression reason. The exact field check guards against adding report fields that could expose worker details. The report uses the existing minimum of five.
