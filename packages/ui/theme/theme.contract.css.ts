// theme.contract.css.ts — the PUBLIC token contract (semantic tier only).
// Global contract => stable, documented names (--wy-color-surface-default) that
// integrators, designers, emails/PDF renderers and the SSR organization <style> can target.
// Docs: https://vanilla-extract.style/documentation/global-api/create-global-theme-contract/
import { createGlobalThemeContract } from '@vanilla-extract/css';

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
const name = (_v: string | null, path: string[]) => `wy-${path.map(kebab).join('-')}`;

const status = { solid: null, solidHover: null, subtle: null, border: null, text: null, onSolid: null };

/** Scheme-dependent tokens: redefined by light / dark / high-contrast. */
export const schemeVars = createGlobalThemeContract(
  {
    color: {
      surface: { canvas: null, default: null, raised: null, sunken: null, overlay: null, inverse: null, selected: null },
      text: { primary: null, secondary: null, muted: null, disabled: null, inverse: null, link: null, linkHover: null },
      border: { subtle: null, default: null, strong: null },
      accent: { solid: null, solidHover: null, solidActive: null, subtle: null, subtleHover: null, text: null, onSolid: null },
      success: status,
      warning: status,
      danger: status,
      info: status,
      focus: { ring: null, ringOffset: null },
      backdrop: null,
    },
    elevation: { flat: null, raised: null, overlay: null, modal: null },
  },
  name,
);

/** Scheme-independent foundations. */
export const foundationVars = createGlobalThemeContract(
  {
    font: {
      family: { body: null, heading: null, mono: null, numeric: null },
      size: { xs: null, sm: null, md: null, lg: null, xl: null, '2xl': null, '3xl': null },
      weight: { regular: null, medium: null, semibold: null, bold: null },
      lineHeight: { tight: null, normal: null, relaxed: null },
    },
    space: { '0': null, '1': null, '2': null, '3': null, '4': null, '5': null, '6': null, '8': null, '10': null, '12': null, '16': null },
    radius: { none: null, sm: null, md: null, lg: null, xl: null, pill: null },
    motion: {
      duration: { instant: null, fast: null, normal: null, slow: null },
      easing: { standard: null, enter: null, exit: null },
    },
    zIndex: { base: null, dropdown: null, sticky: null, header: null, overlay: null, modal: null, popover: null, toast: null, tooltip: null },
  },
  name,
);

/** Density: swapped per persona/screen (compact tables vs touch). */
export const densityVars = createGlobalThemeContract(
  {
    density: {
      controlHeight: null, controlPaddingX: null, controlGap: null,
      rowHeight: null, cellPaddingX: null, cellPaddingY: null,
      stackGap: null, hitTarget: null,
    },
  },
  name,
);

export const vars = { ...schemeVars, ...foundationVars, ...densityVars };
