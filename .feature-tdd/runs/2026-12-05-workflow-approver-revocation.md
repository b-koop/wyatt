# Do not disclose restricted request information

The scenario initially failed at a placeholder. The approval workflow now checks a current, per-request grant before returning the restricted content. After revocation, the same approver receives a generic explanation and the intake contact.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Do not disclose restricted request information' --repeat-each=2 --retries=0
```

The generated service suite contains 107 implemented scenarios and 228 with placeholder steps.
Both targeted runs and both 107-case service runs passed with retries disabled. The service type check and all 11 workflow package tests passed.

## Scoped Vette review

Approved for revoking restricted information access on a pending business request. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- Managing restricted grants requires an explicit permission. Sensitive reads independently require approval authority, a current assignment, and an active grant scoped to the request and organization.
- The read checks the persisted grant and joins restricted content only for active grants. The scenario reads the real content before revocation, repeats the read as the same approver afterward, and checks that an unassigned approver receives no record.
- The actor and time of grant and revocation are retained. The unavailable response keeps the same generic message and public intake contact regardless of the restricted contents. Grant reissuance and organization-wide role revocation require separate coverage.
