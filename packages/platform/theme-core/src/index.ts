import { isPlainRecord } from './guards';
export { isPlainRecord } from './guards';
export type Hex = `#${string}`;
export interface OrganizationThemeJson {
  schemaVersion: 1; organizationId: string; brand: { primary: Hex; primaryDark?: Hex; neutralTint?: Hex };
  typography?: { bodyFamily?: string; headingFamily?: string; fontFaces?: { family: string; src: string; weight?: string }[]; scale?: 'default' | 'large' };
  shape?: { radius?: 'sharp' | 'default' | 'rounded' | 'pill' }; density?: { default?: 'compact' | 'comfortable' | 'touch' };
  assets?: { logo: string; logoDark?: string; wordmark?: string; favicon?: string; alt: string };
  terminology?: Record<string, string>;
  tokens?: { light?: Partial<Record<TokenPath, Hex>>; dark?: Partial<Record<TokenPath, Hex>> };
}
export type TokenPath = 'color.surface.canvas' | 'color.surface.default' | 'color.accent.solid' | 'color.accent.text' | 'color.text.link' | 'color.focus.ring' | 'color.border.default';
const HEX = /^#[0-9a-f]{6}$/i;
export interface ThemeFinding { token: string; against: string; ratio: number; min: number; action: 'ok' | 'adjusted' | 'rejected' }
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255).map((value) => value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
}
export function contrast(a: string, b: string): number {
  if (!HEX.test(a) || !HEX.test(b)) throw new Error('Theme colors must be six-digit hexadecimal values');
  const first = luminance(a); const second = luminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}
export function validateOrganizationTheme(value: unknown): OrganizationThemeJson {
  if (!isPlainRecord(value)) throw new Error('Theme must be an object');
  const theme = value as Partial<OrganizationThemeJson>;
  if (theme.schemaVersion !== 1 || typeof theme.organizationId !== 'string' || !theme.organizationId.length || !isPlainRecord(theme.brand) || typeof theme.brand.primary !== 'string' || !HEX.test(theme.brand.primary)) throw new Error('Invalid organization theme schema');
  if (theme.tokens !== undefined && !isPlainRecord(theme.tokens)) throw new Error('Invalid organization token overrides');
  if (theme.typography !== undefined && !isPlainRecord(theme.typography)) throw new Error('Invalid theme typography');
  if (theme.shape !== undefined && !isPlainRecord(theme.shape)) throw new Error('Invalid theme shape');
  if (theme.density !== undefined && !isPlainRecord(theme.density)) throw new Error('Invalid theme density');
  if (theme.assets !== undefined && !isPlainRecord(theme.assets)) throw new Error('Invalid theme assets');
  if (theme.terminology !== undefined && !isPlainRecord(theme.terminology)) throw new Error('Invalid theme terminology');
  const colors = [theme.brand.primaryDark, theme.brand.neutralTint, ...Object.values(theme.tokens?.light ?? {}), ...Object.values(theme.tokens?.dark ?? {})];
  for (const color of colors) if (color !== undefined && (typeof color !== 'string' || !HEX.test(color))) throw new Error(`Invalid theme color: ${color}`);
  const tokenPaths: readonly string[] = ['color.surface.canvas', 'color.surface.default', 'color.accent.solid', 'color.accent.text', 'color.text.link', 'color.focus.ring', 'color.border.default'];
  for (const scheme of [theme.tokens?.light, theme.tokens?.dark]) {
    if (scheme !== undefined && !isPlainRecord(scheme)) throw new Error('Theme token overrides must be objects');
    if (scheme && Object.keys(scheme).some((path) => !tokenPaths.includes(path))) throw new Error('Theme contains an unknown token path');
  }
  const family = /^[a-zA-Z0-9_\s-]{1,80}$/;
  const typography = theme.typography;
  if (typography && ((typography.bodyFamily !== undefined && (typeof typography.bodyFamily !== 'string' || !family.test(typography.bodyFamily))) || (typography.headingFamily !== undefined && (typeof typography.headingFamily !== 'string' || !family.test(typography.headingFamily))) || (typography.scale !== undefined && typography.scale !== 'default' && typography.scale !== 'large') || (typography.fontFaces !== undefined && !Array.isArray(typography.fontFaces)))) throw new Error('Invalid theme typography');
  for (const face of typography?.fontFaces ?? []) if (!isPlainRecord(face) || typeof face.family !== 'string' || typeof face.src !== 'string' || !family.test(face.family) || !face.src.toLowerCase().startsWith('https://') || (face.weight !== undefined && (typeof face.weight !== 'string' || !/^[0-9]{3}(?: [0-9]{3})?$/.test(face.weight)))) throw new Error('Invalid theme font face');
  if (theme.shape?.radius !== undefined && !['sharp', 'default', 'rounded', 'pill'].includes(theme.shape.radius)) throw new Error('Invalid theme radius');
  if (theme.density?.default !== undefined && !['compact', 'comfortable', 'touch'].includes(theme.density.default)) throw new Error('Invalid theme density');
  for (const value of Object.values(theme.terminology ?? {})) if (typeof value !== 'string') throw new Error('Theme terminology values must be plain text');
  if (theme.assets && (typeof theme.assets.logo !== 'string' || typeof theme.assets.alt !== 'string')) throw new Error('Theme logo and alt text must be strings');
  for (const asset of [theme.assets?.logo, theme.assets?.logoDark, theme.assets?.wordmark, theme.assets?.favicon]) if (asset !== undefined && (typeof asset !== 'string' || !asset.toLowerCase().startsWith('https://'))) throw new Error('Theme assets must use HTTPS URLs');
  return theme as OrganizationThemeJson;
}

