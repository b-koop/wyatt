// theme.base.css.ts — Wyatt default values. Primitives are a PRIVATE TS object
// (never emitted as CSS vars) so organizations/components can only bind to semantic roles.
// Docs: https://vanilla-extract.style/documentation/global-api/create-global-theme/
import { createGlobalTheme } from '@vanilla-extract/css';
import { theme, a11y } from './layers.css';
import { schemeVars, foundationVars, densityVars } from './theme.contract.css';

const p = {
  gray: { 0: '#ffffff', 50: '#f7f8fa', 100: '#eef0f3', 200: '#dde1e7', 400: '#9aa3b0', 500: '#6b7482', 600: '#4f5866', 700: '#363d48', 800: '#232831', 900: '#15181e', 950: '#0c0e12' },
  forest: { 50: '#f5f7f4', 100: '#eaf3ed', 200: '#dce6df', 500: '#65776d', 600: '#53645b', 700: '#344b40', 900: '#10251f' },
  lavender: { 100: '#eee9fa', 200: '#e2d8f5', 600: '#6e568e', 700: '#5d477b', 800: '#493762' },
  blue: { 100: '#e6efff', 200: '#cfe0ff', 300: '#9cc0ff', 600: '#1f5fd6', 700: '#1a4fb3', 800: '#153f8f' },
  green: { 100: '#e5f6ec', 300: '#8fd6ab', 700: '#16703f', 800: '#0f5530' },
  amber: { 100: '#fff3d6', 300: '#f5c56b', 700: '#8a5a00', 800: '#6b4500' },
  red: { 100: '#fde8e8', 300: '#f3a3a3', 700: '#b42323', 800: '#8f1b1b' },
};

const st = (solid: string, hover: string, subtle: string, border: string, text: string, onSolid = '#ffffff') =>
  ({ solid, solidHover: hover, subtle, border, text, onSolid });

// ---- light (default; :root so first paint is never unstyled) ----
createGlobalTheme(':root', schemeVars, {
  '@layer': theme,
  color: {
    surface: { canvas: p.forest[50], default: p.gray[0], raised: p.gray[0], sunken: p.forest[100], overlay: p.gray[0], inverse: p.forest[900], selected: p.lavender[100] },
    text: { primary: p.forest[900], secondary: p.forest[700], muted: p.forest[600], disabled: p.gray[400], inverse: p.gray[0], link: p.lavender[700], linkHover: p.lavender[800] },
    border: { subtle: p.forest[200], default: p.forest[500], strong: p.forest[600] }, // default/strong >= 3:1 (1.4.11)
    accent: { solid: p.lavender[600], solidHover: p.lavender[700], solidActive: p.lavender[800], subtle: p.lavender[100], subtleHover: p.lavender[200], text: p.lavender[700], onSolid: '#ffffff' },
    success: st(p.green[700], p.green[800], p.green[100], p.green[300], p.green[800]),
    warning: st(p.amber[700], p.amber[800], p.amber[100], p.amber[300], p.amber[800]),
    danger: st(p.red[700], p.red[800], p.red[100], p.red[300], p.red[800]),
    info: st(p.blue[700], p.blue[800], p.blue[100], p.blue[300], p.blue[800]),
    focus: { ring: p.lavender[600], ringOffset: p.gray[0] },
    backdrop: 'rgb(12 14 18 / 0.5)',
  },
  elevation: {
    flat: 'none',
    raised: '0 1px 2px rgb(0 0 0 / 0.08), 0 1px 3px rgb(0 0 0 / 0.06)',
    overlay: '0 4px 12px rgb(0 0 0 / 0.12)',
    modal: '0 12px 32px rgb(0 0 0 / 0.20)',
  },
});

// ---- dark (attribute set pre-paint by the head script / SSR) ----
createGlobalTheme(':root[data-scheme="dark"]', schemeVars, {
  '@layer': theme,
  color: {
    surface: { canvas: p.gray[950], default: p.gray[900], raised: p.gray[800], sunken: p.gray[950], overlay: p.gray[800], inverse: p.gray[50], selected: '#1b2a45' },
    text: { primary: p.gray[50], secondary: p.gray[200], muted: p.gray[400], disabled: p.gray[600], inverse: p.gray[900], link: p.blue[300], linkHover: p.blue[200] },
    border: { subtle: '#2b313b', default: p.gray[500], strong: p.gray[400] },
    accent: { solid: p.blue[300], solidHover: p.blue[200], solidActive: p.blue[100], subtle: '#1b2a45', subtleHover: '#223658', text: p.blue[300], onSolid: p.gray[950] },
    success: st(p.green[300], p.green[100], '#10301f', p.green[700], p.green[300], p.gray[950]),
    warning: st(p.amber[300], p.amber[100], '#352708', p.amber[700], p.amber[300], p.gray[950]),
    danger: st(p.red[300], p.red[100], '#3a1414', p.red[700], p.red[300], p.gray[950]),
    info: st(p.blue[300], p.blue[200], '#1b2a45', p.blue[600], p.blue[300], p.gray[950]),
    focus: { ring: p.blue[300], ringOffset: p.gray[900] },
    backdrop: 'rgb(0 0 0 / 0.65)',
  },
  elevation: { flat: 'none', raised: '0 1px 2px rgb(0 0 0 / 0.5)', overlay: '0 4px 12px rgb(0 0 0 / 0.6)', modal: '0 12px 32px rgb(0 0 0 / 0.7)' },
});

