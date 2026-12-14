# Review available benefit enrollment steps

The employee onboarding scenario originally failed with `Needs implementation`. It now exercises the existing benefits service with a linked employee and a published enrollment offer. The employee can retrieve issued instructions identifying the plan, deadline, and contact for questions.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review available benefit enrollment steps' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 243 implemented scenarios with retries disabled. Generation counted 92 of 335 scenarios with placeholder steps, down from 93.

## Scoped Vette review

Approved for issuing and reading the employee's enrollment instructions in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The notice is absent before issuance. The existing service requires notice issuance permission and validates an enrollment identifier, contact, and instructions.
- The employee reads the persisted notice for their own enrollment. The acceptance test verifies the plan name and deadline from the published offer and the contact and instructions supplied by the employer.
- The acceptance test checks that an unlinked account cannot read the issued notice.
