# Return equipment when work ends

The employee scenario originally failed with `Needs implementation`. A linked employee who confirmed receipt records a return handoff at the separation cutoff. The employee can see the recorded return status, and inventory records organization custody after the authorized receiver accepts the device. The employee and contractor scenarios exercise the same existing service operations.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Return equipment (when work ends|at engagement end)' --repeat-each=2 --retries=0
```

Both employee and contractor scenarios passed twice. Two consecutive service runs each passed all 215 implemented scenarios with retries disabled. Generation counted 120 of 335 scenarios with placeholder steps, down from 121.

## Scoped Vette review

Approved in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. The review covers the employee and contractor acceptance paths for return handoff and inventory custody.

- The handoff checks effective separation and the authenticated assignee. Acceptance rejects early handoff, a different account, and a different organization.
- Inventory retains the assignee before the authorized receipt. After receipt, it records organization custody, location, disposition, and receipt time.
- A repeated handoff preserves the original date and the employee's return view reports the authorized receipt. A different account cannot read the employee's return status.
