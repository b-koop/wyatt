# Stop an unsafe delivery unloading condition

The scenario started with a placeholder failure. It now records a site safety hold against the receiving order, verifies that the service rejects a receipt while the hold is open, and proceeds with receipt recording after authorized clearance.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Stop an unsafe delivery unloading condition' --repeat-each=2 --retries=0
```

The generated service suite contains 87 implemented scenarios and 248 with placeholder steps. All five receiving scenarios now have implemented steps.
Both targeted runs and both 87-case service runs passed with retries disabled. Procurement and service type checks and all 11 procurement package tests passed.

## Scoped Vette review

Approved for recording and enforcing the receiving hold at the service boundary. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Opening a hold and clearing it require distinct permissions. The scenario checks that the person who can place the hold lacks clearance authority and that a blank clearance reference is rejected.
- The order-scoped transaction lock serializes receipt commits with hold placement and clearance. The receipt guard checks for every open hold. The scenario verifies no receipt or stock change before clearance and confirms receiving succeeds afterward.
- The original hazard and procedure reference remain in the record. A guarded update preserves the first clearance, with its reference, actor, and time. The scenario attempts to replace that clearance and verifies the initial reference survives.
- Site personnel supply clearance under their own procedure. This scenario verifies the service gate and its history. Physical unloading controls and verification of site procedure evidence remain outside this scope.
