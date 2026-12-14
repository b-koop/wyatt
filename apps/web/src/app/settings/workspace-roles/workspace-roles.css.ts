import { style } from "@vanilla-extract/css";
import { vars } from "@wyatt/ui/theme/theme.contract.css";

export const grantForm = style({
  display: "flex",
  alignItems: "flex-end",
  flexWrap: "wrap",
  gap: vars.space[3],
  marginTop: vars.space[4],
});

export const field = style({
  flex: "1 1 15rem",
  display: "grid",
  gap: vars.space[1],
  minWidth: 0,
  fontWeight: vars.font.weight.bold,
});

export const control = style({
  minHeight: "2.75rem",
  width: "100%",
  paddingInline: vars.space[2],
  border: `1px solid ${vars.color.border.subtle}`,
  borderRadius: vars.radius.lg,
  background: vars.color.surface.default,
  color: vars.color.text.primary,
  font: "inherit",
  selectors: {
    "&:focus-visible": { outline: `2px solid ${vars.color.focus.ring}`, outlineOffset: "2px" },
  },
});

export const assignmentDetails = style({ minWidth: 0, overflowWrap: "anywhere" });

export const feedback = style({
  margin: 0,
  color: vars.color.accent.text,
});
