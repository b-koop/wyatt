// layers.css.ts — MUST be the first .css.ts imported by the app entry so the
// layer order statement is emitted before any layered rule.
// Docs: https://vanilla-extract.style/documentation/global-api/global-layer/
//       https://vanilla-extract.style/documentation/api/layer/
import { globalLayer } from '@vanilla-extract/css';

// Earlier = lower precedence. Unlayered CSS (integrator escape hatch) beats ALL of these.
export const reset = globalLayer('wy-reset');
export const theme = globalLayer('wy-theme'); //   base light/dark token values
export const organization = globalLayer('wy-organization'); //  organization token values (SSR <style>)
export const a11y = globalLayer('wy-a11y'); //     high-contrast token values: beat organization
export const components = globalLayer('wy-components'); // recipes
export const utilities = globalLayer('wy-utilities'); //   sprinkles
export const overrides = globalLayer('wy-overrides'); //   sanctioned integrator overrides
