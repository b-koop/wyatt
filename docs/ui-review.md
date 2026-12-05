# Wyatt UI review

Use the Wyatt public site as the brand reference for the signed-in product. Keep its typography, teal action styles, light surfaces, generous spacing, and plain-language headings. The ERP Decision Studio suggests useful workspace patterns such as clear section navigation, status with supporting evidence, and a visible next action. Apply those patterns through Wyatt's existing components and semantic tokens.

## Review assignments

| Reviewer | Scope | Evidence to record |
| --- | --- | --- |
| Visual design | Brand continuity, hierarchy, spacing, location within the workspace, action priority, and layout at desktop and narrow widths | Screenshots for the same route and state at desktop, tablet, and mobile widths. Include loading, empty, error, success, and permission-limited states when they are part of the scenario. |
| Accessibility | Keyboard interaction, visible focus, landmarks, headings, control names, form errors, contrast, zoom and reflow, reduced motion, and assistive technology | A keyboard walkthrough, measured contrast for affected colors, screenshots at 320 CSS pixels, and screen-reader observations for high-impact controls and status changes. Record any checks that could not be performed. |

Review the same commit and test role. For each finding, record the route, viewport, steps, expected and observed behavior, severity, and a screenshot or source reference. Have the reviewer reproduce the original finding on the proposed fix.

## Application boundary

Business operations and permission checks remain in `packages/modules` behind `@wyatt/service`. The server-only adapter in `apps/web/src/server/wyatt.ts` calls the service. Server routes and actions map its results to view data, and shared components in `packages/ui` render it. The dependency check in `scripts/check-boundaries.mjs` checks for client imports that reach the service or domain modules.

For a new workflow, verify the service scenario, connect its ordinary web entry point, and review the rendered states using the applicable E2E account. The interface should reflect service decisions about permissions, availability, and workflow status.

## First-pass findings

1. **Public home** renders the intended marketing style, with a clear primary action and a simple hierarchy. Keyboard focus starts at the wordmark. Add a skip-to-main link consistent with the product page. Review the public Tracking link for audience fit because it leads to the feature catalog.
2. **Product overview** retains the public Wyatt style while adding a deeper page structure. The skip link moves focus to the main content. Preserve that behavior when bringing more detailed content into the workspace.
3. **Account entry** renders the provider choices. The client-handled controls stayed disabled in the preview, while the server-rendered workspace administrator test account could sign in. The visible heading says “Create a Wyatt account” even when arriving from “Sign in.” Clarify the account entry path and give failures a clear retry target. At 320 CSS pixels the test account controls wrap with little separation.
4. **Workspace dashboard** renders the test session, feature catalog, and generic demo controls. Use a task-focused workspace page as the first design slice. The Decision Studio’s overview provides a reference for navigation and evidence cards. Demo buttons with no action should stay out of the task flow.

## Review evidence

- Chromium rendered the public home, product overview, and account entry at 1165, 390, and 320 CSS pixels without horizontal page overflow. Keyboard activation of the product skip link moved focus to the main content.
- The public home’s primary action measured 6.10:1 text contrast in light mode and 9.14:1 in dark mode, with a 56-pixel height at 390 CSS pixels.
- The workspace administrator test account reached the test dashboard. The Decision Studio comparison used a local rendering of the saved project source because the hosted URL could not load in the review browser.
- The dependency boundary check and workflow type check passed. All 11 workflow tests passed, and the 276 runnable service scenarios passed twice with retries disabled after the web startup fix.

Manual screen-reader testing, full contrast verification, and a working social sign-in flow in this preview remain open.
