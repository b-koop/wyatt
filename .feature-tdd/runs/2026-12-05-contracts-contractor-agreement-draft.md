# Prepare a contractor agreement for review

The scenario initially failed at a `Needs implementation` step. An administrator can record the parties, scope, and proposed compensation against a contractor profile. An authorized reviewer can read the stored terms while the agreement is a draft and classification remains subject to assessment.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Prepare a contractor agreement for review' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 152 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 183 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for recording and reading a contractor agreement draft. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Separate permissions gate recording and reading. The composite foreign key and forced row-level security bind the draft to a contractor profile in the same organization. The scenario checks unauthorized access, a nonexistent profile, and a cross-organization read.
- Compensation uses a safe integer in minor units with a three-letter currency code and a stated payment basis. The service rejects fractional minor units and reads the stored amount back exactly.
- The draft does not create a workflow approval request. The existing contractor approval-policy scenario now uses an actual stored draft. Sending, signatures, and worker classification decisions are outside the verified scope.
