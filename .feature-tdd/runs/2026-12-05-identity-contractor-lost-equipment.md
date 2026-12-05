# Report lost assigned equipment

The scenario originally failed with `Needs implementation`. A contractor can report a loss and see the incident status and configured support owner. An authorized assessor can record exposed access and information categories in the same assessment.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Report lost assigned equipment' --repeat-each=2 --retries=0
pnpm --filter @wyatt/access typecheck
pnpm --filter @wyatt/service exec tsc --noEmit
pnpm --filter @wyatt/access test
```

Both focused runs passed. Two consecutive service runs with retries disabled each passed all 207 implemented scenarios. Both package type checks and the access integration test passed. Generation counted 128 of 335 scenarios with placeholder steps, down from 129.

## Scoped Vette review

Approved in a self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. The review covers the existing lost-device flow, support owner visibility, and exposure assessment.

- Reporting and owner-facing reads remain tied to the device assignee and incident reporter within the organization. The contractor sees the configured support owner and status. Acceptance verifies another account cannot read that status.
- The assessor requires the existing response permission, and the selected entitlements must appear in the contractor's active access. Acceptance checks unauthorized assessment, an unassigned entitlement, and an assessor in another organization.
- Access and information categories are recorded together under the existing one-time assessment lock. The contractor's status view omits the assessment details. Nullable additions preserve the response shape for prior device and incident records.
