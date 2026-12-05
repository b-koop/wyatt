# Complete an employee agreement signature

The scenario initially failed at a `Needs implementation` step. The requested signer can explicitly record a signature for the identified agreement version. The persisted receipt includes the version, signer account, entered name, and timestamp. Legal effect and effective date remain unresolved.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Complete an employee agreement signature' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 162 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 173 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for recording and retrieving the named employee's signature response. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Signing and receipt reads require both the named signer on the request and the employee's matching organization account link. The scenario rejects the wrong version, an unrelated user, and another organization.
- Signing requires explicit intent and a nonblank name. The signature insert and progress update are atomic. A retry with the same name returns the original receipt. A different name cannot replace it. The test checks that progress advances only once.
- The signed status describes the recorded response to the identified version. The service leaves enforceability and effective timing for separate assessment.
