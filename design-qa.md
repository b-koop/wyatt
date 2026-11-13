# Public home design QA

## Reference and capture

- Selected concept: `/Users/benjaminkoop/.codex/generated_images/01a1d299-1f06-7c02-a606-2b36387086ba/exec-2d858fdf-5901-4be5-89d8-fedff9ee4b1a.png` (concept 1).
- Desktop implementation: [`wyatt-public-home-final.png`](./wyatt-public-home-final.png), full page, 1440 × 1104 px, captured from the production build at a 1440 × 1024 CSS viewport.
- Mobile implementation: [`wyatt-public-home-mobile-final.png`](./wyatt-public-home-mobile-final.png), full page, captured at a 390 × 844 CSS viewport.
- State: public home, no signed-in session, local auth mock enabled. The screenshots contain no real account data.

## Visual review

- **Structure and hierarchy:** The Wyatt wordmark, hero headline, supporting copy, primary and secondary actions, product areas, and customization entry point appear in the same order as the selected concept.
- **Typography and spacing:** The headline is the strongest element, with readable supporting text and consistent card spacing at both widths.
- **Color and contrast:** The local preview has the Harbor & Pine organization accent, so buttons and line icons render teal. The selected concept uses blue. The page background, borders, text hierarchy, and contrast remain aligned with the reference.
- **Artwork:** The pale blue artwork keeps the reference’s soft, abstract treatment on the hero’s right side. Its curves are more ring-like and cropped than the selected reference.
- **Cards and details:** People, Work, and Operations include simple line icons and descriptions. The cards stack on mobile; all content remains readable.
- **Responsive behavior:** Tracking, Customization, and Sign in remain visible in mobile navigation at 390 px. At 320 px they wrap onto their own row. Both widths have no horizontal overflow, and the home and nav links have 44 px tap targets.
- **Keyboard access:** The home, Tracking, Customization, and Sign in links are reachable in order. Keyboard focus displays a visible 3 px outline.
- **Link contrast:** The Harbor & Pine preview colors have contrast ratios of 16.32:1 for dark text, 5.60:1 for the teal text link, and 6.10:1 for white text on the teal primary button.
- **Primary links:** Tracking opens `/tracking`; Explore product areas opens `/tracking`; Create a workspace opens the local sign-in route with a return path to organization setup; Sign in opens `/login`; Customization moves to its section. The sign-in routes display local test providers only; no external provider was invoked.
- **Tracking return:** `/tracking` now has a labeled “Back to public home” link, which returns to the public homepage.

## Findings and result

- P3 visual difference: the hero artwork’s curve shape and crop are less like the reference. The organization theme also supplies teal where the reference image uses blue; this is expected tenant customization.
- No P0–P2 design issues found in the reviewed desktop and mobile views.
- **Final result: passed.**

## Verification

- Focused `@app_shell` browser scenarios: 11 passed against the local preview. They cover public links, local account entry, tracking navigation and return, customization anchor, and 320 px/390 px mobile access.
- Web lint: passed.
- Production build: passed with local database/auth settings.
- Browser console: no public home page errors observed. The production preview must not set `WYATT_AUTH_DEV_PROVIDER=true`; the interactive local preview uses `next dev` with auth mocks.
