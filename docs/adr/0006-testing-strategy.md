# 0006 – Testing strategy

Status: Proposed · 2026-10-22

## Decision
- **Unit tests (vitest)** live in each package's `test/` folder and cover domain and application code with in-memory port implementations. They don't use the DB or the browser.
- **Gherkin specs run at the service level by default.** Domain specs in `e2e/features/<domain>/` bind to steps in `e2e/steps/service/`, which call `createWyatt()` in-process against a real Postgres. This tests behaviour without coupling it to screens.
- **UI features run in the browser.** Top-level `e2e/features/*.feature` and scenarios tagged `@ui` bind to `e2e/steps/ui/` and drive the Next app with Playwright.
- Playwright projects: `service` (no browser, specs), `ui` (Desktop Chrome). Unimplemented spec steps keep skipping the scenario (current behaviour) so coverage grows visibly.
- Test data is created through commands (builders in `e2e/support/`), never by inserting rows, so tests exercise the same rules as production.
- Every repository gets a tenant-isolation test (ADR 0003).

## Consequences
- Most scenarios are fast and stable because they don't use a browser. The browser suite stays small.
- The service steps double as executable documentation of the business rules.
