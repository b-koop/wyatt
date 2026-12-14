# Correct engagement evidence after reviewer feedback

The scenario originally failed with `Needs implementation`. A linked contractor reads the reason for returning evidence and submits a corrected document reference. The contractor sees correction receipt, and the reviewer can see the corrected reference.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Correct engagement evidence after reviewer feedback' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive service runs each passed all 236 implemented scenarios with retries disabled. Both type checks and all 42 workforce package tests passed. Generation counted 99 of 335 scenarios with placeholder steps, down from 100.

## Scoped Vette review

Approved for correction submission and receipt visibility in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- A correction requires existing reviewer feedback and a linked contractor in the same organization. Acceptance denies a submission before feedback, an unrelated user, and a cross-organization submission.
- The correction is stored once against the original evidence request. An identical retry succeeds and a conflicting replacement is rejected. The scenario verifies both cases.
- The reviewer and contractor see the receipt, and historical reads preserve the initial document reference and review reason. The scope covers receipt of the corrected evidence.