// ---- high contrast: in wy-a11y layer so it beats organization brand colours ----
createGlobalTheme(':root[data-contrast="more"]', schemeVars, {
  '@layer': a11y,
  color: {
    surface: { canvas: '#ffffff', default: '#ffffff', raised: '#ffffff', sunken: '#ffffff', overlay: '#ffffff', inverse: '#000000', selected: '#ffff00' },
    text: { primary: '#000000', secondary: '#000000', muted: '#1a1a1a', disabled: '#4d4d4d', inverse: '#ffffff', link: '#0000c0', linkHover: '#000080' },
    border: { subtle: '#000000', default: '#000000', strong: '#000000' },
    accent: { solid: '#0000c0', solidHover: '#000080', solidActive: '#000060', subtle: '#ffffff', subtleHover: '#e6e6ff', text: '#0000c0', onSolid: '#ffffff' },
    success: st('#005a1f', '#00400f', '#ffffff', '#000000', '#005a1f'),
    warning: st('#6b3a00', '#4d2a00', '#ffffff', '#000000', '#6b3a00'),
    danger: st('#a00000', '#700000', '#ffffff', '#000000', '#a00000'),
    info: st('#0000c0', '#000080', '#ffffff', '#000000', '#0000c0'),
    focus: { ring: '#000000', ringOffset: '#ffff00' },
    backdrop: 'rgb(0 0 0 / 0.8)',
  },
  elevation: { flat: 'none', raised: 'none', overlay: '0 0 0 2px #000000', modal: '0 0 0 3px #000000' },
});
// (A dark+HC variant ':root[data-scheme="dark"][data-contrast="more"]' follows the same shape.)

createGlobalTheme(':root', foundationVars, {
  '@layer': theme,
  font: {
    family: {
      body: 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      heading: 'Inter, system-ui, sans-serif',
      mono: 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace',
      numeric: 'Inter, system-ui, sans-serif', // use with font-variant-numeric: tabular-nums in tables
    },
    size: { xs: '0.75rem', sm: '0.875rem', md: '1rem', lg: '1.125rem', xl: '1.25rem', '2xl': '1.5rem', '3xl': '1.875rem' },
    weight: { regular: '400', medium: '500', semibold: '600', bold: '700' },
    lineHeight: { tight: '1.25', normal: '1.5', relaxed: '1.7' },
  },
  space: { '0': '0', '1': '0.25rem', '2': '0.5rem', '3': '0.75rem', '4': '1rem', '5': '1.25rem', '6': '1.5rem', '8': '2rem', '10': '2.5rem', '12': '3rem', '16': '4rem' },
  radius: { none: '0', sm: '2px', md: '6px', lg: '10px', xl: '12px', pill: '9999px' },
  motion: {
    duration: { instant: '0ms', fast: '120ms', normal: '200ms', slow: '320ms' },
    easing: { standard: 'cubic-bezier(0.2, 0, 0, 1)', enter: 'cubic-bezier(0, 0, 0, 1)', exit: 'cubic-bezier(0.3, 0, 1, 1)' },
  },
  zIndex: { base: '0', dropdown: '1000', sticky: '1100', header: '1200', overlay: '1300', modal: '1400', popover: '1500', toast: '1600', tooltip: '1700' },
});

// Density: comfortable default on :root; compact/touch are attribute-scoped so a
// payroll grid can be compact inside a comfortable page.
const density = (controlHeight: string, controlPaddingX: string, controlGap: string, rowHeight: string,
  cellPaddingX: string, cellPaddingY: string, stackGap: string, hitTarget: string) =>
  ({ density: { controlHeight, controlPaddingX, controlGap, rowHeight, cellPaddingX, cellPaddingY, stackGap, hitTarget } });

createGlobalTheme(':root', densityVars, { '@layer': theme, ...density('2.5rem', '1rem', '0.5rem', '2.75rem', '0.75rem', '0.5rem', '1rem', '2.75rem') });
createGlobalTheme('[data-density="compact"]', densityVars, { '@layer': theme, ...density('2rem', '0.75rem', '0.375rem', '2rem', '0.5rem', '0.25rem', '0.75rem', '1.5rem') });
createGlobalTheme('[data-density="touch"]', densityVars, { '@layer': theme, ...density('3rem', '1.25rem', '0.75rem', '3.5rem', '1rem', '0.75rem', '1.25rem', '3rem') });
