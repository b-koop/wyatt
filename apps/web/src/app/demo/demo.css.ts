import { globalStyle, style } from "@vanilla-extract/css";
import { vars } from "@wyatt/ui/theme/theme.contract.css";

export const main = style({
  width: "100%",
  maxWidth: "74rem",
  marginInline: "auto",
  padding: "clamp(1rem, 5vw, 4rem)",
  display: "grid",
  gap: vars.space[6],
});

export const intro = style({
  maxWidth: "47rem",
});
globalStyle(`${intro} h1`, { margin: "0.4em 0 0.25em", fontSize: "clamp(2rem, 6vw, 4rem)", lineHeight: 1.05 });
globalStyle(`${intro} p:last-child`, { color: vars.color.text.secondary, maxWidth: "55ch", lineHeight: 1.6 });

export const caption = style({ margin: 0, color: vars.color.text.secondary, fontSize: vars.font.size.sm });

export const walkthrough = style({
  background: vars.color.surface.default,
  border: `1px solid ${vars.color.border.subtle}`,
  borderRadius: vars.radius.lg,
  overflow: "hidden",
});

export const topline = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "space-between",
  gap: vars.space[3],
  padding: vars.space[4],
});

export const roles = style({
  display: "flex",
  flexWrap: "wrap",
  gap: vars.space[2],
  padding: vars.space[4],
  background: vars.color.surface.sunken,
  borderBlock: `1px solid ${vars.color.border.subtle}`,
});

export const role = style({
  minHeight: "2.75rem",
  paddingInline: vars.space[3],
  border: `1px solid ${vars.color.border.subtle}`,
  borderRadius: vars.radius.lg,
  background: vars.color.surface.default,
  color: vars.color.text.primary,
  font: "inherit",
  cursor: "pointer",
  selectors: {
    '&[aria-pressed="true"]': { background: vars.color.accent.subtle, color: vars.color.accent.text, borderColor: vars.color.accent.text },
    "&:focus-visible": { outline: `2px solid ${vars.color.focus.ring}`, outlineOffset: "2px" },
  },
});

export const content = style({
  display: "grid",
  gridTemplateColumns: "minmax(0, 2fr) minmax(0, 1fr)",
  "@media": { "(max-width: 650px)": { gridTemplateColumns: "1fr" } },
});

export const card = style({
  padding: "clamp(1rem, 4vw, 2rem)",
});
globalStyle(`${card} h2`, { marginTop: 0 });
globalStyle(`${card} p`, { lineHeight: 1.6 });

export const context = style([card, { background: vars.color.surface.sunken }]);

export const facts = style({
  display: "grid",
  gap: vars.space[2],
  marginBlock: vars.space[4],
});
globalStyle(`${facts} div`, {
  display: "grid",
  gridTemplateColumns: "minmax(6rem, 1fr) minmax(0, 2fr)",
  gap: vars.space[2],
  borderTop: `1px solid ${vars.color.border.subtle}`,
  paddingTop: vars.space[2],
});
globalStyle(`${facts} dt`, { color: vars.color.text.secondary });
globalStyle(`${facts} dd`, { margin: 0, fontWeight: vars.font.weight.bold });

export const actions = style({ marginTop: vars.space[4] });
export const status = style({ color: vars.color.accent.text, fontWeight: vars.font.weight.bold });
