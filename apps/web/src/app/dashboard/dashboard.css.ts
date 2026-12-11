import { style } from "@vanilla-extract/css";
import { vars } from "@wyatt/ui/theme/theme.contract.css";
import { workspaceCard } from "../page.css";

export const main = style({
  width: "100%",
  maxWidth: "76rem",
  marginInline: "auto",
  padding: `clamp(1rem, 4vw, 3rem)`,
  minWidth: 0,
  display: "grid",
  alignContent: "start",
  gap: vars.space[6],
});

export const masthead = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "flex-start",
  justifyContent: "space-between",
  gap: vars.space[3],
  paddingBottom: vars.space[4],
  borderBottom: `1px solid ${vars.color.border.subtle}`,
});

export const metrics = style({
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 12rem), 1fr))",
  gap: vars.space[3],
  margin: 0,
});

export const metricValue = style({
  margin: `${vars.space[2]} 0 0`,
  color: vars.color.accent.text,
  fontSize: vars.font.size["3xl"],
  fontWeight: vars.font.weight.bold,
  fontVariantNumeric: "tabular-nums",
});

export const workPanel = style([workspaceCard, { padding: vars.space[4] }]);

export const workList = style({ listStyle: "none", margin: 0, padding: 0 });

export const workItem = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  flexWrap: "wrap",
  gap: vars.space[2],
  paddingBlock: vars.space[3],
  borderBottom: `1px solid ${vars.color.border.subtle}`,
  selectors: { "&:last-child": { borderBottom: 0, paddingBottom: 0 } },
});

export const status = style({
  display: "inline-block",
  borderRadius: vars.radius.lg,
  padding: `${vars.space[1]} ${vars.space[2]}`,
  background: vars.color.accent.subtle,
  color: vars.color.accent.text,
  fontSize: vars.font.size.sm,
});

export const signOut = style({
  minHeight: "2.75rem",
  paddingInline: vars.space[4],
  border: `1px solid ${vars.color.border.subtle}`,
  borderRadius: vars.radius.lg,
  background: vars.color.surface.default,
  color: vars.color.text.primary,
  font: "inherit",
  cursor: "pointer",
  selectors: {
    "&:hover": { background: vars.color.surface.sunken },
    "&:focus-visible": { outline: `2px solid ${vars.color.focus.ring}`, outlineOffset: "2px" },
  },
});
