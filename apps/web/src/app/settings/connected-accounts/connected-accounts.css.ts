import { style } from "@vanilla-extract/css";
import { vars } from "@wyatt/ui/theme/theme.contract.css";

export const main = style({
  maxWidth: "48rem",
  margin: "0 auto",
  padding: `${vars.space["10"]} ${vars.space["6"]}`,
  display: "grid",
  gap: vars.space["6"],
});

export const providerList = style({
  listStyle: "none",
  padding: 0,
  margin: 0,
  display: "grid",
  gap: vars.space["3"],
});

export const providerRow = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: vars.space["4"],
  padding: vars.space["4"],
  border: `1px solid ${vars.color.border.subtle}`,
  borderRadius: vars.radius.lg,
  background: vars.color.surface.default,
});

export const muted = style({ color: vars.color.text.secondary, margin: 0 });

export const onboardingLink = style({
  justifySelf: "start",
  textDecoration: "underline",
  textUnderlineOffset: "0.2em",
});
export const actions = style({ display: "flex", gap: vars.space["3"], flexWrap: "wrap" });
