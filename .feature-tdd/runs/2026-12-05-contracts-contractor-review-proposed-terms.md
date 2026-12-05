# Review proposed contractor terms

The scenario initially failed at a `Needs implementation` step. An administrator with publication permission can make the recorded proposal visible to the linked contractor in the service. The contractor sees the scope, compensation, and pending response. Signature sequence and effective date remain unknown.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review proposed contractor terms' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 153 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 182 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for publication and linked-contractor review of proposed terms. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Publication requires dedicated permission, a contractor account link, and the existing workflow approval gate. The test rejects a configured policy with approval pending and confirms the draft stays hidden.
- Contractor reads require a publication and the matching account link in the same organization. The scenario exercises checks before publication and for an unrelated account and another organization.
- Duplicate publication within an eligible context leaves one publication record. The service response records that a contractor response is pending. External delivery, recording that response, and signing remain outside this scope.