export interface CompiledTheme {
  readonly light: Readonly<Record<string, string>>;
  readonly dark: Readonly<Record<string, string>>;
  readonly shared: Readonly<Record<string, string>>;
  readonly findings: readonly ThemeFinding[];
  readonly ok: boolean;
}
const BASE = {
  light: { surface: '#ffffff', canvas: '#f7f8fa', ink: '#000000' },
  dark: { surface: '#15181e', canvas: '#0c0e12', ink: '#ffffff' },
} as const;
function channels(hex: string): number[] {
  return [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
}
function colorHex(values: number[]): string {
  return `#${values.map((value) => Math.round(Math.max(0, Math.min(255, value))).toString(16).padStart(2, '0')).join('')}`;
}
function mix(first: string, second: string, amount: number): string {
  const a = channels(first);
  const b = channels(second);
  return colorHex(a.map((value, index) => value + (b[index]! - value) * amount));
}
function towardContrast(color: string, background: string, minimum: number, direction: string): string {
  for (let amount = 0; amount <= 1.0001; amount += 0.04) {
    const candidate = mix(color, direction, amount);
    if (contrast(candidate, background) >= minimum) return candidate;
  }
  return direction;
}
function compileScheme(theme: OrganizationThemeJson, scheme: keyof typeof BASE, findings: ThemeFinding[]): Readonly<Record<string, string>> {
  const base = BASE[scheme];
  const direction = base.ink;
  const seed = scheme === 'dark' ? (theme.brand.primaryDark ?? mix(theme.brand.primary, '#ffffff', 0.35)) : theme.brand.primary;
  const overrides = theme.tokens?.[scheme] ?? {};
  const surface = overrides['color.surface.default'] ?? base.surface;
  const canvas = overrides['color.surface.canvas'] ?? (theme.brand.neutralTint ? mix(base.canvas, theme.brand.neutralTint, 0.04) : base.canvas);
  const check = (token: string, foreground: string, background: string, minimum: number, fixDirection: string): string => {
    const ratio = contrast(foreground, background);
    if (ratio >= minimum) {
      findings.push({ token, against: background, ratio, min: minimum, action: 'ok' });
      return foreground;
    }
    const adjusted = towardContrast(foreground, background, minimum, fixDirection);
    findings.push({ token, against: background, ratio: contrast(adjusted, background), min: minimum, action: 'adjusted' });
    return adjusted;
  };
  let solid = overrides['color.accent.solid'] ?? seed;
  const onSolid = contrast('#ffffff', solid) >= contrast('#0c0e12', solid) ? '#ffffff' : '#0c0e12';
  solid = check('color.accent.solid', solid, onSolid, 4.5, onSolid === '#ffffff' ? '#000000' : '#ffffff');
  const hoverDirection = onSolid === '#ffffff' ? '#000000' : '#ffffff';
  const onBoth = (token: string, foreground: string) => check(`${token}@canvas`, check(token, foreground, surface, 4.5, direction), canvas, 4.5, direction);
  const accentText = onBoth('color.accent.text', overrides['color.accent.text'] ?? solid);
  const link = onBoth('color.text.link', overrides['color.text.link'] ?? accentText);
  const ring = check('color.focus.ring', overrides['color.focus.ring'] ?? solid, surface, 3, direction);
  const border = overrides['color.border.default'] ? check('color.border.default', overrides['color.border.default'], surface, 3, direction) : undefined;
  if (overrides['color.surface.default'] || overrides['color.surface.canvas']) {
    for (const [token, background] of [['color.surface.default', surface], ['color.surface.canvas', canvas]] as const) {
      const ratio = contrast(scheme === 'dark' ? '#eef0f3' : '#15181e', background);
      if (ratio < 7) findings.push({ token, against: 'color.text.primary', ratio, min: 7, action: 'rejected' });
    }
  }
  const result: Record<string, string> = {
    'color.accent.solid': solid,
    'color.accent.solidHover': mix(solid, hoverDirection, 0.12),
    'color.accent.solidActive': mix(solid, hoverDirection, 0.24),
    'color.accent.onSolid': onSolid,
    'color.accent.subtle': mix(solid, surface, scheme === 'dark' ? 0.8 : 0.9),
    'color.accent.subtleHover': mix(solid, surface, scheme === 'dark' ? 0.7 : 0.82),
    'color.accent.text': accentText,
    'color.text.link': link,
    'color.text.linkHover': mix(link, direction, 0.2),
    'color.focus.ring': ring,
    'color.surface.selected': mix(solid, surface, scheme === 'dark' ? 0.78 : 0.9),
    'color.surface.canvas': canvas,
  };
  if (overrides['color.surface.default']) result['color.surface.default'] = surface;
  if (border) result['color.border.default'] = border;
  return result;
}
export function compileTheme(input: unknown): CompiledTheme {
  const theme = validateOrganizationTheme(input);
  const findings: ThemeFinding[] = [];
  const shared: Record<string, string> = {};
  const typography = theme.typography ?? {};
  if (typography.bodyFamily) shared['font.family.body'] = `"${typography.bodyFamily.trim()}", system-ui, sans-serif`;
  if (typography.headingFamily) shared['font.family.heading'] = `"${typography.headingFamily.trim()}", system-ui, sans-serif`;
  if (typography.scale === 'large') Object.assign(shared, { 'font.size.sm': '1rem', 'font.size.md': '1.125rem', 'font.size.lg': '1.25rem' });
  const radii = { sharp: ['0', '0', '2px', '4px'], rounded: ['4px', '8px', '14px', '20px'], pill: ['6px', '10px', '16px', '20px'] } as const;
  const radius = theme.shape?.radius;
  if (radius && radius !== 'default') {
    const values = radii[radius];
    Object.assign(shared, { 'radius.sm': values[0], 'radius.md': values[1], 'radius.lg': values[2], 'radius.xl': values[3] });
  }
  const light = compileScheme(theme, 'light', findings);
  const dark = compileScheme(theme, 'dark', findings);
  return { light, dark, shared, findings, ok: !findings.some((finding) => finding.action === 'rejected') };
}
