# Pause an arrangement while the legal employer or engagement model is unknown

The scenario initially failed with `Needs implementation`. People Operations can record explicitly unknown entity and engagement-model facts. The arrangement remains blocked pending classification, with a task for the destination employment reviewer to apply the relevant local worker-classification tests.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Pause an arrangement while the legal employer or engagement model is unknown' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 189 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 146 scenarios with placeholder steps out of 335 total, down from 147.

## Scoped Vette review

Approved for determining readiness and routing classification review in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Explicit nulls preserve unknown facts. The intake and reviewer views identify whether the entity, engagement model, or both are unconfirmed. The acceptance scenario exercises all three combinations.
- The same readiness rule determines the blocked status and classification task. A single database statement persists the reported facts and assigned task. The existing complete-proposal route still produces all ten review tasks.
- A designated destination employment reviewer receives the classification question through the service. The organization selects the qualified reviewer, who applies applicable local classification tests.
