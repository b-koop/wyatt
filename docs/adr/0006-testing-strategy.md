# 0006 – Testing strategy

Status: Accepted · 2026-10-23

## Decision
- Unit tests (vitest) live in each package's `test/` folder and cover domain/application code with in-memory ports, without DB or browser.
- Domain Gherkin specs run against `createWyatt()` in-process with real PostgreSQL in the Playwright BDD `service` project. It has no browser or `webServer`; `missingSteps: "skip-scenario"` keeps unimplemented scenarios visible without creating placeholder steps.
- Top-level/UI Gherkin features run in the `ui` project against the web server and browser. UI steps live in `e2e/steps/ui/`; service steps live in `e2e/steps/service/`; reusable fixtures remain in `e2e/support/`.
- Test data is created through commands/builders, not direct row insertion, except database/RLS integration tests that explicitly test persistence policy.
- Database isolation/catalog tests use `wyatt_app`, not a superuser or table owner.

## Consequences
- Most domain behavior is tested without browser coupling; browser coverage remains focused on visible flows and rendering.
- Service steps are executable documentation of business behavior.
