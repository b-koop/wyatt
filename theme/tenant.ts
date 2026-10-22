// tenant.ts — runtime tenant theming from API JSON (no rebuild per tenant).
// Two outputs from ONE validated object:
//   tenantCss()        -> SSR <style> in @layer wy-tenant (covers light + dark, no flash)
//   tenantInlineVars() -> assignInlineVars map for scoped roots (portals, theme editor preview)
// Docs: https://vanilla-extract.style/documentation/packages/dynamic/
import { assignInlineVars } from '@vanilla-extract/dynamic';
import { vars } from './theme.contract.css';
import { tenant as tenantLayer } from './layers.css';

// ---------- JSON shape (mirror as JSON Schema for the admin API) ----------
export type Hex = `#${string}`; // validated as /^#[0-9a-f]{6}$/i
export interface TenantThemeJson {
  schemaVersion: 1;
  tenantId: string;
  brand: {
    primary: Hex; //            required seed; everything accent/focus/link derives from it
    primaryDark?: Hex; //       optional dark-scheme seed (else derived)
    neutralTint?: Hex; //       optional: tints surfaces (<= 4% mix) — keeps text contrast intact
  };
  typography?: {
    bodyFamily?: string; //     allowlisted family names OR tenant font registered below
    headingFamily?: string;
    fontFaces?: { family: string; src: string /* https URL on tenant CDN */; weight?: string }[];
    scale?: 'default' | 'large'; // large = +12.5% for frontline/mobile portals
  };
  shape?: { radius?: 'sharp' | 'default' | 'rounded' | 'pill' };
  density?: { default?: 'compact' | 'comfortable' | 'touch' };
  assets?: { logo: string; logoDark?: string; wordmark?: string; favicon?: string; alt: string }; // React context, not CSS
  terminology?: Record<string, string>; // i18n message-id overrides, e.g. { "nav.employees": "Team members" }
  /** Expert escape hatch: direct semantic token overrides, still contrast-checked. */
  tokens?: { light?: Partial<Record<TokenPath, Hex>>; dark?: Partial<Record<TokenPath, Hex>> };
}
type TokenPath = 'color.surface.canvas' | 'color.surface.default' | 'color.accent.solid' | 'color.accent.text'
  | 'color.text.link' | 'color.focus.ring' | 'color.border.default';

