# Preserve records after a relevant charge is filed

The scenario initially failed with `Needs implementation`. An authorized employer user records the filed charge, its relevance to the case, and a related lawsuit reference when known at placement. The database prevents routine deletion of the case and its linked records until the recorded proceedings reach final disposition.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Preserve records after a relevant charge is filed' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 186 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 149 scenarios with placeholder steps out of 335 total, down from 150.

## Scoped Vette review

Approved for service-level hold placement and database deletion protection in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Separate permissions govern hold placement and disposition recording. A case row lock coordinates placement with routine deletion. The case foreign key and forced row isolation scope the hold to its organization.
- The guard checks every applicable hold before deleting the case or a supported related record. Acceptance exercises actual evidence deletion before disposition, after the charge disposition, and after disposition of both proceedings. The fixture uses the maintenance database role against synthetic records.
- The workflow accepts one lawsuit reference per charge hold at placement. The disposition operation records supplied final-reference evidence. The employer identifies the proceedings and decides when a disposition is final.
