This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Wyatt setup notes

- Styling is [vanilla-extract](https://vanilla-extract.style) using the white-label theme in `theme/` (see `theme/README.md`). Import it as `@theme/...`. There's no Tailwind or global CSS file.
- `src/app/layout.tsx` imports `layers.css` first, then the base theme, then injects the active tenant's `<style>` in `@layer wy-tenant` plus the pre-paint scheme script.
- The active tenant lives in `src/lib/tenant.ts` (currently `theme/tenants/harbor-pine.json`).
- `next.config.ts` turns on the vanilla-extract plugin's Turbopack mode (`unstable_turbopack: { mode: "auto" }`), because Next 16 builds with Turbopack by default.
- The home page lists the domain areas in `e2e/features/` (one folder of Gherkin specs per area, one file per persona).

## End-to-end tests (Playwright + Cucumber)

Gherkin `.feature` files run on the Playwright test runner through [playwright-bdd](https://vitalets.github.io/playwright-bdd/).

```bash
npx playwright install chromium   # once per machine
npm run test:e2e                  # generate tests from .feature files, then run them all
npm run test:e2e:app              # only e2e/features (app behaviour)
npm run test:e2e:ui               # Playwright UI mode
npm run test:e2e:report           # open the last HTML report
```

- **Two projects.** `app` runs the top-level files in `e2e/features/` (e.g. `app-shell.feature`) and fails if a step is missing. `spec` runs the domain folders, `e2e/features/<domain>/*.feature`, and *skips* any scenario whose steps aren't implemented yet, so the run shows how much of the spec is covered.
- **Steps** go in `e2e/steps/*.steps.ts` and import `Given/When/Then` from `e2e/support/fixtures.ts`. Add page objects as fixtures there.
- Steps match on text, not keyword, so one `Given("I open the home page")` also serves `When I open the home page`.
- Filter with tags: `npx bddgen --tags "@important" && npx playwright test`.
- Reports: Playwright's in `playwright-report/`, Cucumber's in `cucumber-report/index.html`. Generated tests go in `.features-gen/` (gitignored).
- Locally the tests start `npm run dev` (or reuse one already running). With `CI=1` they build and run `npm start`. Set `BASE_URL` to test an already-deployed server instead.
