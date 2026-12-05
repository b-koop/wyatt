# Unified Playwright runner and public user journeys

`pnpm test:e2e:ui` opens the browser, real-auth, and service projects together. `pnpm test:e2e --list` lists the cases without starting infrastructure. A normal run loads the same local database and Mailpit configuration as development, initializes PostgreSQL before the fixtures start, records browser videos, and retains failure traces. In this workspace the run used the documented existing-server options for the browser and real-auth web servers.

The public home and test-account dashboard use customer-facing navigation and account content. The browser cases exercise mobile navigation, product exploration into workspace entry, theme behavior, all five test-account roles, session persistence on reload, and sign-out. Real auth starts from the public home. The sign-out journey first found that Better Auth returned success but the browser stayed on Connected Accounts. After the fix, the journey returned to the public home and verified the session was cleared.

## Scoped Vette review

Approved in self-review using nivoset/skills Vette revision `77790f3bb6eb384feaaef059bc1ef3c4a5e6e8e2`. The review covered public navigation, authentication state, and runner setup. The two browser servers use different origins and isolate test-account and mocked-auth settings from real auth. The new sign-out navigation runs only after the authentication client reports success and leads to the same-origin home page. The service runner uses the app account for tests and the owner account only for migration and fixture setup.

The combined run passed all seven real-auth journeys and the 14 changed browser cases. The two mocked login cases separately passed twice with retries disabled using the default `localhost` hostname. Web lint, web type checks, and auth-adapter type checks passed.

A combined run discovered 373 cases across the three projects. The service project passed 298, failed 37 placeholder-backed cases, and skipped 13 drafts. All seven real-auth cases passed. The browser project passed 14, failed the two contractor reminder placeholders, and exposed a hostname-dependent failure in both mocked login cases when using the container's numeric IP. A subsequent unified run on `localhost` passed all ten focused executions with retries disabled, including both mocked login cases, product navigation, real sign-out, and service scope-change review. Web type checks passed with a clean TypeScript compile.

The full browser and real-auth run on `localhost` passed 23 of 25 cases. The two failures were the expected contractor reminder placeholders. The combined run also exposed an implemented contractor onboarding scenario whose steps were stored in the placeholder file. Moving those unchanged definitions into the implemented service suite brought the service selector to 298 runnable cases, 37 placeholders, and 13 drafts.

Two consecutive corrected service regression runs each passed all 298 runnable cases with retries disabled.

The subsequent hosted run passed build and unit tests, 298 service cases, and 16 browser cases. The two hosted browser failures were the contractor reminder placeholders. [Playwright reports, traces, and browser videos](https://github.com/nivoset/wyatt/actions/runs/47540060604/artifacts/15941242557)
