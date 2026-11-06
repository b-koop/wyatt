import { style } from "@vanilla-extract/css";
import { vars } from "@wyatt/ui/theme/theme.contract.css";

export const main = style({
  maxWidth: "48rem",
  margin: "0 auto",
  padding: `${vars.space["10"]} ${vars.space["6"]}`,
  display: "grid",
  gap: vars.space["6"],
});

export const muted = style({ color: vars.color.text.secondary, margin: 0 });

export const choices = style({
  display: "grid",
  gap: vars.space["3"],
  margin: 0,
  padding: 0,
  border: 0,
});

export const legend = style({
  marginBottom: vars.space["3"],
  fontWeight: 600,
});

export const choice = style({
  display: "grid",
  gridTemplateColumns: "auto 1fr",
  alignItems: "start",
  gap: vars.space["3"],
  padding: vars.space["4"],
  border: `1px solid ${vars.color.border.subtle}`,
  borderRadius: vars.radius.lg,
  background: vars.color.surface.default,
  cursor: "pointer",
});

export const radio = style({ marginTop: "0.25rem" });
export const continueButton = style({
  justifySelf: "start",
  padding: `${vars.space["3"]} ${vars.space["5"]}`,
  border: `1px solid ${vars.color.border.subtle}`,
  borderRadius: vars.radius.lg,
  background: vars.color.surface.default,
  color: vars.color.text.secondary,
  cursor: "pointer",
});

export const form = style({
  display: "grid",
  gap: vars.space["5"],
  maxWidth: "34rem",
});

export const field = style({
  display: "grid",
  gap: vars.space["2"],
  fontWeight: 600,
});

export const input = style({
  width: "100%",
  padding: `${vars.space["3"]} ${vars.space["4"]}`,
  border: `1px solid ${vars.color.border.subtle}`,
  borderRadius: vars.radius.lg,
  background: vars.color.surface.default,
  color: vars.color.text.secondary,
});

export const submit = style({
  justifySelf: "start",
  padding: `${vars.space["3"]} ${vars.space["5"]}`,
  border: `1px solid ${vars.color.border.subtle}`,
  borderRadius: vars.radius.lg,
  background: vars.color.surface.default,
  color: vars.color.text.secondary,
  fontWeight: 600,
  cursor: "pointer",
});

export const error = style({
  margin: 0,
  color: vars.color.text.secondary,
});
