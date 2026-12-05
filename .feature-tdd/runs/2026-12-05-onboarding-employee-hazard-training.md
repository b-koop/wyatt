# Complete required hazard training at assignment

The scenario originally failed with `Needs implementation`. It now exercises the existing employee onboarding actions with the employer's role-specific chemical hazard training requirement. The linked employee records completion at the initial assignment and can see the remaining site safety instructions. The scenario covers the employer-configured training record.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Complete required hazard training at assignment' --repeat-each=2 --retries=0
```

Both focused runs passed. Two consecutive service runs each passed all 247 implemented scenarios with retries disabled. Generation counted 88 of 335 scenarios with placeholder steps, down from 89.

## Scoped Vette review

Approved for tracking employer-configured training at assignment in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- An authorized employer user prepares the training and safety actions for a linked employee. The acceptance test verifies that training starts outstanding and appears first.
- The employee can record completion on their own action, while the administrator account cannot complete it through the employee operation.
- Independent reads verify that the training action is complete and the site safety instructions are the next required action.
