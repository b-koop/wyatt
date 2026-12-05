# Request information that is not visible in the profile

The scenario initially failed at a `Needs implementation` step. A linked employee can submit a personal-data access request. The request enters a dedicated review queue, and the employee can read its status and recorded outcome separately from the profile.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Request information that is not visible in the profile' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 121 scenarios. All four runs used retries disabled. Both type checks and all 42 workforce tests passed, including PostgreSQL tests. Generation found 121 implemented service scenarios and 214 scenarios with placeholder steps.

## Scoped Vette review

Approved for routing requests to the workforce personal-data access review queue and reporting an outcome to the originating employee. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Submission derives ownership from the authenticated employee account link. Protected queries and composite foreign keys scope the request and decision to the organization. The scenario rejects unlinked submission, another user's status read, and review from a different organization.
- Review requires a dedicated permission. The scenario rejects self-decision even with that permission. The decision's primary key preserves the first outcome and a resolved item leaves the pending queue.
- The employee response contains only the request ID, route, status, and outcome. The queue routes requests to a human reviewer for the applicable decision. Separate disclosure, deadlines, and jurisdiction-specific processing are outside this service scenario.
