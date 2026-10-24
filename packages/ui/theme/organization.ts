// organization.ts — map pure organization theme results to the vanilla-extract token contract.
import { assignInlineVars } from '@vanilla-extract/dynamic';
import { compileTheme, type OrganizationThemeJson, type ThemeFinding } from '@wyatt/theme-core';
import { vars } from './theme.contract.css';
import { organization as organizationLayer } from './layers.css';

export type Finding = ThemeFinding;
type Resolved = Record<string, string>;
export interface CompiledOrganization { light: Resolved; dark: Resolved; shared: Resolved; findings: readonly Finding[]; ok: boolean }

const COLOR_VARIABLES: Readonly<Record<string, string>> = {
  'color.accent.solid': vars.color.accent.solid,
  'color.accent.solidHover': vars.color.accent.solidHover,
  'color.accent.solidActive': vars.color.accent.solidActive,
  'color.accent.onSolid': vars.color.accent.onSolid,
  'color.accent.subtle': vars.color.accent.subtle,
  'color.accent.subtleHover': vars.color.accent.subtleHover,
  'color.accent.text': vars.color.accent.text,
  'color.text.link': vars.color.text.link,
  'color.text.linkHover': vars.color.text.linkHover,
  'color.focus.ring': vars.color.focus.ring,
  'color.surface.selected': vars.color.surface.selected,
  'color.surface.canvas': vars.color.surface.canvas,
  'color.surface.default': vars.color.surface.default,
  'color.border.default': vars.color.border.default,
};
const SHARED_VARIABLES: Readonly<Record<string, string>> = {
  'font.family.body': vars.font.family.body,
  'font.family.heading': vars.font.family.heading,
  'font.size.sm': vars.font.size.sm,
  'font.size.md': vars.font.size.md,
  'font.size.lg': vars.font.size.lg,
  'radius.sm': vars.radius.sm,
  'radius.md': vars.radius.md,
  'radius.lg': vars.radius.lg,
  'radius.xl': vars.radius.xl,
};
function mapVariables(values: Readonly<Record<string, string>>, variables: Readonly<Record<string, string>>): Resolved {
  const mapped: Resolved = {};
  for (const [semanticToken, value] of Object.entries(values)) {
    const variable = variables[semanticToken];
    if (!variable) throw new Error(`Theme token has no UI variable mapping: ${semanticToken}`);
    mapped[variable] = value;
  }
  return mapped;
}

/** Validate, derive and contrast-check an organization theme through the framework-free core. */
export function compileOrganization(input: OrganizationThemeJson): CompiledOrganization {
  const compiled = compileTheme(input);
  return {
    light: mapVariables(compiled.light, COLOR_VARIABLES),
    dark: mapVariables(compiled.dark, COLOR_VARIABLES),
    shared: mapVariables(compiled.shared, SHARED_VARIABLES),
    findings: compiled.findings,
    ok: compiled.ok,
  };
}

const prop = (ref: string) => ref.replace(/^var\((--[^,)]+).*$/, '$1');
const decls = (values: Resolved) => Object.entries(values).map(([key, value]) => `${prop(key)}:${value}`).join(';');

/** SSR: render inside <head> AFTER the app stylesheet link. Layer order is fixed by layers.css.ts. */
export function organizationCss(compiled: CompiledOrganization): string {
  return `@layer ${organizationLayer}{:root{${decls({ ...compiled.shared, ...compiled.light })}}:root[data-scheme="dark"]{${decls(compiled.dark)}}}`;
}

/** Scoped styles for embedded roots and previews; contrast mode leaves colors to the accessibility layer. */
export function organizationInlineVars(compiled: CompiledOrganization, scheme: 'light' | 'dark', contrastPref: 'no-preference' | 'more' = 'no-preference') {
  const colors = contrastPref === 'more' ? {} : scheme === 'dark' ? compiled.dark : compiled.light;
  return assignInlineVars({ ...compiled.shared, ...colors });
}

/** Inline in <head> before CSS so system scheme selection has no flash. */
export const prePaintScript = `(function(d){try{var s=(document.cookie.match(/wy-scheme=(\\w+)/)||[])[1]||'system';
var m=function(q){return matchMedia(q).matches};
d.dataset.scheme=s==='system'?(m('(prefers-color-scheme: dark)')?'dark':'light'):s;
if(m('(prefers-contrast: more)')||/wy-contrast=more/.test(document.cookie))d.dataset.contrast='more';}catch(e){}})(document.documentElement)`;
