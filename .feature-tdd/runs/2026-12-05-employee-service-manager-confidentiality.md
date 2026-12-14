# Set a realistic expectation about confidentiality

The scenario initially failed with `Needs implementation`. The manager who routed a concern can send a standard notice explaining need-to-know sharing and its limits. The reporting employee can read the notice in the service.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Set a realistic expectation about confidentiality' --repeat-each=2 --retries=0
pnpm --filter @wyatt/workforce typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/workforce test
```

Both focused runs passed. Two consecutive runs each passed all 177 implemented service scenarios with retries disabled. Both type checks and all 42 workforce tests passed. Generation found 158 scenarios with placeholder steps out of 335 total, down from 159.

## Scoped Vette review

Approved for sending and reading the confidentiality notice on routed concerns in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The send operation requires both routing permission and the original forwarding account. The read requires the original reporting employee. The notice remains under the existing forced organization isolation, and the test verifies denial for a different sender and reader.
- The service fixes the wording so the sender cannot substitute a promise of absolute secrecy through this operation. The test checks the exact delivered wording.
- One guarded update records the wording and first send time together. The database checks the pair and the send timestamp, while a repeated command retains the original notice. Verification covers service read as the delivery mechanism.
