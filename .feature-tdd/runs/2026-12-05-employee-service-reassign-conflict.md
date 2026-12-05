# Reassign a case after a conflict is disclosed

The scenario initially failed with `Needs implementation`. A disclosure suspends the handler's access and refers the case for reassignment. An authorized assigner can transfer the case to a designated replacement. The reporting employee can read the updated follow-up contact.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Reassign a case after a conflict is disclosed' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 180 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 155 scenarios with placeholder steps out of 335 total, down from 156.

## Scoped Vette review

Approved for service-level recusal, referral, and reassignment in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Disclosure and access suspension happen in one statement. Acceptance verifies the original handler loses both access to the case and the ability to acknowledge it immediately.
- Reassignment changes the contact and records assignment history atomically. The assigner has a separate permission and reviews the replacement's impartiality. The service excludes the reporter, implicated manager, forwarding manager, and previously conflicted contacts from selection. Acceptance rejects reassignment by the conflicted handler and assignment to the implicated manager.
- Referral metadata, case triage, and employee receipt each use the applicable service permissions and organization scope. Acceptance verifies that the replacement can read the case and that the employee sees the replacement contact. Case decision recording is outside this scenario's implemented service operations.
