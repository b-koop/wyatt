# Avoid access to another contractor's profile

The scenario initially failed at a `Needs implementation` step. A targeted review returns a contractor's self-service fields only when the requested profile belongs to their authenticated account. A different contractor's profile and a missing profile produce the same unavailable message.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep "Avoid access to another contractor's profile" --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both targeted runs passed. Two consecutive runs of the implemented service suite each passed all 120 scenarios. All four runs used retries disabled. The workforce and service type checks and all 42 workforce tests passed, including PostgreSQL tests. Generation found 120 implemented service scenarios and 215 scenarios with placeholder steps.

## Scoped Vette review

Approved for the workforce service's targeted contractor profile review. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The shared self-service query applies the requested profile ID together with the organization, authenticated user, and established account link. The test creates two linked contractor records in the same organization and confirms the caller can read only their own.
- The unavailable response consists of the same access state and generic message for the other record and an unknown ID. The acceptance test asserts the complete response, which contains no record information.
- The service projection and message are verified through the service E2E harness. Browser presentation is outside this scenario's verification.
