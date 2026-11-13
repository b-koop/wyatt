# Public home design QA

## Reference and capture

- Selected concept: `/Users/benjaminkoop/.codex/generated_images/01a1d299-1f06-7c02-a606-2b36387086ba/exec-2d858fdf-5901-4be5-89d8-fedff9ee4b1a.png` (concept 1).
- Desktop implementation: [`wyatt-public-home-final.png`](./wyatt-public-home-final.png), full page, 1440 × 1104 px, captured from the production build at a 1440 × 1024 CSS viewport.
- Mobile implementation: [`wyatt-public-home-mobile-final.png`](./wyatt-public-home-mobile-final.png), full page, 390 × 1384 px, captured at a 390 × 844 CSS viewport.
- State: public home, no signed-in session, local auth mock enabled. The screenshots contain no real account data.

## Visual review

- **Structure and hierarchy:** The Wyatt wordmark, hero headline, supporting copy, primary and secondary actions, product areas, and customization entry point appear in the same order as the selected concept.
- **Typography and spacing:** The headline is the strongest element, with readable supporting text and consistent card spacing at both widths.
- **Color and contrast:** The local preview has the Harbor & Pine organization accent, so buttons and line icons render teal. The selected concept uses blue. The page background, borders, text hierarchy, and contrast remain aligned with the reference.
- **Artwork:** The pale blue artwork keeps the reference’s soft, abstract treatment on the hero’s right side. Its curves are more ring-like and cropped than the selected reference.
- **Cards and details:** People, Work, and Operations include simple line icons and descriptions. The cards stack on mobile; all content remains readable.
- **Responsive behavior:** Mobile navigation keeps the wordmark and sign-in action visible. The page has no horizontal overflow at 390 px (`documentWidth` equals `viewportWidth`).
- **Primary links:** Tracking opens `/tracking`; Create a workspace opens the local sign-in route with a return path to organization setup; sign-in opens `/login`; Customization moves to the customization section.

## Findings and result

- P3 visual difference: the hero artwork’s curve shape and crop are less like the reference. The organization theme also supplies teal where the reference image uses blue; this is expected tenant customization.
- No P0–P2 design issues found in the reviewed desktop and mobile views.
- **Final result: passed.**

## Verification

- Focused `@app_shell` browser scenarios: 4 passed against the local production preview.
- Web lint: passed.
- Production build: passed with local database/auth settings.
- Browser console: no errors observed on the public home page.
