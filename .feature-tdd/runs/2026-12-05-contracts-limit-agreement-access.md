# Limit agreement access to an authorized administrator

The scenario initially failed at a `Needs implementation` step. A document writer can save agreement text against a recorded term. Reading the exact text requires a dedicated agreement document permission.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Limit agreement access to an authorized administrator' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 150 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 185 scenarios with placeholder steps out of 335 total.

## Scoped Vette review

Approved for the service document permission boundary. Reviewed against nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The read permission is checked before any repository call. The scenario confirms that an administrator can read progress and still receives a bare forbidden result when asking for document content.
- A different organization receives a bare not-found result. The document foreign key, query predicates, and forced row-level security constrain access by organization. A writer without recording permission and a request for a nonexistent term are rejected.
- An authorized reader sees the stored text exactly. The verified service operations cover text recording and reading. Additional role assignments and access exceptions remain open policy decisions.
