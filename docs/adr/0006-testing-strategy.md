# 0006 – Testing strategy

Status: Accepted · 2026-10-23

## Decision
- Pure unit tests live in each package's `test/` folder, use Node's built-in test runner, and cover domain/application code with in-memory ports. PostgreSQL integration tests use the same package test scripts and require role-specific database URLs; missing URLs fail the test instead of skipping it.
- Domain Gherkin specs run against `createWyatt()` in-process with real PostgreSQL in the Playwright BDD `service` project. It has no browser or `webServer`. Missing steps are errors, not skipped scenarios; implement accepted behavior or explicitly select a narrower test command.
- Top-level/UI Gherkin features run in the `ui` project against the web server and browser. UI steps live in `e2e/steps/ui/`; service steps live in `e2e/steps/service/`; reusable fixtures remain in `e2e/support/`. Both projects fail generation on missing steps, and `forbidOnly` is unconditional.
- Test data is created through commands/builders, not direct row insertion, except database/RLS integration tests that explicitly test persistence policy.
- Database isolation/catalog tests use `wyatt_app`, not a superuser or table owner.

## Consequences
- Most domain behavior is tested without browser coupling; browser coverage remains focused on visible flows and rendering.
- Service steps are executable documentation of business behavior.
