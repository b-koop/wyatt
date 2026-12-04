# Expanded real-auth acceptance runs

December 4, 2026. The focused AUTH-012 and AUTH-013 selector initially found zero tests. Both accepted scenarios were missing from the integration project.

| Scenario | Run 1 | Run 2 |
| --- | --- | --- |
| AUTH-012 | Passed | Passed |
| AUTH-013 | Passed | Passed |
| AUTH-014 | Passed | Passed |
| AUTH-017 | Passed | Passed |
| AUTH-022 | Passed | Passed |
| Entire auth-integration project | 5 passed in 15.4 s | 5 passed in 12.7 s |

Both runs used two Chromium workers with retries disabled and zero skips, on the same application, database, browser and local OAuth setup described in the [earlier auth run](2026-12-04-auth.md). The generator and runner commands are identical. AUTH-012 checks the real session's account ID and email after Discord sign-up, using the prior GitHub account as the comparison. AUTH-013 exercises both organization setup choices after sign-up.

A scoped nivoset/skills vette review found the coverage gap resolved. The tests use fresh personas for the two added scenarios, confirm the resulting browser or session state, and clean up those personas through the existing fixture. AUTH-022 still uses the reusable local development account. The repository-wide service gate remains open.
