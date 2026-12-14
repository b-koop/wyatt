# Submit a request with the information needed for a decision

The scenario initially failed at a placeholder. A worker now submits a business request with supporting information. The receipt shows the saved request and the organization-configured owner of the next step.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Submit a request with the information needed for a decision' --repeat-each=2 --retries=0
```

The generated service suite contains 103 implemented scenarios and 232 with placeholder steps.
Both targeted runs and both 103-case service runs passed with retries disabled. The service type check and all 11 workflow package tests passed. The workflow package has no local tsconfig, so its standalone typecheck uses the repository configuration and reports repository-wide TypeScript errors.

## Scoped Vette review

Approved for business request intake and requester-only receipt reading. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The organization configures the receiving area and its intake owner. The tenant-scoped foreign key requires a configured route, and the scenario rejects both an unconfigured area and missing supporting information.
- The receipt reads only the requester's own record. The scenario verifies that another worker with receipt-read permission receives no record.
- The request reference is unique for a requester within the organization. The scenario checks that a repeated submission cannot replace the original supporting information.
- This scenario covers receipt and identification of the intake owner. Decision tracking and requester-visible information requests require separate coverage.
