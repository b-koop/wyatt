# Review conflicting schedule assignments

The scenario initially failed at a placeholder. The schedule review now identifies overlapping draft assignments and assignments that conflict with supplied approved time away. The response refers to the original positions in the submitted draft and to the time-away reference.

```sh
pnpm exec bddgen test
pnpm exec playwright test --project=service --grep 'Review conflicting schedule assignments' --repeat-each=2 --retries=0
```

The generated service suite contains 95 implemented scenarios and 240 with placeholder steps.
Both targeted runs and both 95-case service runs passed with retries disabled. Timekeeping and service type checks and all 44 timekeeping package tests passed.

## Scoped Vette review

Approved for reviewing a draft schedule before publication. Reviewed against nivoset/skills Vette at revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`.

- The review requires a dedicated permission. The scenario verifies that publication permission alone does not grant review access.
- The review handles same-worker overlaps across midnight using the existing recurring local schedule inputs. Adjacent shifts that share an endpoint are allowed. The scenario verifies that a different worker's identical hours do not produce a conflict.
- Supplied approved time away covers inclusive calendar dates. The scenario verifies that an overnight shift conflicts with leave beginning on its second day.
- The caller supplies the draft and approved time-away references. The result identifies conflicts without changing or publishing the draft. Authoritative leave lookup, cross-time-zone scheduling, and organization-specific resolution policy require separate coverage.
