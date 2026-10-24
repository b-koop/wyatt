// button.css.ts — recipe whose every rule lives in the wy-components layer, so a
// organization override/integrator rule in wy-overrides (or unlayered) wins with ANY specificity.
// Docs: https://vanilla-extract.style/documentation/packages/recipes/
//       https://vanilla-extract.style/documentation/styling/ (@layer, selectors, vars, @media)
//       https://vanilla-extract.style/documentation/api/fallback-var/
import { createVar, fallbackVar, type StyleRule } from '@vanilla-extract/css';
import { recipe, type RecipeVariants } from '@vanilla-extract/recipes';
import { components } from './layers.css';
import { vars } from './theme.contract.css';

/** Per-instance hooks: an integrator sets these via assignInlineVars or a class `vars` block. */
export const buttonVars = {
  bg: createVar(), fg: createVar(), border: createVar(), radius: createVar(),
};

// helper: wrap a rule in the components layer (recipe base/variants accept ComplexStyleRule)
const inLayer = (rule: StyleRule): StyleRule => ({ '@layer': { [components]: rule } });

export const button = recipe({
  base: inLayer({
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    gap: vars.density.controlGap,
    minHeight: vars.density.controlHeight,
    minWidth: vars.density.hitTarget,
    paddingInline: vars.density.controlPaddingX,
    fontFamily: vars.font.family.body, fontSize: vars.font.size.sm, fontWeight: vars.font.weight.semibold,
    borderRadius: fallbackVar(buttonVars.radius, vars.radius.md),
    background: fallbackVar(buttonVars.bg, vars.color.accent.solid),
    color: fallbackVar(buttonVars.fg, vars.color.accent.onSolid),
    border: `1px solid ${fallbackVar(buttonVars.border, 'transparent')}`,
    cursor: 'pointer',
    transition: `background-color ${vars.motion.duration.fast} ${vars.motion.easing.standard}`,
    selectors: {
      '&:focus-visible': {
        outline: `2px solid ${vars.color.focus.ring}`, outlineOffset: '2px',
        boxShadow: `0 0 0 2px ${vars.color.focus.ringOffset}`,
      },
      '&:disabled, &[aria-disabled="true"]': { cursor: 'not-allowed', opacity: 0.55 },
    },
    '@media': {
      '(prefers-reduced-motion: reduce)': { transition: 'none' },
      '(forced-colors: active)': { border: '1px solid ButtonText' }, // keep shape visible in Windows HC
    },
  }),
  variants: {
    tone: {
      primary: inLayer({ selectors: { '&:hover:not(:disabled)': { vars: { [buttonVars.bg]: vars.color.accent.solidHover } } } }),
      secondary: inLayer({
        vars: { [buttonVars.bg]: vars.color.surface.default, [buttonVars.fg]: vars.color.text.primary, [buttonVars.border]: vars.color.border.default },
        selectors: { '&:hover:not(:disabled)': { vars: { [buttonVars.bg]: vars.color.surface.sunken } } },
      }),
      ghost: inLayer({
        vars: { [buttonVars.bg]: 'transparent', [buttonVars.fg]: vars.color.accent.text },
        selectors: { '&:hover:not(:disabled)': { vars: { [buttonVars.bg]: vars.color.accent.subtle } } },
      }),
      danger: inLayer({
        vars: { [buttonVars.bg]: vars.color.danger.solid, [buttonVars.fg]: vars.color.danger.onSolid },
        selectors: { '&:hover:not(:disabled)': { vars: { [buttonVars.bg]: vars.color.danger.solidHover } } },
      }),
    },
    size: {
      sm: inLayer({ minHeight: `calc(${vars.density.controlHeight} - 0.5rem)`, fontSize: vars.font.size.xs }),
      md: {},
      lg: inLayer({ minHeight: `calc(${vars.density.controlHeight} + 0.5rem)`, fontSize: vars.font.size.md }),
    },
    fullWidth: { true: inLayer({ width: '100%' }) },
  },
  defaultVariants: { tone: 'primary', size: 'md' },
});

export type ButtonVariants = RecipeVariants<typeof button>;

/*
 * Component usage (Button.tsx):
 *   <button className={clsx(button({ tone, size }), className)} style={style} {...rest} />
 * Integrator override, no fork, wins by layer not specificity:
 *   // acme.css.ts
 *   export const acmeBtn = style({ '@layer': { [overrides]: { textTransform: 'uppercase',
 *     vars: { [buttonVars.radius]: vars.radius.pill } } } });
 */
