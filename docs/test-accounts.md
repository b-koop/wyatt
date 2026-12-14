# Wyatt test accounts

These temporary identities let you enter the Wyatt shell during local development and browser E2E testing. Each has a distinct role label for UI work. The test session grants no access to workspace services or persisted records.

| Role | Email |
| --- | --- |
| Workspace administrator | `workspace-admin@wyatt.test` |
| HR administrator | `hr-admin@wyatt.test` |
| Line manager | `line-manager@wyatt.test` |
| Employee | `employee@wyatt.test` |
| Contractor | `contractor@wyatt.test` |

## Manual sign-in

Start Wyatt with `WYATT_E2E_TEST_ACCOUNTS=true pnpm dev` and open [the local login page](http://localhost:3000/login). Use your configured port if it differs. Under **Test accounts**, select a role to enter the development dashboard at `/dashboard`. **Sign out** clears the test session and returns you to login. Test sign-in is available only in development on a loopback hostname.

## Browser tests

Run `pnpm exec playwright install chromium` once, then run `pnpm test:e2e:app`. Playwright starts a development server on `http://localhost:3100` with test sign-in enabled. Set `PORT` to use a different port. The UI suite runs without OAuth credentials, PostgreSQL, or Mailpit.

Use this step in a browser feature and substitute the role you want to test.

```gherkin
Given I am signed in with the "Employee" test account
```

Run `pnpm test:e2e:auth` for the real-auth browser scenarios. See the README for the local OAuth and Mailpit setup.
