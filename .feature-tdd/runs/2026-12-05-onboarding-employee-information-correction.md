# Correct onboarding information that was submitted incorrectly

The scenario originally failed with `Needs implementation`. It now exercises the existing employee profile correction workflow for occupation information captured during onboarding. The linked employee reviews their recorded occupation, submits a correction for the record owner, and can see the outcome and reason if the request is declined.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Correct onboarding information that was submitted incorrectly' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 249 implemented scenarios with retries disabled. Generation counted 86 of 335 scenarios with placeholder steps, down from 87.

## Scoped Vette review

Approved for the onboarding profile correction and declined status flow in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The employee reads the recorded occupation and submits a different proposed value through the authenticated employee profile correction operation.
- An independent record-owner read verifies the pending request before the owner records a decision.
- The employee's outcome query returns the declined status and the recorded reason. An employee profile read verifies that the disputed request left the original occupation intact.
