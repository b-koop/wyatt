# Wyatt theme — @vanilla-extract/css

White-label theming for Wyatt ERP. Components read only semantic `--wy-*` tokens; tenants change tokens, never components.

## Files

| File | What it does |
|---|---|
| `layers.css.ts` | Fixes cascade-layer order. **Import first** in the app entry. |
| `theme.contract.css.ts` | Public token contract (`createGlobalThemeContract`, `--wy-` names): `schemeVars`, `foundationVars`, `densityVars`, merged as `vars`. |
| `theme.base.css.ts` | Wyatt defaults: light on `:root`, dark on `[data-scheme="dark"]`, high contrast on `[data-contrast="more"]` (in `wy-a11y`), density on `[data-density="compact" \| "touch"]`. Raw palette stays private. |
| `button.css.ts` | Reference component: `recipe()` in `wy-components`, with per-instance hooks (`buttonVars.bg/fg/border/radius`) read through `fallbackVar`. |
| `tenant.ts` | `compileTenant(json)` validates and derives tenant tokens with WCAG contrast checks; `tenantCss()` gives the SSR `<style>` in `wy-tenant`; `tenantInlineVars()` scopes a theme to one element; `prePaintScript` sets scheme/contrast before first paint. |
| `tenants/harbor-pine.json` | The example tenant used on the design canvas. |

## Layer order (lowest → highest)

`wy-reset` < `wy-theme` < `wy-tenant` < `wy-a11y` < `wy-components` < `wy-utilities` < `wy-overrides` < unlayered CSS < inline style

## Three ways to override, without forking

1. **Tenant JSON** — brand seed, fonts, radius preset, density, logo, terminology. Compiled and contrast-checked on save and on load.
2. **Component hooks** — set `buttonVars.radius` (etc.) on the element via a `vars` block or `assignInlineVars`.
3. **Class override** — pass `className`; put its styles in the `wy-overrides` layer (or leave them unlayered). It wins by layer, not specificity.

## Rules

- Status colours (success / warning / danger / info) are not tenant-overridable.
- Surface overrides that drop body text below 7:1 are rejected.
- Logos and words go through React context and i18n, not CSS.
- Inline vars beat every layer, including high contrast — use `tenantInlineVars(c, scheme, 'more')` to skip colours when the user wants more contrast.
- Font family names are always quoted when emitted (unquoted names containing digits, e.g. `Source Sans 3`, are invalid CSS).

## Verified

`tsc --strict` passes; an esbuild build with `@vanilla-extract/esbuild-plugin` emits the expected `@layer` order; `compileTenant(harbor-pine.json)` passes every contrast check (accent text 6.10:1 light, 8.41:1 dark).

Browser floor for CSS `@layer` (no polyfill): roughly Chromium 99, Safari 15.4, Firefox 97.
