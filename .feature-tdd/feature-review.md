# Feature review — real-auth browser lane

## Review scope
AUTH-014 and AUTH-017, their `@auth-integration` selection, local OAuth/Mailpit boundaries, Playwright project, and developer command. No production authentication behavior or all-auth-scenario coverage was added.

## Obligations and expected evidence

- Unique stable scenario IDs: AUTH-014 and AUTH-017 in `e2e/features/login.feature`.
- Known selector tag: `@auth-integration`, selected by the dedicated Playwright project; default `ui` project remains separately filtered.
- No live identity or email account: local development OAuth and Mailpit are the only declared external substitutes.
- Runtime proof: both scenarios complete through real Better Auth callback/session/database behavior and their user-visible outcomes.
- Safety: development OAuth stays disabled in production per ADR 0010.
- Reproducibility: README and `pnpm test:e2e:auth` document local dependencies and exact selectors.

## Findings

### FTR-001 — auth browser journey blocked by the existing development server
- **Severity:** blocking
- **Status:** resolved
- **Evidence:** AUTH-014 and AUTH-017 each passed independently on the test-owned server at `http://auth.localtest.me:3101`, then both passed together with `pnpm test:e2e:auth`. The test server used the required auth environment and isolated Next output directory `.next-auth-integration-bdd`; the selected scenarios completed with real Better Auth and PostgreSQL, using local OAuth and Mailpit in place of external providers.
- **Owner:** repository owner
- **Re-entry condition:** none; both selected scenarios pass in the isolated real-auth lane.

## Validation results

- Scenario IDs and tags are unique for this lane; both scenario tags are present in the feature file.
- The generator and auth project selector produce exactly two selected tests.
- Execution ordering has two independent nodes and no edges; no cycle exists.
- Bidirectional traceability is recorded in `traceability.yaml`.
- Runtime requirement is met: AUTH-014 and AUTH-017 pass individually and together using real Better Auth callbacks, sessions, and PostgreSQL.

## Disposition

**Overall state: complete.** Both selected real-auth browser scenarios pass on the test-owned server with isolated Next output.