// ---------- WCAG 2.1 contrast ----------
const HEX = /^#[0-9a-f]{6}$/i;
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c: number[]) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const lum = (h: string) => {
  const [r, g, b] = rgb(h).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const mix = (a: string, b: string, t: number) => { const A = rgb(a), B = rgb(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
/** Walk `c` toward `toward` until it meets `min` against `bg`; returns the nearest passing colour. */
const ensure = (c: string, bg: string, min: number, toward: string) => {
  for (let t = 0; t <= 1.0001; t += 0.04) { const x = mix(c, toward, t); if (contrast(x, bg) >= min) return x; }
  return toward;
};

export interface Finding { token: string; against: string; ratio: number; min: number; action: 'ok' | 'adjusted' | 'rejected' }

// Base surfaces the derivation is checked against (must match theme.base.css.ts).
const BASE = {
  light: { surface: '#ffffff', canvas: '#f7f8fa', sunken: '#eef0f3', ink: '#000000' },
  dark: { surface: '#15181e', canvas: '#0c0e12', sunken: '#0c0e12', ink: '#ffffff' },
} as const;

type Scheme = keyof typeof BASE;
type Resolved = Record<string, string>; // contract var reference -> value

function deriveScheme(t: TenantThemeJson, scheme: Scheme, findings: Finding[]): Resolved {
  const b = BASE[scheme];
  const away = b.ink; //                         direction that increases contrast vs surfaces
  const seed = scheme === 'dark' ? (t.brand.primaryDark ?? mix(t.brand.primary, '#ffffff', 0.35)) : t.brand.primary;
  const over = t.tokens?.[scheme] ?? {};
  const surface = over['color.surface.default'] ?? b.surface;
  const canvas = over['color.surface.canvas'] ?? (t.brand.neutralTint ? mix(b.canvas, t.brand.neutralTint, 0.04) : b.canvas);

  const check = (token: string, fg: string, bg: string, min: number, fixToward: string): string => {
    const r = contrast(fg, bg);
    if (r >= min) { findings.push({ token, against: bg, ratio: r, min, action: 'ok' }); return fg; }
    const fixed = ensure(fg, bg, min, fixToward);
    findings.push({ token, against: bg, ratio: contrast(fixed, bg), min, action: 'adjusted' });
    return fixed;
  };

  // accent.solid + onSolid: pick the better of white/near-black, then nudge the fill if neither reaches 4.5:1 (1.4.3)
  let solid = over['color.accent.solid'] ?? seed;
  const onSolid = contrast('#ffffff', solid) >= contrast('#0c0e12', solid) ? '#ffffff' : '#0c0e12';
  solid = check('color.accent.solid', solid, onSolid, 4.5, onSolid === '#ffffff' ? '#000000' : '#ffffff');
  // re-express: we checked solid vs onSolid symmetrically, so the pair now passes
  const hoverDir = onSolid === '#ffffff' ? '#000000' : '#ffffff';

  // text-like tokens must pass on BOTH surface.default and surface.canvas
  const onBoth = (tok: string, fg: string) => check(tok + '@canvas', check(tok, fg, surface, 4.5, away), canvas, 4.5, away);
  const accentText = onBoth('color.accent.text', over['color.accent.text'] ?? solid);
  const link = onBoth('color.text.link', over['color.text.link'] ?? accentText);
  const ring = check('color.focus.ring', over['color.focus.ring'] ?? solid, surface, 3, away); // 1.4.11 non-text
  const border = over['color.border.default'] ? check('color.border.default', over['color.border.default'], surface, 3, away) : undefined;
  if (over['color.surface.default'] || over['color.surface.canvas']) {
    // surfaces are overridable only if body text still passes; otherwise reject the override outright
    for (const [tok, bg] of [['color.surface.default', surface], ['color.surface.canvas', canvas]] as const) {
      const r = contrast(scheme === 'dark' ? '#eef0f3' : '#15181e', bg);
      if (r < 7) findings.push({ token: tok, against: 'color.text.primary', ratio: r, min: 7, action: 'rejected' });
    }
  }

  const c = vars.color;
  const out: Resolved = {
    [c.accent.solid]: solid,
    [c.accent.solidHover]: mix(solid, hoverDir, 0.12),
    [c.accent.solidActive]: mix(solid, hoverDir, 0.24),
    [c.accent.onSolid]: onSolid,
    [c.accent.subtle]: mix(solid, surface, scheme === 'dark' ? 0.8 : 0.9),
    [c.accent.subtleHover]: mix(solid, surface, scheme === 'dark' ? 0.7 : 0.82),
    [c.accent.text]: accentText,
    [c.text.link]: link,
    [c.text.linkHover]: mix(link, away, 0.2),
    [c.focus.ring]: ring,
    [c.surface.selected]: mix(solid, surface, scheme === 'dark' ? 0.78 : 0.9),
    [c.surface.canvas]: canvas,
  };
  if (over['color.surface.default']) out[c.surface.default] = surface;
  if (border) out[c.border.default] = border;
  return out;
}

const FAMILY = /^[\w\s-]{1,80}$/; // a single family name; blocks ; { } quotes url( etc. => no CSS injection
/** Always quote: unquoted names containing digits (e.g. Source Sans 3) are invalid CSS and silently ignored. */
const q = (f: string) => `"${f.trim()}"`;
const RADIUS = { sharp: ['0', '0', '2px', '4px'], default: null, rounded: ['4px', '8px', '14px', '20px'], pill: ['6px', '10px', '16px', '20px'] } as const;

export interface CompiledTenant { light: Resolved; dark: Resolved; shared: Resolved; findings: Finding[]; ok: boolean }

/** Validate + derive. Call at SAVE time in the admin API (reject if !ok) and again at LOAD time (defence in depth). */
export function compileTenant(t: TenantThemeJson): CompiledTenant {
  const findings: Finding[] = [];
  const hexes = [t.brand.primary, t.brand.primaryDark, t.brand.neutralTint,
    ...Object.values(t.tokens?.light ?? {}), ...Object.values(t.tokens?.dark ?? {})].filter(Boolean) as string[];
  const badHex = hexes.find((h) => !HEX.test(h));
  if (t.schemaVersion !== 1 || badHex) throw new Error(`Invalid tenant theme ${t.tenantId}: ${badHex ?? 'schemaVersion'}`);

  const shared: Resolved = {};
  const ty = t.typography ?? {};
  if (ty.bodyFamily && FAMILY.test(ty.bodyFamily)) shared[vars.font.family.body] = `${q(ty.bodyFamily)}, system-ui, sans-serif`;
  if (ty.headingFamily && FAMILY.test(ty.headingFamily)) shared[vars.font.family.heading] = `${q(ty.headingFamily)}, system-ui, sans-serif`;
  if (ty.scale === 'large') Object.assign(shared, {
    [vars.font.size.sm]: '1rem', [vars.font.size.md]: '1.125rem', [vars.font.size.lg]: '1.25rem',
  });
  const r = t.shape?.radius && RADIUS[t.shape.radius];
  if (r) Object.assign(shared, { [vars.radius.sm]: r[0], [vars.radius.md]: r[1], [vars.radius.lg]: r[2], [vars.radius.xl]: r[3] });

  const light = deriveScheme(t, 'light', findings);
  const dark = deriveScheme(t, 'dark', findings);
  return { light, dark, shared, findings, ok: !findings.some((f) => f.action === 'rejected') };
}

// ---------- outputs ----------
const prop = (ref: string) => ref.replace(/^var\((--[^,)]+).*$/, '$1'); // 'var(--wy-x)' -> '--wy-x'
const decls = (m: Resolved) => Object.entries(m).map(([k, v]) => `${prop(k)}:${v}`).join(';');

/** SSR: render inside <head> AFTER the app stylesheet link. Layer order is already fixed by layers.css.ts. */
export function tenantCss(c: CompiledTenant): string {
  return `@layer ${tenantLayer}{:root{${decls({ ...c.shared, ...c.light })}}:root[data-scheme="dark"]{${decls(c.dark)}}}`;
}

/**
 * Scoped/runtime: e.g. a supplier-portal widget embedded in another page, or the live theme editor.
 * NOTE inline vars beat every layer, including wy-a11y — so pass 'more' to skip colours under high contrast.
 */
export function tenantInlineVars(c: CompiledTenant, scheme: 'light' | 'dark', contrastPref: 'no-preference' | 'more' = 'no-preference') {
  const colours = contrastPref === 'more' ? {} : scheme === 'dark' ? c.dark : c.light;
  return assignInlineVars({ ...c.shared, ...colours }); // no-contract form: partial map allowed
}

/** Inline in <head> before CSS: sets attributes pre-paint so there is no flash of wrong scheme. */
export const prePaintScript = `(function(d){try{var s=(document.cookie.match(/wy-scheme=(\\w+)/)||[])[1]||'system';
var m=function(q){return matchMedia(q).matches};
d.dataset.scheme=s==='system'?(m('(prefers-color-scheme: dark)')?'dark':'light'):s;
if(m('(prefers-contrast: more)')||/wy-contrast=more/.test(document.cookie))d.dataset.contrast='more';}catch(e){}})(document.documentElement)`;
